from datetime import timedelta
from decimal import Decimal

from django.contrib.admin.sites import AdminSite
from django.contrib.auth.models import Permission
from django.core import mail
from django.core.exceptions import PermissionDenied, ValidationError
from django.db import IntegrityError
from django.test import RequestFactory, TestCase
from django.urls import reverse
from django.utils import timezone
from rest_framework import status

from hotels.models import Hotel
from hotels.tests import HotelsTestMixin

from .admin import BookingAdmin
from .models import Booking, Review
from .services import (
    BookingConflict,
    cancel_booking,
    create_booking,
    decide_booking,
    validate_booking_dates,
)


class BookingServiceAndAPITests(HotelsTestMixin, TestCase):
    def setUp(self):
        super().setUp()
        self.hotel = self.create_hotel(owner=self.owner, city=self.tbilisi, name='თბილისი ჰოტელი')
        self.other_hotel = self.create_hotel(owner=self.other_owner, city=self.batumi, name='ბათუმი ჰოტელი')
        self.room = self.create_room(
            hotel=self.hotel,
            room_number='101',
            price_per_night=Decimal('120.00'),
        )
        self.other_room = self.create_room(
            hotel=self.other_hotel,
            room_number='201',
            price_per_night=Decimal('200.00'),
        )
        self.today = timezone.localdate()
        self.check_in = self.today + timedelta(days=5)
        self.check_out = self.today + timedelta(days=8)

        self.list_url = reverse('bookings:booking-list')
        self.incoming_url = reverse('bookings:booking-incoming')

    def _booking_payload(self, **overrides):
        payload = {
            'room': self.room.pk,
            'contact_name': 'თამარ ლომიძე',
            'contact_phone': '+995555333333',
            'check_in': self.check_in.isoformat(),
            'check_out': self.check_out.isoformat(),
        }
        payload.update(overrides)
        return payload

    # თარიღების ვალიდაცია
    def test_validate_booking_dates_rules(self):
        self.assertEqual(validate_booking_dates(self.check_in, self.check_out), 3)

        with self.assertRaises(ValidationError):
            validate_booking_dates(None, self.check_out)

        with self.assertRaises(ValidationError) as past_ctx:
            validate_booking_dates(self.today - timedelta(days=1), self.check_out)
        self.assertIn('check_in', past_ctx.exception.message_dict)

        with self.assertRaises(ValidationError) as order_ctx:
            validate_booking_dates(self.check_in, self.check_in)
        self.assertIn('check_out', order_ctx.exception.message_dict)

    # ჯავშნის შექმნა და ფასის დაფიქსირება
    def test_create_booking_via_api_sets_pending_and_freezes_price(self):
        self.client.force_login(self.guest)
        response = self.client.post(self.list_url, self._booking_payload(), format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        data = response.json()
        self.assertEqual(data['status'], Booking.Status.PENDING)
        self.assertEqual(data['price_per_night'], '120.00')
        self.assertEqual(data['total_price'], '360.00')

        # ნომრის ფასის შეცვლა არსებულ ჯავშანზე არ აისახება
        self.room.price_per_night = Decimal('300.00')
        self.room.save(update_fields=['price_per_night'])
        booking = Booking.objects.get(pk=data['id'])
        self.assertEqual(booking.price_per_night, Decimal('120.00'))
        self.assertEqual(booking.total_price, Decimal('360.00'))

    def test_owner_cannot_book_own_hotel(self):
        self.client.force_login(self.owner)
        response = self.client.post(self.list_url, self._booking_payload(), format='json')

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(response.json()['code'], 'own_hotel_booking')

    def test_cannot_book_inactive_or_unpublished_room(self):
        self.client.force_login(self.guest)
        pending_hotel = self.create_hotel(
            owner=self.owner,
            name='მოლოდინის',
            publication_status=Hotel.PublicationStatus.PENDING,
        )
        pending_room = self.create_room(hotel=pending_hotel, room_number='10')

        response = self.client.post(
            self.list_url,
            self._booking_payload(room=pending_room.pk),
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('room', response.json())

    def test_booking_overlap_blocked_only_against_confirmed(self):
        create_booking(
            user=self.other_owner,
            room_id=self.room.pk,
            contact_name='ლევან',
            contact_phone='+995555222222',
            check_in=self.check_in,
            check_out=self.check_out,
            status=Booking.Status.CONFIRMED,
        )

        self.client.force_login(self.guest)
        overlap = self.client.post(
            self.list_url,
            self._booking_payload(
                check_in=(self.check_in + timedelta(days=1)).isoformat(),
                check_out=(self.check_out + timedelta(days=1)).isoformat(),
            ),
            format='json',
        )
        self.assertEqual(overlap.status_code, status.HTTP_400_BAD_REQUEST)

        # გასვლის დღიდან ახალი ჯავშანი დასაშვებია
        adjacent = self.client.post(
            self.list_url,
            self._booking_payload(
                check_in=self.check_out.isoformat(),
                check_out=(self.check_out + timedelta(days=2)).isoformat(),
            ),
            format='json',
        )
        self.assertEqual(adjacent.status_code, status.HTTP_201_CREATED)

    def test_duplicate_pending_request_blocked_for_same_user_only(self):
        self.client.force_login(self.guest)
        first = self.client.post(self.list_url, self._booking_payload(), format='json')
        self.assertEqual(first.status_code, status.HTTP_201_CREATED)

        duplicate = self.client.post(
            self.list_url,
            self._booking_payload(
                check_in=(self.check_in + timedelta(days=1)).isoformat(),
                check_out=(self.check_out + timedelta(days=1)).isoformat(),
            ),
            format='json',
        )
        self.assertEqual(duplicate.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('room', duplicate.json())

        # სხვა მომხმარებელს შეუძლია კონკურენტი მოთხოვნის გაგზავნა
        self.client.force_login(self.other_owner)
        competing = self.client.post(self.list_url, self._booking_payload(), format='json')
        self.assertEqual(competing.status_code, status.HTTP_201_CREATED)

    def test_database_exclusion_constraint_blocks_overlapping_confirmed_bookings(self):
        Booking.objects.create(
            user=self.guest,
            room=self.room,
            contact_name='თამარ',
            contact_phone='+995555333333',
            check_in=self.check_in,
            check_out=self.check_out,
            price_per_night=self.room.price_per_night,
            total_price=self.room.price_per_night * 3,
            status=Booking.Status.CONFIRMED,
        )

        with self.assertRaises(IntegrityError):
            Booking.objects.create(
                user=self.other_owner,
                room=self.room,
                contact_name='ლევან',
                contact_phone='+995555222222',
                check_in=self.check_in + timedelta(days=1),
                check_out=self.check_out + timedelta(days=1),
                price_per_night=self.room.price_per_night,
                total_price=self.room.price_per_night * 3,
                status=Booking.Status.CONFIRMED,
            )

    # სია და ქალაქის ფილტრი
    def test_booking_list_isolated_by_user_and_filtered_by_city(self):
        b1 = create_booking(
            user=self.guest,
            room_id=self.room.pk,
            contact_name='თამარ',
            contact_phone='+995555333333',
            check_in=self.check_in,
            check_out=self.check_out,
            status=Booking.Status.PENDING,
        )
        b2 = create_booking(
            user=self.guest,
            room_id=self.other_room.pk,
            contact_name='თამარ',
            contact_phone='+995555333333',
            check_in=self.check_in,
            check_out=self.check_out,
            status=Booking.Status.PENDING,
        )
        create_booking(
            user=self.other_owner,
            room_id=self.room.pk,
            contact_name='ლევან',
            contact_phone='+995555222222',
            check_in=self.check_in,
            check_out=self.check_out,
            status=Booking.Status.PENDING,
        )

        self.client.force_login(self.guest)
        all_mine = self.client.get(self.list_url)
        self.assertEqual({b['id'] for b in all_mine.json()}, {b1.pk, b2.pk})

        batumi_only = self.client.get(self.list_url, {'city': self.batumi.pk})
        self.assertEqual([b['id'] for b in batumi_only.json()], [b2.pk])

    # მფლობელის გადაწყვეტილებები (confirm / reject)
    def test_owner_confirm_and_reject_and_competing_pending_conflict(self):
        first = create_booking(
            user=self.guest,
            room_id=self.room.pk,
            contact_name='თამარ',
            contact_phone='+995555333333',
            check_in=self.check_in,
            check_out=self.check_out,
            status=Booking.Status.PENDING,
        )
        second = create_booking(
            user=self.other_owner,
            room_id=self.room.pk,
            contact_name='ლევან',
            contact_phone='+995555222222',
            check_in=self.check_in + timedelta(days=1),
            check_out=self.check_out + timedelta(days=1),
            status=Booking.Status.PENDING,
        )

        self.client.force_login(self.owner)
        incoming = self.client.get(self.incoming_url)
        self.assertEqual({b['id'] for b in incoming.json()}, {first.pk, second.pk})

        # პირველის დადასტურება წარმატებულია და იდემპოტენტურია
        confirm_first = self.client.post(reverse('bookings:booking-confirm', args=[first.pk]))
        self.assertEqual(confirm_first.status_code, status.HTTP_200_OK)
        self.assertEqual(confirm_first.json()['status'], Booking.Status.CONFIRMED)

        confirm_again = self.client.post(reverse('bookings:booking-confirm', args=[first.pk]))
        self.assertEqual(confirm_again.status_code, status.HTTP_200_OK)

        # უკვე დადასტურებულის უარყოფა -> 409
        reject_confirmed = self.client.post(reverse('bookings:booking-reject', args=[first.pk]))
        self.assertEqual(reject_confirmed.status_code, status.HTTP_409_CONFLICT)

        # მეორე გადაფარული მოთხოვნის დადასტურება -> 409
        confirm_second = self.client.post(reverse('bookings:booking-confirm', args=[second.pk]))
        self.assertEqual(confirm_second.status_code, status.HTTP_409_CONFLICT)

        # მეორის უარყოფა წარმატებულია
        reject_second = self.client.post(reverse('bookings:booking-reject', args=[second.pk]))
        self.assertEqual(reject_second.status_code, status.HTTP_200_OK)
        self.assertEqual(reject_second.json()['status'], Booking.Status.REJECTED)

    def test_confirm_fails_when_room_deactivated_or_checkin_passed(self):
        booking = create_booking(
            user=self.guest,
            room_id=self.room.pk,
            contact_name='თამარ',
            contact_phone='+995555333333',
            check_in=self.check_in,
            check_out=self.check_out,
            status=Booking.Status.PENDING,
        )

        self.room.is_active = False
        self.room.save(update_fields=['is_active'])
        with self.assertRaises(BookingConflict):
            decide_booking(owner=self.owner, booking_id=booking.pk, confirm=True)

        self.room.is_active = True
        self.room.save(update_fields=['is_active'])
        Booking.objects.filter(pk=booking.pk).update(
            check_in=self.today - timedelta(days=1),
            check_out=self.today + timedelta(days=1),
        )
        with self.assertRaises(BookingConflict):
            decide_booking(owner=self.owner, booking_id=booking.pk, confirm=True)

    def test_non_owner_cannot_decide_booking(self):
        booking = create_booking(
            user=self.guest,
            room_id=self.room.pk,
            contact_name='თამარ',
            contact_phone='+995555333333',
            check_in=self.check_in,
            check_out=self.check_out,
            status=Booking.Status.PENDING,
        )

        self.client.force_login(self.other_owner)
        response = self.client.post(reverse('bookings:booking-confirm', args=[booking.pk]))
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    # გაუქმება
    def test_cancel_booking_permissions_and_states(self):
        booking = create_booking(
            user=self.guest,
            room_id=self.room.pk,
            contact_name='თამარ',
            contact_phone='+995555333333',
            check_in=self.check_in,
            check_out=self.check_out,
            status=Booking.Status.PENDING,
        )

        # სხვა მომხმარებელი ვერ გააუქმებს
        self.client.force_login(self.other_owner)
        forbidden = self.client.post(reverse('bookings:booking-cancel', args=[booking.pk]))
        self.assertEqual(forbidden.status_code, status.HTTP_404_NOT_FOUND)

        with self.assertRaises(PermissionDenied):
            cancel_booking(user=self.other_owner, booking_id=booking.pk)

        # ავტორის გაუქმება წარმატებულია და იდემპოტენტურია
        self.client.force_login(self.guest)
        cancelled = self.client.post(reverse('bookings:booking-cancel', args=[booking.pk]))
        self.assertEqual(cancelled.status_code, status.HTTP_200_OK)
        self.assertEqual(cancelled.json()['status'], Booking.Status.CANCELLED)
        booking.refresh_from_db()
        self.assertIsNotNone(booking.cancelled_at)

        cancelled_again = self.client.post(reverse('bookings:booking-cancel', args=[booking.pk]))
        self.assertEqual(cancelled_again.status_code, status.HTTP_200_OK)

        # უარყოფილი ჯავშნის გაუქმება -> 409
        rejected = create_booking(
            user=self.guest,
            room_id=self.room.pk,
            contact_name='თამარ',
            contact_phone='+995555333333',
            check_in=self.check_in,
            check_out=self.check_out,
            status=Booking.Status.PENDING,
        )
        decide_booking(owner=self.owner, booking_id=rejected.pk, confirm=False)

        cancel_rejected = self.client.post(reverse('bookings:booking-cancel', args=[rejected.pk]))
        self.assertEqual(cancel_rejected.status_code, status.HTTP_409_CONFLICT)

    def test_cancel_blocked_on_or_after_checkin_day(self):
        same_day = create_booking(
            user=self.guest,
            room_id=self.room.pk,
            contact_name='თამარ',
            contact_phone='+995555333333',
            check_in=self.today,
            check_out=self.today + timedelta(days=2),
            status=Booking.Status.CONFIRMED,
        )
        past_booking = Booking.objects.create(
            user=self.guest,
            room=self.room,
            contact_name='თამარ',
            contact_phone='+995555333333',
            check_in=self.today - timedelta(days=5),
            check_out=self.today - timedelta(days=3),
            price_per_night=self.room.price_per_night,
            total_price=self.room.price_per_night * 2,
            status=Booking.Status.CONFIRMED,
        )

        self.client.force_login(self.guest)
        same_day_resp = self.client.post(reverse('bookings:booking-cancel', args=[same_day.pk]))
        self.assertEqual(same_day_resp.status_code, status.HTTP_409_CONFLICT)

        past_resp = self.client.post(reverse('bookings:booking-cancel', args=[past_booking.pk]))
        self.assertEqual(past_resp.status_code, status.HTTP_409_CONFLICT)

    def test_staff_with_change_perm_can_cancel_and_admin_blocks_edit_delete(self):
        booking = create_booking(
            user=self.guest,
            room_id=self.room.pk,
            contact_name='თამარ',
            contact_phone='+995555333333',
            check_in=self.check_in,
            check_out=self.check_out,
            status=Booking.Status.CONFIRMED,
        )

        # უფლების გარეშე სტაფი ვერ გააუქმებს
        with self.assertRaises(PermissionDenied):
            cancel_booking(user=self.staff, booking_id=booking.pk)

        perm = Permission.objects.get(codename='change_booking')
        self.staff.user_permissions.add(perm)
        staff_with_perm = self.staff.__class__.objects.get(pk=self.staff.pk)

        cancelled = cancel_booking(user=staff_with_perm, booking_id=booking.pk)
        self.assertEqual(cancelled.status, Booking.Status.CANCELLED)

        admin_instance = BookingAdmin(Booking, AdminSite())
        request = RequestFactory().get('/admin/bookings/booking/')
        request.user = staff_with_perm
        self.assertFalse(admin_instance.has_change_permission(request, booking))
        self.assertFalse(admin_instance.has_delete_permission(request, booking))
        self.assertTrue(admin_instance.has_cancel_permission(request))

    def test_admin_add_view_assigns_selected_guest_user_and_rejects_hotel_owner(self):
        add_perm = Permission.objects.get(codename='add_booking')
        self.staff.user_permissions.add(add_perm)
        self.client.force_login(self.staff)
        add_url = reverse('admin:bookings_booking_add')

        # მფლობელის საკუთარ სასტუმროში დაჯავშნა ფორმის შეცდომას აბრუნებს
        owner_attempt = self.client.post(
            add_url,
            {
                'user': self.owner.pk,
                'room': self.room.pk,
                'contact_name': 'დავით მაისურაძე',
                'contact_phone': '+995555111111',
                'check_in': self.check_in.isoformat(),
                'check_out': self.check_out.isoformat(),
            },
        )
        self.assertEqual(owner_attempt.status_code, status.HTTP_200_OK)
        self.assertFalse(Booking.objects.filter(user=self.owner, room=self.room).exists())

        # სტუმრის არჩევა ქმნის დადასტურებულ ჯავშანს არჩეულ მომხმარებელზე
        guest_attempt = self.client.post(
            add_url,
            {
                'user': self.guest.pk,
                'room': self.room.pk,
                'contact_name': 'თამარ ლომიძე',
                'contact_phone': '+995555333333',
                'check_in': self.check_in.isoformat(),
                'check_out': self.check_out.isoformat(),
            },
        )
        self.assertEqual(guest_attempt.status_code, status.HTTP_302_FOUND)
        created = Booking.objects.get(user=self.guest, room=self.room)
        self.assertEqual(created.status, Booking.Status.CONFIRMED)
        self.assertNotEqual(created.user_id, self.staff.pk)

    def test_incoming_booking_filters_and_pagination(self):
        second_hotel = self.create_hotel(owner=self.owner, city=self.batumi, name='მეორე სასტუმრო')
        second_room = self.create_room(hotel=second_hotel, room_number='501')

        b1 = create_booking(
            user=self.guest,
            room_id=self.room.pk,
            contact_name='თამარ',
            contact_phone='+995555333333',
            check_in=self.check_in,
            check_out=self.check_out,
            status=Booking.Status.PENDING,
        )
        b2 = create_booking(
            user=self.guest,
            room_id=second_room.pk,
            contact_name='თამარ',
            contact_phone='+995555333333',
            check_in=self.check_in,
            check_out=self.check_out,
            status=Booking.Status.PENDING,
        )
        decide_booking(owner=self.owner, booking_id=b2.pk, confirm=True)

        self.client.force_login(self.owner)
        pending_only = self.client.get(self.incoming_url, {'status': Booking.Status.PENDING})
        self.assertEqual([b['id'] for b in pending_only.json()], [b1.pk])

        by_hotel = self.client.get(self.incoming_url, {'hotel': second_hotel.pk})
        self.assertEqual([b['id'] for b in by_hotel.json()], [b2.pk])

        paged = self.client.get(self.incoming_url, {'page': 1, 'page_size': 1})
        self.assertEqual(paged.status_code, status.HTTP_200_OK)
        self.assertEqual(paged.json()['count'], 2)
        self.assertEqual(len(paged.json()['results']), 1)

    def test_booking_lifecycle_sends_email_notifications_on_commit(self):
        mail.outbox.clear()

        with self.captureOnCommitCallbacks(execute=True):
            booking = create_booking(
                user=self.guest,
                room_id=self.room.pk,
                contact_name='თამარ',
                contact_phone='+995555333333',
                check_in=self.check_in,
                check_out=self.check_out,
                status=Booking.Status.PENDING,
            )
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].to, [self.owner.email])

        with self.captureOnCommitCallbacks(execute=True):
            decide_booking(owner=self.owner, booking_id=booking.pk, confirm=True)
        self.assertEqual(len(mail.outbox), 2)
        self.assertEqual(mail.outbox[1].to, [self.guest.email])

        with self.captureOnCommitCallbacks(execute=True):
            cancel_booking(user=self.guest, booking_id=booking.pk)
        self.assertEqual(len(mail.outbox), 3)
        self.assertEqual(mail.outbox[2].to, [self.owner.email])

    def test_verified_reviews_require_completed_confirmed_booking_and_prevent_duplicates(self):
        upcoming = create_booking(
            user=self.guest,
            room_id=self.room.pk,
            contact_name='თამარ',
            contact_phone='+995555333333',
            check_in=self.check_in,
            check_out=self.check_out,
            status=Booking.Status.CONFIRMED,
        )
        completed = Booking.objects.create(
            user=self.guest,
            room=self.room,
            contact_name='თამარ',
            contact_phone='+995555333333',
            check_in=self.today - timedelta(days=6),
            check_out=self.today - timedelta(days=3),
            price_per_night=self.room.price_per_night,
            total_price=self.room.price_per_night * 3,
            status=Booking.Status.CONFIRMED,
        )

        self.client.force_login(self.guest)

        # მომავალ ჯავშანზე შეფასება იბლოკება (409)
        too_early = self.client.post(
            reverse('bookings:booking-review', args=[upcoming.pk]),
            {'rating': 5, 'comment': 'ჯერ არ დაწყებულა'},
            format='json',
        )
        self.assertEqual(too_early.status_code, status.HTTP_409_CONFLICT)

        # დასრულებულ ჯავშანზე შეფასება წარმატებულია
        created = self.client.post(
            reverse('bookings:booking-review', args=[completed.pk]),
            {'rating': 5, 'comment': 'საუკეთესო მომსახურება!'},
            format='json',
        )
        self.assertEqual(created.status_code, status.HTTP_201_CREATED)
        self.assertEqual(created.json()['rating'], 5)

        # დუბლიკატი შეფასება იბლოკება (409)
        duplicate = self.client.post(
            reverse('bookings:booking-review', args=[completed.pk]),
            {'rating': 4, 'comment': 'მეორე'},
            format='json',
        )
        self.assertEqual(duplicate.status_code, status.HTTP_409_CONFLICT)

        # სხვის ჯავშანზე წვდომა აკრძალულია
        self.client.force_login(self.other_owner)
        foreign = self.client.post(
            reverse('bookings:booking-review', args=[completed.pk]),
            {'rating': 1, 'comment': 'სხვა'},
            format='json',
        )
        self.assertEqual(foreign.status_code, status.HTTP_404_NOT_FOUND)

        # საჯარო სიაში ჩანს შეფასება
        public_reviews = self.client.get(reverse('hotels:hotel-reviews', args=[self.hotel.pk]))
        self.assertEqual(public_reviews.status_code, status.HTTP_200_OK)
        self.assertEqual(len(public_reviews.json()), 1)
        self.assertEqual(public_reviews.json()[0]['comment'], 'საუკეთესო მომსახურება!')

    def test_owner_analytics_calculates_exact_revenue_without_join_inflation(self):
        # 2 დასრულებული დადასტურებული ჯავშანი + 2 შეფასება იმავე სასტუმროზე
        b1 = Booking.objects.create(
            user=self.guest,
            room=self.room,
            contact_name='თამარ',
            contact_phone='+995555333333',
            check_in=self.today - timedelta(days=10),
            check_out=self.today - timedelta(days=8),
            price_per_night=Decimal('120.00'),
            total_price=Decimal('240.00'),
            status=Booking.Status.CONFIRMED,
        )
        b2 = Booking.objects.create(
            user=self.other_owner,
            room=self.room,
            contact_name='ლევან',
            contact_phone='+995555222222',
            check_in=self.today + timedelta(days=2),
            check_out=self.today + timedelta(days=5),
            price_per_night=Decimal('120.00'),
            total_price=Decimal('360.00'),
            status=Booking.Status.CONFIRMED,
        )
        Review.objects.create(booking=b1, user=self.guest, hotel=self.hotel, rating=5)
        Review.objects.create(booking=b2, user=self.other_owner, hotel=self.hotel, rating=3)

        # 1 უარყოფილი და 1 მოლოდინში მყოფი ჯავშანი
        Booking.objects.create(
            user=self.guest,
            room=self.room,
            contact_name='თამარ',
            contact_phone='+995555333333',
            check_in=self.today + timedelta(days=10),
            check_out=self.today + timedelta(days=12),
            price_per_night=Decimal('120.00'),
            total_price=Decimal('240.00'),
            status=Booking.Status.PENDING,
        )
        Booking.objects.create(
            user=self.guest,
            room=self.room,
            contact_name='თამარ',
            contact_phone='+995555333333',
            check_in=self.today + timedelta(days=14),
            check_out=self.today + timedelta(days=16),
            price_per_night=Decimal('120.00'),
            total_price=Decimal('240.00'),
            status=Booking.Status.REJECTED,
        )

        self.client.force_login(self.owner)
        resp = self.client.get(reverse('bookings:booking-analytics'))
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        data = resp.json()

        self.assertEqual(data['total_bookings'], 4)
        self.assertEqual(data['confirmed_count'], 2)
        self.assertEqual(data['pending_count'], 1)
        self.assertEqual(data['rejected_count'], 1)
        self.assertEqual(data['total_revenue'], '600.00')
        self.assertEqual(data['upcoming_revenue'], '360.00')
        self.assertEqual(data['approval_rate'], 66.7)
        self.assertEqual(data['average_rating'], 4.0)
        self.assertEqual(data['reviews_count'], 2)
        self.assertEqual(data['top_hotels'][0]['revenue'], '600.00')
        self.assertEqual(data['top_hotels'][0]['average_rating'], 4.0)

    def test_booking_voucher_pdf_permissions_and_languages(self):
        today = timezone.localdate()
        confirmed = Booking.objects.create(
            user=self.guest,
            room=self.room,
            contact_name='ნინო კაპანაძე',
            contact_phone='+995599300400',
            check_in=today + timedelta(days=5),
            check_out=today + timedelta(days=8),
            price_per_night=self.room.price_per_night,
            total_price=self.room.price_per_night * 3,
            status=Booking.Status.CONFIRMED,
        )
        pending = Booking.objects.create(
            user=self.guest,
            room=self.room,
            contact_name='ნინო კაპანაძე',
            contact_phone='+995599300400',
            check_in=today + timedelta(days=12),
            check_out=today + timedelta(days=14),
            price_per_night=self.room.price_per_night,
            total_price=self.room.price_per_night * 2,
            status=Booking.Status.PENDING,
        )

        voucher_url = reverse('bookings:booking-voucher', args=[confirmed.pk])

        # ანონიმურ სტუმარს წვდომა არ აქვს
        self.assertEqual(self.client.get(voucher_url).status_code, status.HTTP_403_FORBIDDEN)

        # სხვა მომხმარებელს 404 უბრუნდება
        self.client.force_login(self.other_owner)
        self.assertEqual(self.client.get(voucher_url).status_code, status.HTTP_404_NOT_FOUND)

        # სტუმარი იღებს PDF ვაუჩერს როგორც KA, ისე EN ენაზე
        self.client.force_login(self.guest)
        ka_pdf = self.client.get(voucher_url)
        self.assertEqual(ka_pdf.status_code, status.HTTP_200_OK)
        self.assertEqual(ka_pdf['Content-Type'], 'application/pdf')
        self.assertIn(f'darchi-booking-{confirmed.pk}.pdf', ka_pdf['Content-Disposition'])
        self.assertTrue(ka_pdf.content.startswith(b'%PDF-'))

        en_pdf = self.client.get(voucher_url, {'lang': 'en'})
        self.assertEqual(en_pdf.status_code, status.HTTP_200_OK)
        self.assertEqual(en_pdf['Content-Type'], 'application/pdf')
        self.assertTrue(en_pdf.content.startswith(b'%PDF-'))

        # არადადასტურებულ ჯავშანზე 409 ბრუნდება
        pending_url = reverse('bookings:booking-voucher', args=[pending.pk])
        self.assertEqual(self.client.get(pending_url).status_code, status.HTTP_409_CONFLICT)

        # სასტუმროს მფლობელსაც შეუძლია დადასტურებული ჯავშნის ვაუჩერის გადმოწერა
        self.client.force_login(self.owner)
        owner_pdf = self.client.get(voucher_url, {'lang': 'en'})
        self.assertEqual(owner_pdf.status_code, status.HTTP_200_OK)
        self.assertTrue(owner_pdf.content.startswith(b'%PDF-'))

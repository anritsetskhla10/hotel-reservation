import io
import tempfile
from datetime import timedelta
from decimal import Decimal
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.core.exceptions import ValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.db import IntegrityError
from django.test import TestCase, override_settings
from django.urls import reverse
from django.utils import timezone
from PIL import Image
from rest_framework import status
from rest_framework.test import APIClient

from bookings.models import Booking, Review

from .forms import RoomAdminForm
from .models import Amenity, City, FavoriteHotel, Hotel, HotelPhoto, Room, RoomPhoto
from .validators import MAX_GALLERY_PHOTOS, MAX_IMAGE_SIZE_BYTES, validate_uploaded_image

User = get_user_model()


def make_test_image(name='photo.png', size=(32, 32), color=(33, 91, 69)):
    buffer = io.BytesIO()
    Image.new('RGB', size, color=color).save(buffer, format='PNG')
    return SimpleUploadedFile(name, buffer.getvalue(), content_type='image/png')


class HotelsTestMixin:
    @classmethod
    def setUpTestData(cls):
        super().setUpTestData()
        cls.tbilisi = City.objects.create(name='თბილისი')
        cls.batumi = City.objects.create(name='ბათუმი')

        cls.owner = User.objects.create_user(
            username='owner1',
            email='owner1@example.com',
            phone='+995555111111',
            first_name='დავით',
            last_name='მაისურაძე',
            password='StrongPass!2026',
        )
        cls.other_owner = User.objects.create_user(
            username='owner2',
            email='owner2@example.com',
            phone='+995555222222',
            first_name='ლევან',
            last_name='გელაშვილი',
            password='StrongPass!2026',
        )
        cls.guest = User.objects.create_user(
            username='guest1',
            email='guest1@example.com',
            phone='+995555333333',
            first_name='თამარ',
            last_name='ლომიძე',
            password='StrongPass!2026',
        )
        cls.staff = User.objects.create_user(
            username='staff1',
            email='staff1@example.com',
            phone='+995555444444',
            first_name='ადმინ',
            last_name='სტაფი',
            password='StrongPass!2026',
            is_staff=True,
        )

    def setUp(self):
        super().setUp()
        cache.clear()
        self._media_dir = tempfile.TemporaryDirectory()
        self.addCleanup(self._media_dir.cleanup)
        override = override_settings(MEDIA_ROOT=self._media_dir.name)
        override.enable()
        self.addCleanup(override.disable)

        self.client = APIClient()

    def create_hotel(
        self,
        *,
        owner=None,
        city=None,
        name='აივნის ეზო',
        is_active=True,
        publication_status=Hotel.PublicationStatus.PUBLISHED,
    ):
        return Hotel.objects.create(
            owner=owner or self.owner,
            city=city or self.tbilisi,
            name=name,
            description='სასტუმროს აღწერა',
            address='რუსთაველის 10',
            photo=make_test_image('hotel.png'),
            is_active=is_active,
            publication_status=publication_status,
        )

    def create_room(
        self,
        *,
        hotel,
        room_number='101',
        name='სტანდარტული ნომერი',
        room_type=Room.RoomType.DOUBLE,
        capacity=2,
        price_per_night=Decimal('150.00'),
        is_featured=False,
        is_active=True,
    ):
        return Room.objects.create(
            hotel=hotel,
            room_number=room_number,
            name=name,
            room_type=room_type,
            description='ნომრის აღწერა',
            price_per_night=price_per_night,
            capacity=capacity,
            photo=make_test_image('room.png'),
            is_featured=is_featured,
            is_active=is_active,
        )


class PublicHotelsAndRoomsAPITests(HotelsTestMixin, TestCase):
    def setUp(self):
        super().setUp()
        self.published_tbilisi = self.create_hotel(name='თბილისი პალასი', city=self.tbilisi)
        self.published_batumi = self.create_hotel(name='ბათუმი ბიჩი', city=self.batumi)
        self.pending_hotel = self.create_hotel(
            name='განხილვაში მყოფი',
            publication_status=Hotel.PublicationStatus.PENDING,
        )
        self.inactive_hotel = self.create_hotel(name='გამორთული სასტუმრო', is_active=False)

        self.room_cheap = self.create_room(
            hotel=self.published_tbilisi,
            room_number='101',
            name='ერთადგილიანი',
            room_type=Room.RoomType.SINGLE,
            capacity=1,
            price_per_night=Decimal('90.00'),
            is_featured=False,
        )
        self.room_featured = self.create_room(
            hotel=self.published_tbilisi,
            room_number='201',
            name='საოჯახო ლუქსი',
            room_type=Room.RoomType.FAMILY,
            capacity=4,
            price_per_night=Decimal('250.00'),
            is_featured=True,
        )
        self.room_batumi = self.create_room(
            hotel=self.published_batumi,
            room_number='301',
            name='ორადგილიანი',
            room_type=Room.RoomType.DOUBLE,
            capacity=2,
            price_per_night=Decimal('180.00'),
        )
        self.room_inactive = self.create_room(
            hotel=self.published_tbilisi,
            room_number='999',
            name='გამორთული ნომერი',
            is_active=False,
        )
        self.room_in_pending = self.create_room(
            hotel=self.pending_hotel,
            room_number='101',
            name='მოლოდინის სასტუმროს ნომერი',
        )

    def test_city_list_returns_all_cities_ordered(self):
        response = self.client.get(reverse('hotels:city-list'))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual([city['name'] for city in data], ['ბათუმი', 'თბილისი'])
        # ითვლება მხოლოდ გამოქვეყნებული და აქტიური სასტუმროები
        by_name = {city['name']: city for city in data}
        self.assertEqual(by_name['თბილისი']['hotels_count'], 1)
        self.assertEqual(by_name['ბათუმი']['hotels_count'], 1)
        self.assertIsNotNone(by_name['თბილისი']['cover_photo'])

    def test_hotel_and_room_text_search_and_optional_pagination(self):
        hotel_search = self.client.get(reverse('hotels:hotel-list'), {'search': 'ბიჩი'})
        self.assertEqual(hotel_search.status_code, status.HTTP_200_OK)
        self.assertEqual([h['id'] for h in hotel_search.json()], [self.published_batumi.pk])

        room_search = self.client.get(reverse('hotels:room-list'), {'search': 'ლუქსი'})
        self.assertEqual(room_search.status_code, status.HTTP_200_OK)
        self.assertEqual([r['id'] for r in room_search.json()], [self.room_featured.pk])

        paged = self.client.get(
            reverse('hotels:room-list'),
            {'page': 1, 'page_size': 2, 'sort': 'price_asc'},
        )
        self.assertEqual(paged.status_code, status.HTTP_200_OK)
        body = paged.json()
        self.assertEqual(body['count'], 3)
        self.assertEqual(body['page'], 1)
        self.assertEqual(body['total_pages'], 2)
        self.assertEqual(len(body['results']), 2)
        self.assertIsNotNone(body['next'])

    def test_hotel_list_hides_pending_and_inactive_and_filters_by_city(self):
        response = self.client.get(reverse('hotels:hotel-list'))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        returned_ids = {hotel['id'] for hotel in response.json()}
        self.assertEqual(returned_ids, {self.published_tbilisi.pk, self.published_batumi.pk})

        filtered = self.client.get(reverse('hotels:hotel-list'), {'city': self.batumi.pk})
        self.assertEqual(filtered.status_code, status.HTTP_200_OK)
        self.assertEqual([hotel['id'] for hotel in filtered.json()], [self.published_batumi.pk])

        invalid = self.client.get(reverse('hotels:hotel-list'), {'city': 'abc'})
        self.assertEqual(invalid.status_code, status.HTTP_400_BAD_REQUEST)

    def test_hotel_detail_includes_ordered_gallery_and_hides_unpublished(self):
        second = HotelPhoto.objects.create(
            hotel=self.published_tbilisi,
            image=make_test_image('p2.png'),
            caption='მეორე',
            position=2,
        )
        first = HotelPhoto.objects.create(
            hotel=self.published_tbilisi,
            image=make_test_image('p1.png'),
            caption='პირველი',
            position=1,
        )

        response = self.client.get(
            reverse('hotels:hotel-detail', args=[self.published_tbilisi.pk])
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            [photo['id'] for photo in response.json()['gallery']],
            [first.pk, second.pk],
        )

        pending_detail = self.client.get(
            reverse('hotels:hotel-detail', args=[self.pending_hotel.pk])
        )
        self.assertEqual(pending_detail.status_code, status.HTTP_404_NOT_FOUND)

    def test_room_list_filters_and_sorting(self):
        url = reverse('hotels:room-list')

        all_rooms = self.client.get(url)
        self.assertEqual(
            {room['id'] for room in all_rooms.json()},
            {self.room_cheap.pk, self.room_featured.pk, self.room_batumi.pk},
        )

        by_hotel = self.client.get(url, {'hotel': self.published_tbilisi.pk})
        self.assertEqual(
            {room['id'] for room in by_hotel.json()},
            {self.room_cheap.pk, self.room_featured.pk},
        )

        by_city = self.client.get(url, {'city': self.batumi.pk})
        self.assertEqual([room['id'] for room in by_city.json()], [self.room_batumi.pk])

        invalid_city = self.client.get(url, {'city': 'invalid'})
        self.assertEqual(invalid_city.status_code, status.HTTP_400_BAD_REQUEST)

        by_guests_and_featured = self.client.get(url, {'guests': 3, 'is_featured': 'true'})
        self.assertEqual([room['id'] for room in by_guests_and_featured.json()], [self.room_featured.pk])

        by_price = self.client.get(url, {'min_price': '100', 'max_price': '200'})
        self.assertEqual([room['id'] for room in by_price.json()], [self.room_batumi.pk])

        invalid_price = self.client.get(url, {'min_price': '300', 'max_price': '100'})
        self.assertEqual(invalid_price.status_code, status.HTTP_400_BAD_REQUEST)

        asc = self.client.get(url, {'sort': 'price_asc'})
        self.assertEqual(
            [room['id'] for room in asc.json()],
            [self.room_cheap.pk, self.room_batumi.pk, self.room_featured.pk],
        )

        desc = self.client.get(url, {'sort': 'price_desc'})
        self.assertEqual(
            [room['id'] for room in desc.json()],
            [self.room_featured.pk, self.room_batumi.pk, self.room_cheap.pk],
        )

    def test_room_list_date_availability_excludes_only_confirmed_overlaps(self):
        today = timezone.localdate()
        check_in = today + timedelta(days=5)
        check_out = today + timedelta(days=8)

        # დადასტურებული ჯავშანი ბლოკავს ნომერს
        Booking.objects.create(
            user=self.guest,
            room=self.room_cheap,
            contact_name='თამარ ლომიძე',
            contact_phone='+995555333333',
            check_in=check_in,
            check_out=check_out,
            price_per_night=self.room_cheap.price_per_night,
            total_price=self.room_cheap.price_per_night * 3,
            status=Booking.Status.CONFIRMED,
        )
        # მოლოდინში მყოფი ჯავშანი არ ბლოკავს კალენდარს
        Booking.objects.create(
            user=self.guest,
            room=self.room_featured,
            contact_name='თამარ ლომიძე',
            contact_phone='+995555333333',
            check_in=check_in,
            check_out=check_out,
            price_per_night=self.room_featured.price_per_night,
            total_price=self.room_featured.price_per_night * 3,
            status=Booking.Status.PENDING,
        )

        url = reverse('hotels:room-list')
        overlapping = self.client.get(url, {
            'hotel': self.published_tbilisi.pk,
            'check_in': (check_in + timedelta(days=1)).isoformat(),
            'check_out': (check_out + timedelta(days=1)).isoformat(),
        })
        self.assertEqual(overlapping.status_code, status.HTTP_200_OK)
        self.assertEqual([room['id'] for room in overlapping.json()], [self.room_featured.pk])

        # გასვლის დღეზე ახალი შესვლა დასაშვებია
        adjacent = self.client.get(url, {
            'hotel': self.published_tbilisi.pk,
            'check_in': check_out.isoformat(),
            'check_out': (check_out + timedelta(days=2)).isoformat(),
        })
        self.assertEqual(
            {room['id'] for room in adjacent.json()},
            {self.room_cheap.pk, self.room_featured.pk},
        )

        missing_checkout = self.client.get(url, {'check_in': check_in.isoformat()})
        self.assertEqual(missing_checkout.status_code, status.HTTP_400_BAD_REQUEST)

    def test_room_availability_calendar_clips_range_and_validates_window(self):
        today = timezone.localdate()
        start = today + timedelta(days=10)
        end = today + timedelta(days=20)

        Booking.objects.create(
            user=self.guest,
            room=self.room_cheap,
            contact_name='თამარ',
            contact_phone='+995555333333',
            check_in=today + timedelta(days=8),
            check_out=today + timedelta(days=12),
            price_per_night=self.room_cheap.price_per_night,
            total_price=self.room_cheap.price_per_night * 4,
            status=Booking.Status.CONFIRMED,
        )
        Booking.objects.create(
            user=self.guest,
            room=self.room_cheap,
            contact_name='თამარ',
            contact_phone='+995555333333',
            check_in=today + timedelta(days=15),
            check_out=today + timedelta(days=17),
            price_per_night=self.room_cheap.price_per_night,
            total_price=self.room_cheap.price_per_night * 2,
            status=Booking.Status.PENDING,
        )

        url = reverse('hotels:room-availability', args=[self.room_cheap.pk])
        response = self.client.get(url, {'start': start.isoformat(), 'end': end.isoformat()})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            response.json()['booked_dates'],
            [
                (today + timedelta(days=10)).isoformat(),
                (today + timedelta(days=11)).isoformat(),
            ],
        )

        too_wide = self.client.get(url, {
            'start': start.isoformat(),
            'end': (start + timedelta(days=63)).isoformat(),
        })
        self.assertEqual(too_wide.status_code, status.HTTP_400_BAD_REQUEST)

        hidden_room = self.client.get(
            reverse('hotels:room-availability', args=[self.room_in_pending.pk]),
            {'start': start.isoformat(), 'end': end.isoformat()},
        )
        self.assertEqual(hidden_room.status_code, status.HTTP_404_NOT_FOUND)


class RoomModelAndFormTests(HotelsTestMixin, TestCase):
    def test_room_clean_enforces_fixed_capacity(self):
        hotel = self.create_hotel()
        room = Room(
            hotel=hotel,
            room_number='105',
            name='ერთადგილიანი',
            room_type=Room.RoomType.SINGLE,
            description='აღწერა',
            price_per_night=Decimal('100.00'),
            capacity=2,
            photo=make_test_image('r.png'),
        )

        with self.assertRaises(ValidationError) as ctx:
            room.clean()
        self.assertIn('capacity', ctx.exception.message_dict)

    def test_database_enforces_fixed_room_capacity_constraint(self):
        hotel = self.create_hotel()
        with self.assertRaises(IntegrityError):
            self.create_room(
                hotel=hotel,
                room_number='106',
                room_type=Room.RoomType.SINGLE,
                capacity=2,
            )

    def test_image_validator_rejects_oversized_and_unsupported_formats(self):
        bmp_buffer = io.BytesIO()
        Image.new('RGB', (16, 16)).save(bmp_buffer, format='BMP')
        bmp_file = SimpleUploadedFile('test.bmp', bmp_buffer.getvalue(), content_type='image/bmp')
        with self.assertRaises(ValidationError):
            validate_uploaded_image(bmp_file)

        oversized = SimpleUploadedFile(
            'big.png',
            b'x' * (MAX_IMAGE_SIZE_BYTES + 1),
            content_type='image/png',
        )
        with self.assertRaises(ValidationError):
            validate_uploaded_image(oversized)

    def test_room_number_unique_per_hotel(self):
        hotel = self.create_hotel()
        self.create_room(hotel=hotel, room_number='101')

        with self.assertRaises(IntegrityError):
            self.create_room(hotel=hotel, room_number='101')

    def test_room_admin_form_assigns_fixed_and_default_capacities(self):
        hotel = self.create_hotel()
        base = {
            'hotel': hotel.pk,
            'room_number': '102',
            'name': 'ნომერი',
            'description': 'აღწერა',
            'price_per_night': '120.00',
            'is_active': True,
        }

        triple_form = RoomAdminForm(
            data={**base, 'room_type': Room.RoomType.TRIPLE, 'capacity': ''},
            files={'photo': make_test_image('t.png')},
        )
        self.assertTrue(triple_form.is_valid(), triple_form.errors)
        self.assertEqual(triple_form.cleaned_data['capacity'], 3)

        family_form = RoomAdminForm(
            data={**base, 'room_number': '103', 'room_type': Room.RoomType.FAMILY, 'capacity': ''},
            files={'photo': make_test_image('f.png')},
        )
        self.assertTrue(family_form.is_valid(), family_form.errors)
        self.assertEqual(family_form.cleaned_data['capacity'], 4)

        other_form = RoomAdminForm(
            data={**base, 'room_number': '104', 'room_type': Room.RoomType.OTHER, 'capacity': ''},
            files={'photo': make_test_image('o.png')},
        )
        self.assertFalse(other_form.is_valid())
        self.assertIn('capacity', other_form.errors)


class OwnerManagementAPITests(HotelsTestMixin, TestCase):
    def setUp(self):
        super().setUp()
        self.hotel = self.create_hotel(owner=self.owner, name='ჩემი სასტუმრო')
        self.other_hotel = self.create_hotel(owner=self.other_owner, name='სხვისი სასტუმრო')
        self.room = self.create_room(hotel=self.hotel, room_number='101')
        self.other_room = self.create_room(hotel=self.other_hotel, room_number='101')

    def test_owner_endpoints_require_site_user(self):
        url = reverse('hotels:my-hotel-list')
        self.assertEqual(self.client.get(url).status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_login(self.staff)
        self.assertEqual(self.client.get(url).status_code, status.HTTP_403_FORBIDDEN)

    def test_owner_creates_and_lists_only_own_hotels(self):
        self.client.force_login(self.owner)
        url = reverse('hotels:my-hotel-list')

        create_response = self.client.post(
            url,
            {
                'name': 'ახალი ბუტიკი',
                'city': self.tbilisi.pk,
                'address': 'ჭავჭავაძის 5',
                'description': 'აღწერა',
                'photo': make_test_image('new.png'),
                'publication_status': Hotel.PublicationStatus.PUBLISHED,
            },
            format='multipart',
        )
        self.assertEqual(create_response.status_code, status.HTTP_201_CREATED)
        created = Hotel.objects.get(pk=create_response.json()['id'])
        self.assertEqual(created.owner, self.owner)
        self.assertEqual(created.publication_status, Hotel.PublicationStatus.PENDING)

        list_response = self.client.get(url)
        self.assertEqual(list_response.status_code, status.HTTP_200_OK)
        self.assertEqual({h['id'] for h in list_response.json()}, {self.hotel.pk, created.pk})

    def test_owner_cannot_edit_other_owners_hotel(self):
        self.client.force_login(self.owner)
        response = self.client.patch(
            reverse('hotels:my-hotel-edit', args=[self.other_hotel.pk]),
            {'name': 'შეცვლილი'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_owner_hotel_edit_moderation_and_pause_and_photo_cleanup(self):
        self.client.force_login(self.owner)
        edit_url = reverse('hotels:my-hotel-edit', args=[self.hotel.pk])

        # მხოლოდ is_active-ის შეცვლა სტატუსს არ აბრუნებს pending-ზე
        paused = self.client.patch(
            edit_url,
            {
                'name': self.hotel.name,
                'city': self.hotel.city_id,
                'address': self.hotel.address,
                'description': self.hotel.description,
                'is_active': 'false',
            },
            format='multipart',
        )
        self.assertEqual(paused.status_code, status.HTTP_200_OK)
        self.hotel.refresh_from_db()
        self.assertFalse(self.hotel.is_active)
        self.assertEqual(self.hotel.publication_status, Hotel.PublicationStatus.PUBLISHED)

        # შინაარსისა და ფოტოს შეცვლა აბრუნებს pending-ზე და შლის ძველ ფოტოს
        old_photo_name = self.hotel.photo.name
        storage = self.hotel.photo.storage
        self.assertTrue(storage.exists(old_photo_name))

        with self.captureOnCommitCallbacks(execute=True):
            edited = self.client.patch(
                edit_url,
                {
                    'name': 'განახლებული სასტუმრო',
                    'photo': make_test_image('updated.png'),
                    'is_active': 'true',
                },
                format='multipart',
            )
        self.assertEqual(edited.status_code, status.HTTP_200_OK)
        self.hotel.refresh_from_db()
        self.assertTrue(self.hotel.is_active)
        self.assertEqual(self.hotel.publication_status, Hotel.PublicationStatus.PENDING)
        self.assertFalse(storage.exists(old_photo_name))
        self.assertTrue(storage.exists(self.hotel.photo.name))

    def test_owner_room_create_edit_and_featured_toggle(self):
        self.client.force_login(self.owner)
        list_url = reverse('hotels:my-room-list', args=[self.hotel.pk])

        # ფიქსირებული ტევადობის ავტომატური დაყენება
        created = self.client.post(
            list_url,
            {
                'room_number': '202',
                'name': 'სამადგილიანი',
                'room_type': Room.RoomType.TRIPLE,
                'capacity': 1,
                'price_per_night': '210.00',
                'description': 'აღწერა',
                'photo': make_test_image('r202.png'),
            },
            format='multipart',
        )
        self.assertEqual(created.status_code, status.HTTP_201_CREATED)
        self.assertEqual(created.json()['capacity'], 3)

        # განმეორებული ნომრის კოდი იმავე სასტუმროში
        duplicate = self.client.post(
            list_url,
            {
                'room_number': '202',
                'name': 'დუბლიკატი',
                'room_type': Room.RoomType.SINGLE,
                'price_per_night': '100.00',
                'description': 'აღწერა',
                'photo': make_test_image('dup.png'),
            },
            format='multipart',
        )
        self.assertEqual(duplicate.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('room_number', duplicate.json())

        # ნომრის რედაქტირება და აქტიურობის შეცვლა
        edit_url = reverse('hotels:my-room-edit', args=[self.hotel.pk, self.room.pk])
        edited = self.client.patch(
            edit_url,
            {'is_active': False, 'is_featured': True},
            format='json',
        )
        self.assertEqual(edited.status_code, status.HTTP_200_OK)
        self.room.refresh_from_db()
        self.assertFalse(self.room.is_active)
        self.assertFalse(self.room.is_featured)

        # გამორჩეულობის გადართვა ცალკე endpoint-ით
        featured_url = reverse('hotels:my-room-featured', args=[self.hotel.pk, self.room.pk])
        featured = self.client.patch(featured_url, {'is_featured': True}, format='json')
        self.assertEqual(featured.status_code, status.HTTP_200_OK)
        self.room.refresh_from_db()
        self.assertTrue(self.room.is_featured)

        # სხვის ნომერზე წვდომის შეზღუდვა
        foreign_edit = self.client.patch(
            reverse('hotels:my-room-edit', args=[self.other_hotel.pk, self.other_room.pk]),
            {'name': 'არასწორი'},
            format='json',
        )
        self.assertEqual(foreign_edit.status_code, status.HTTP_404_NOT_FOUND)

    def test_owner_gallery_crud_and_ownership(self):
        self.client.force_login(self.owner)
        hotel_gallery_url = reverse('hotels:my-hotel-photo-list', args=[self.hotel.pk])

        uploaded = self.client.post(
            hotel_gallery_url,
            {'image': make_test_image('g1.png'), 'caption': 'ეზო', 'position': 2},
            format='multipart',
        )
        self.assertEqual(uploaded.status_code, status.HTTP_201_CREATED)
        photo_id = uploaded.json()['id']

        detail_url = reverse('hotels:my-hotel-photo-detail', args=[self.hotel.pk, photo_id])
        patched = self.client.patch(
            detail_url,
            {'caption': 'განახლებული ეზო', 'position': 0},
            format='json',
        )
        self.assertEqual(patched.status_code, status.HTTP_200_OK)
        self.assertEqual(patched.json()['caption'], 'განახლებული ეზო')
        self.assertEqual(patched.json()['position'], 0)

        photo_obj = HotelPhoto.objects.get(pk=photo_id)
        photo_name = photo_obj.image.name
        storage = photo_obj.image.storage
        self.assertTrue(storage.exists(photo_name))

        with self.captureOnCommitCallbacks(execute=True):
            deleted = self.client.delete(detail_url)
        self.assertEqual(deleted.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(HotelPhoto.objects.filter(pk=photo_id).exists())
        self.assertFalse(storage.exists(photo_name))

        # გალერეის რაოდენობის ლიმიტის შემოწმება
        for idx in range(MAX_GALLERY_PHOTOS):
            HotelPhoto.objects.create(
                hotel=self.hotel,
                image=make_test_image(f'cap_{idx}.png'),
                position=idx,
            )
        over_limit = self.client.post(
            hotel_gallery_url,
            {'image': make_test_image('extra.png'), 'caption': 'ზედმეტი', 'position': 99},
            format='multipart',
        )
        self.assertEqual(over_limit.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('image', over_limit.json())

        # ნომრის გალერეა და სხვისი ნომრის დაცვა
        room_gallery_url = reverse('hotels:my-room-photo-list', args=[self.hotel.pk, self.room.pk])
        room_photo = self.client.post(
            room_gallery_url,
            {'image': make_test_image('rg1.png'), 'caption': 'აივანი', 'position': 1},
            format='multipart',
        )
        self.assertEqual(room_photo.status_code, status.HTTP_201_CREATED)
        self.assertTrue(RoomPhoto.objects.filter(pk=room_photo.json()['id']).exists())

        other_gallery = self.client.get(
            reverse('hotels:my-room-photo-list', args=[self.other_hotel.pk, self.other_room.pk])
        )
        self.assertEqual(other_gallery.status_code, status.HTTP_404_NOT_FOUND)

    def test_seed_demo_command_is_idempotent(self):
        out = io.StringIO()
        call_command('seed_demo', stdout=out)
        cities_after_first = City.objects.count()
        hotels_after_first = Hotel.objects.count()
        rooms_after_first = Room.objects.count()
        bookings_after_first = Booking.objects.count()

        self.assertGreaterEqual(cities_after_first, 10)
        self.assertGreaterEqual(hotels_after_first, 16)
        self.assertGreaterEqual(rooms_after_first, 25)

        call_command('seed_demo', stdout=out)
        self.assertEqual(City.objects.count(), cities_after_first)
        self.assertEqual(Hotel.objects.count(), hotels_after_first)
        self.assertEqual(Room.objects.count(), rooms_after_first)
        self.assertEqual(Booking.objects.count(), bookings_after_first)
        self.assertTrue(User.objects.filter(username='demo_owner').exists())
        self.assertTrue(User.objects.filter(username='demo_guest').exists())

        # სხვა კალენდარულ დღეს ხელახალი გაშვება არ უნდა იწვევდეს ExclusionViolation-ს
        two_days_later = timezone.localdate() + timedelta(days=2)
        with patch('hotels.management.commands.seed_demo.timezone.localdate', return_value=two_days_later):
            call_command('seed_demo', stdout=out)
        self.assertEqual(Booking.objects.count(), bookings_after_first)

        # --only-if-empty სწრაფად ტოვებს გაშვებას, როცა ბაზაში სასტუმროები უკვე არსებობს
        skip_out = io.StringIO()
        call_command('seed_demo', only_if_empty=True, stdout=skip_out)
        self.assertIn('გამოტოვებულია', skip_out.getvalue())

    def test_start_script_skips_demo_seed_by_default_and_when_populated(self):
        import os
        import start

        # ნაგულისხმევად (RUN_DEMO_SEED არ არის მითითებული) seed_demo არ ეშვება
        with (
            patch.dict(os.environ, {}, clear=False),
            patch('django.core.management.call_command') as mock_call,
        ):
            os.environ.pop('RUN_DEMO_SEED', None)
            os.environ.pop('SEED_DEMO', None)
            start.maybe_run_demo_seed()
            mock_call.assert_not_called()

        # RUN_DEMO_SEED=true ან ძველი SEED_DEMO=true ტოვებს seed_demo-ს, თუ სასტუმროები უკვე არსებობს
        with (
            patch.dict(os.environ, {'SEED_DEMO': 'true'}, clear=False),
            patch('django.core.management.call_command') as mock_call,
        ):
            os.environ.pop('RUN_DEMO_SEED', None)
            start.maybe_run_demo_seed()
            mock_call.assert_not_called()

        # RUN_DEMO_SEED=force ყოველთვის უშვებს seed_demo-ს
        with (
            patch.dict(os.environ, {'RUN_DEMO_SEED': 'force'}, clear=False),
            patch('django.core.management.call_command') as mock_call,
        ):
            start.maybe_run_demo_seed()
            mock_call.assert_called_once_with('seed_demo')

    def test_openapi_schema_and_swagger_docs_endpoints(self):
        schema_resp = self.client.get(reverse('api-schema'))
        self.assertEqual(schema_resp.status_code, status.HTTP_200_OK)

        docs_resp = self.client.get(reverse('api-docs'))
        self.assertEqual(docs_resp.status_code, status.HTTP_200_OK)

    def test_cloudinary_media_storage_save_url_and_delete(self):
        from config.storage import CloudinaryMediaStorage

        storage = CloudinaryMediaStorage()
        image_file = make_test_image('cover.png')

        with patch('cloudinary.uploader.upload') as mock_upload:
            mock_upload.return_value = {
                'public_id': 'darchi/hotels/cover_12345678',
                'format': 'png',
            }
            saved_name = storage.save('hotels/cover.png', image_file)

        self.assertEqual(saved_name, 'darchi/hotels/cover_12345678.png')
        mock_upload.assert_called_once()

        with patch('cloudinary.utils.cloudinary_url') as mock_url:
            mock_url.return_value = ('https://res.cloudinary.com/demo/image/upload/darchi/hotels/cover_12345678.png', {})
            self.assertTrue(storage.url(saved_name).startswith('https://res.cloudinary.com/'))

        with patch('cloudinary.uploader.destroy') as mock_destroy:
            storage.delete(saved_name)
        mock_destroy.assert_called_once_with(
            'darchi/hotels/cover_12345678',
            resource_type='image',
            invalidate=True,
        )

    def test_amenities_filtering_and_owner_amenity_updates(self):
        wifi = Amenity.objects.create(slug='wifi', name='Wi-Fi')
        pool = Amenity.objects.create(slug='pool', name='აუზი')
        self.hotel.amenities.set([wifi, pool])
        self.other_hotel.amenities.set([wifi])

        amenity_list = self.client.get(reverse('hotels:amenity-list'))
        self.assertEqual(amenity_list.status_code, status.HTTP_200_OK)
        self.assertEqual(len(amenity_list.json()), 2)

        # მულტი-ფილტრაცია: მხოლოდ ორივე კეთილმოწყობის მქონე სასტუმრო და ნომერი
        filtered_hotels = self.client.get(reverse('hotels:hotel-list'), {'amenities': 'wifi,pool'})
        self.assertEqual([h['id'] for h in filtered_hotels.json()], [self.hotel.pk])

        filtered_rooms = self.client.get(reverse('hotels:room-list'), {'amenities': 'wifi,pool'})
        self.assertEqual([r['id'] for r in filtered_rooms.json()], [self.room.pk])

        # მფლობელის მიერ კეთილმოწყობის განახლება სტატუსს არ აბრუნებს pending-ზე
        self.client.force_login(self.owner)
        updated = self.client.patch(
            reverse('hotels:my-hotel-edit', args=[self.hotel.pk]),
            {'amenities': [wifi.pk]},
            format='json',
        )
        self.assertEqual(updated.status_code, status.HTTP_200_OK)
        self.hotel.refresh_from_db()
        self.assertEqual(list(self.hotel.amenities.values_list('pk', flat=True)), [wifi.pk])
        self.assertEqual(self.hotel.publication_status, Hotel.PublicationStatus.PUBLISHED)

    def test_favorites_toggle_and_list_and_rating_sort(self):
        pending = self.create_hotel(
            owner=self.owner,
            name='არაგამოქვეყნებული',
            publication_status=Hotel.PublicationStatus.PENDING,
        )

        # ანონიმურ სტუმარს წვდომა არ აქვს
        self.assertEqual(
            self.client.get(reverse('hotels:favorite-list')).status_code,
            status.HTTP_403_FORBIDDEN,
        )

        self.client.force_login(self.guest)
        toggle_url = reverse('hotels:favorite-toggle', args=[self.hotel.pk])

        added = self.client.post(toggle_url)
        self.assertEqual(added.status_code, status.HTTP_201_CREATED)
        added_again = self.client.post(toggle_url)
        self.assertEqual(added_again.status_code, status.HTTP_200_OK)

        # არაგამოქვეყნებული სასტუმრო რჩეულებში არ ემატება
        self.assertEqual(
            self.client.post(reverse('hotels:favorite-toggle', args=[pending.pk])).status_code,
            status.HTTP_404_NOT_FOUND,
        )

        fav_list = self.client.get(reverse('hotels:favorite-list'))
        self.assertEqual([h['id'] for h in fav_list.json()], [self.hotel.pk])

        removed = self.client.delete(toggle_url)
        self.assertEqual(removed.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(FavoriteHotel.objects.filter(user=self.guest, hotel=self.hotel).exists())

        # რეიტინგით დალაგება (რეიტინგიანი სასტუმრო პირველზე)
        today = timezone.localdate()
        completed = Booking.objects.create(
            user=self.guest,
            room=self.other_room,
            contact_name='თამარ',
            contact_phone='+995555333333',
            check_in=today - timedelta(days=5),
            check_out=today - timedelta(days=3),
            price_per_night=self.other_room.price_per_night,
            total_price=self.other_room.price_per_night * 2,
            status=Booking.Status.CONFIRMED,
        )
        Review.objects.create(
            booking=completed,
            user=self.guest,
            hotel=self.other_hotel,
            rating=5,
            comment='შესანიშნავია',
        )
        sorted_hotels = self.client.get(reverse('hotels:hotel-list'), {'sort': 'rating_desc'})
        self.assertEqual(sorted_hotels.json()[0]['id'], self.other_hotel.pk)
        self.assertEqual(sorted_hotels.json()[0]['average_rating'], 5.0)
        self.assertEqual(sorted_hotels.json()[0]['reviews_count'], 1)

    def test_coordinates_validation_and_english_fields_search(self):
        self.client.force_login(self.owner)
        edit_url = reverse('hotels:my-hotel-edit', args=[self.hotel.pk])

        # მხოლოდ განედის მითითება გრძედის გარეშე უნდა დაიბლოკოს
        partial = self.client.patch(
            edit_url,
            {'latitude': '41.690812'},
            format='json',
        )
        self.assertEqual(partial.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('latitude', partial.json())

        # სწორი კოორდინატები და ინგლისური ველები
        updated = self.client.patch(
            edit_url,
            {
                'latitude': '41.690812',
                'longitude': '44.800715',
            },
            format='json',
        )
        self.assertEqual(updated.status_code, status.HTTP_200_OK)
        self.hotel.refresh_from_db()
        self.assertEqual(self.hotel.publication_status, Hotel.PublicationStatus.PUBLISHED)
        self.assertEqual(str(self.hotel.latitude), '41.690812')
        self.assertEqual(str(self.hotel.longitude), '44.800715')

        self.hotel.name_en = 'Sololaki Boutique Yard'
        self.hotel.address_en = '18 Asatiani St'
        self.hotel.save(update_fields=['name_en', 'address_en'])
        self.room.name_en = 'Sunny Balcony Room'
        self.room.save(update_fields=['name_en'])

        hotel_search = self.client.get(reverse('hotels:hotel-list'), {'search': 'Sololaki'})
        self.assertEqual([h['id'] for h in hotel_search.json()], [self.hotel.pk])
        self.assertEqual(hotel_search.json()[0]['name_en'], 'Sololaki Boutique Yard')
        self.assertEqual(hotel_search.json()[0]['latitude'], '41.690812')

        room_search = self.client.get(reverse('hotels:room-list'), {'search': 'Sunny Balcony'})
        self.assertEqual([r['id'] for r in room_search.json()], [self.room.pk])
        self.assertEqual(room_search.json()[0]['name_en'], 'Sunny Balcony Room')
        self.assertEqual(room_search.json()[0]['hotel_name_en'], 'Sololaki Boutique Yard')

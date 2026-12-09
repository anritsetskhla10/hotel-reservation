from decimal import Decimal

from django.core.exceptions import PermissionDenied as DjangoPermissionDenied
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db.models import Avg, Count, Q, Sum
from django.db.models.functions import TruncMonth
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.authentication import SessionAuthentication
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError
from rest_framework.generics import GenericAPIView, ListAPIView, ListCreateAPIView
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsSiteUser
from hotels.models import Hotel
from hotels.pagination import OptionalPageNumberPagination

from .models import Booking, Review
from .serializers import (
    BookingCreateSerializer,
    BookingListFilters,
    BookingSerializer,
    IncomingBookingListFilters,
    ReviewCreateSerializer,
    ReviewSerializer,
)
from .services import (
    BookingConflict,
    OwnHotelBookingDenied,
    cancel_booking,
    create_booking,
    create_review,
    decide_booking,
)
from .voucher import build_booking_voucher_pdf


# საკუთარი ჯავშნების სია და ახალი მოთხოვნის შექმნა
class BookingListCreateView(ListCreateAPIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsSiteUser]
    serializer_class = BookingSerializer
    pagination_class = OptionalPageNumberPagination

    def get_throttles(self):
        self.throttle_scope = 'booking_create' if self.request.method == 'POST' else None
        return super().get_throttles()

    def get_queryset(self):
        bookings = Booking.objects.filter(
            user=self.request.user,
        ).select_related('room__hotel__city', 'review')

        # ქალაქის ფილტრის შემოწმება
        filters = BookingListFilters(data=self.request.query_params.dict())
        filters.is_valid(raise_exception=True)

        city_id = filters.validated_data.get('city')
        if city_id is not None:
            bookings = bookings.filter(room__hotel__city_id=city_id)

        return bookings

    # სერიალიზერის არჩევა მოთხოვნის მეთოდით
    def get_serializer_class(self):
        if self.request.method == 'POST':
            return BookingCreateSerializer

        return BookingSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        # მოთხოვნის შექმნა მოლოდინის სტატუსით
        try:
            booking = create_booking(
                user=request.user,
                status=Booking.Status.PENDING,
                **serializer.validated_data,
            )
        except OwnHotelBookingDenied as error:
            raise PermissionDenied({
                'code': 'own_hotel_booking',
                'detail': str(error),
            }) from error
        except DjangoValidationError as error:
            # სერვისის შეცდომის API პასუხად გარდაქმნა
            if hasattr(error, 'error_dict'):
                detail = error.message_dict
            else:
                detail = error.messages

            raise ValidationError(detail) from error

        response_data = BookingSerializer(
            booking,
            context=self.get_serializer_context(),
        ).data
        return Response(response_data, status=status.HTTP_201_CREATED)


# ჯავშნის გაუქმება
class BookingCancelView(GenericAPIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsSiteUser]
    serializer_class = BookingSerializer

    def post(self, request, pk):
        try:
            booking = cancel_booking(user=request.user, booking_id=pk)
        except BookingConflict as error:
            return Response(
                {'detail': str(error)},
                status=status.HTTP_409_CONFLICT,
            )
        except (DjangoPermissionDenied, DjangoValidationError) as error:
            raise NotFound('ჯავშანი ვერ მოიძებნა.') from error

        return Response(self.get_serializer(booking).data)


# მფლობელის სასტუმროებში შემოსული მოთხოვნები
class IncomingBookingListView(ListAPIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsSiteUser]
    serializer_class = BookingSerializer
    pagination_class = OptionalPageNumberPagination

    def get_queryset(self):
        filters = IncomingBookingListFilters(data=self.request.query_params.dict())
        filters.is_valid(raise_exception=True)
        values = filters.validated_data

        bookings = Booking.objects.filter(
            room__hotel__owner=self.request.user,
        ).select_related('room__hotel__city', 'review')

        if 'status' in values:
            bookings = bookings.filter(status=values['status'])

        if 'hotel' in values:
            bookings = bookings.filter(room__hotel_id=values['hotel'])

        return bookings


# მფლობელის მიერ დადასტურება ან უარყოფა
class BookingDecisionView(GenericAPIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsSiteUser]
    serializer_class = BookingSerializer
    confirm = False

    def post(self, request, pk):
        try:
            booking = decide_booking(
                owner=request.user,
                booking_id=pk,
                confirm=self.confirm,
            )
        except Booking.DoesNotExist as error:
            raise NotFound('ჯავშანი ვერ მოიძებნა.') from error
        except BookingConflict as error:
            return Response(
                {'detail': str(error)},
                status=status.HTTP_409_CONFLICT,
            )

        return Response(self.get_serializer(booking).data)


# ჯავშანზე ვერიფიცირებული შეფასების დატოვება
class BookingReviewCreateView(GenericAPIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsSiteUser]
    serializer_class = ReviewCreateSerializer

    def post(self, request, pk):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            review = create_review(
                user=request.user,
                booking_id=pk,
                **serializer.validated_data,
            )
        except BookingConflict as error:
            return Response(
                {'detail': str(error)},
                status=status.HTTP_409_CONFLICT,
            )
        except (DjangoPermissionDenied, DjangoValidationError) as error:
            raise NotFound('ჯავშანი ვერ მოიძებნა.') from error

        return Response(
            ReviewSerializer(review).data,
            status=status.HTTP_201_CREATED,
        )


# სასტუმროს საჯარო შეფასებების სია
class HotelReviewListView(ListAPIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    serializer_class = ReviewSerializer
    pagination_class = OptionalPageNumberPagination

    def get_queryset(self):
        hotel = get_object_or_404(
            Hotel,
            pk=self.kwargs['hotel_id'],
            is_active=True,
            publication_status=Hotel.PublicationStatus.PUBLISHED,
        )
        return hotel.reviews.select_related('user')


# მფლობელის ანალიტიკის შეჯამება
class OwnerAnalyticsView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsSiteUser]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        today = timezone.localdate()
        owner_bookings = Booking.objects.filter(room__hotel__owner=request.user)
        owner_reviews = Review.objects.filter(hotel__owner=request.user)

        summary = owner_bookings.aggregate(
            total_bookings=Count('id'),
            confirmed_count=Count('id', filter=Q(status=Booking.Status.CONFIRMED)),
            pending_count=Count('id', filter=Q(status=Booking.Status.PENDING)),
            rejected_count=Count('id', filter=Q(status=Booking.Status.REJECTED)),
            cancelled_count=Count('id', filter=Q(status=Booking.Status.CANCELLED)),
            total_revenue=Sum('total_price', filter=Q(status=Booking.Status.CONFIRMED)),
            upcoming_revenue=Sum(
                'total_price',
                filter=Q(status=Booking.Status.CONFIRMED, check_out__gt=today),
            ),
        )

        decided = summary['confirmed_count'] + summary['rejected_count']
        approval_rate = (
            round((summary['confirmed_count'] / decided) * 100, 1)
            if decided > 0
            else None
        )

        review_summary = owner_reviews.aggregate(
            average_rating=Avg('rating'),
            reviews_count=Count('id'),
        )

        monthly_rows = (
            owner_bookings.filter(status=Booking.Status.CONFIRMED)
            .annotate(month=TruncMonth('check_in'))
            .values('month')
            .annotate(
                bookings_count=Count('id'),
                revenue=Sum('total_price'),
            )
            .order_by('-month')[:6]
        )
        monthly = [
            {
                'month': row['month'].strftime('%Y-%m'),
                'bookings_count': row['bookings_count'],
                'revenue': f"{(row['revenue'] or Decimal('0.00')):.2f}",
            }
            for row in reversed(list(monthly_rows))
        ]

        # ჯავშნებისა და შეფასებების აგრეგაცია ცალ-ცალკე (multi-join გამრავლების თავიდან ასაცილებლად)
        booking_stats = {
            row['room__hotel_id']: row
            for row in owner_bookings.filter(status=Booking.Status.CONFIRMED)
            .values('room__hotel_id')
            .annotate(confirmed_count=Count('id'), revenue=Sum('total_price'))
        }
        review_stats = {
            row['hotel_id']: row
            for row in owner_reviews.values('hotel_id').annotate(
                average_rating=Avg('rating'),
                reviews_count=Count('id'),
            )
        }

        hotels = list(Hotel.objects.filter(owner=request.user).only('id', 'name', 'name_en'))
        top_hotels = [
            {
                'id': h.pk,
                'name': h.name,
                'name_en': h.name_en,
                'confirmed_count': booking_stats.get(h.pk, {}).get('confirmed_count', 0),
                'revenue': f"{(booking_stats.get(h.pk, {}).get('revenue') or Decimal('0.00')):.2f}",
                'average_rating': (
                    round(float(review_stats[h.pk]['average_rating']), 1)
                    if h.pk in review_stats and review_stats[h.pk]['average_rating'] is not None
                    else None
                ),
                'reviews_count': review_stats.get(h.pk, {}).get('reviews_count', 0),
            }
            for h in hotels
        ]
        top_hotels.sort(key=lambda item: (-item['confirmed_count'], item['name']))

        return Response({
            'total_bookings': summary['total_bookings'],
            'confirmed_count': summary['confirmed_count'],
            'pending_count': summary['pending_count'],
            'rejected_count': summary['rejected_count'],
            'cancelled_count': summary['cancelled_count'],
            'total_revenue': f"{(summary['total_revenue'] or Decimal('0.00')):.2f}",
            'upcoming_revenue': f"{(summary['upcoming_revenue'] or Decimal('0.00')):.2f}",
            'approval_rate': approval_rate,
            'average_rating': (
                round(float(review_summary['average_rating']), 1)
                if review_summary['average_rating'] is not None
                else None
            ),
            'reviews_count': review_summary['reviews_count'],
            'monthly': monthly,
            'top_hotels': top_hotels,
        })


# დადასტურებული ჯავშნის PDF ქვითარი (სტუმრისთვის ან მფლობელისთვის)
class BookingVoucherPDFView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsSiteUser]

    @extend_schema(responses={(200, 'application/pdf'): OpenApiTypes.BINARY})
    def get(self, request, pk):
        booking = get_object_or_404(
            Booking.objects.select_related('room__hotel__city'),
            Q(user=request.user) | Q(room__hotel__owner=request.user),
            pk=pk,
        )
        if booking.status != Booking.Status.CONFIRMED:
            return Response(
                {'detail': 'PDF ქვითარი ხელმისაწვდომია მხოლოდ დადასტურებული ჯავშნისთვის.'},
                status=status.HTTP_409_CONFLICT,
            )

        lang = 'en' if request.query_params.get('lang') == 'en' else 'ka'
        pdf_bytes = build_booking_voucher_pdf(booking, lang=lang)
        response = HttpResponse(pdf_bytes, content_type='application/pdf')
        response['Content-Disposition'] = f'attachment; filename="darchi-booking-{booking.pk}.pdf"'
        return response

from django.db.models import Avg, Count, Exists, F, OuterRef, Q, Subquery
from django.shortcuts import get_object_or_404
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.authentication import SessionAuthentication
from rest_framework.generics import ListAPIView, RetrieveAPIView
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsSiteUser
from bookings.services import overlapping_bookings

from .models import Amenity, City, FavoriteHotel, Hotel, Room
from .pagination import OptionalPageNumberPagination
from .serializers import (
    AmenitySerializer,
    CityListSerializer,
    HotelDetailSerializer,
    HotelListFilters,
    HotelSerializer,
    RoomDetailSerializer,
    RoomListFilters,
    RoomSerializer,
)


def _parse_amenity_slugs(raw_value):
    if not raw_value:
        return []
    return [slug.strip() for slug in raw_value.split(',') if slug.strip()]


def _public_hotels_queryset():
    return (
        Hotel.objects.filter(
            is_active=True,
            publication_status=Hotel.PublicationStatus.PUBLISHED,
        )
        .select_related('city')
        .prefetch_related('amenities')
        .annotate(
            average_rating=Avg('reviews__rating'),
            reviews_count=Count('reviews', distinct=True),
        )
    )


# კეთილმოწყობების საჯარო სია
class AmenityListView(ListAPIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    queryset = Amenity.objects.all()
    serializer_class = AmenitySerializer


# ქალაქების საჯარო სია
class CityListView(ListAPIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    serializer_class = CityListSerializer

    def get_queryset(self):
        published_hotels = Hotel.objects.filter(
            city=OuterRef('pk'),
            is_active=True,
            publication_status=Hotel.PublicationStatus.PUBLISHED,
        )
        return City.objects.annotate(
            hotels_count=Count(
                'hotels',
                filter=Q(
                    hotels__is_active=True,
                    hotels__publication_status=Hotel.PublicationStatus.PUBLISHED,
                ),
            ),
            cover_photo=Subquery(
                published_hotels.exclude(photo='')
                .order_by('name', 'pk')
                .values('photo')[:1]
            ),
        ).order_by('name')


# სასტუმროების სია ქალაქის, ძებნის, კეთილმოწყობის და რეიტინგის ფილტრებით
class HotelListView(ListAPIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    serializer_class = HotelSerializer
    pagination_class = OptionalPageNumberPagination

    def get_queryset(self):
        filters = HotelListFilters(data=self.request.query_params)
        filters.is_valid(raise_exception=True)
        values = filters.validated_data

        hotels = _public_hotels_queryset()
        city_id = values.get('city')
        search = (values.get('search') or '').strip()

        if city_id is not None:
            hotels = hotels.filter(city_id=city_id)

        if search:
            hotels = hotels.filter(
                Q(name__icontains=search)
                | Q(name_en__icontains=search)
                | Q(address__icontains=search)
                | Q(address_en__icontains=search)
                | Q(city__name__icontains=search)
            )

        for slug in _parse_amenity_slugs(values.get('amenities')):
            hotels = hotels.filter(amenities__slug=slug)

        sort = values.get('sort')
        if sort == 'rating_desc':
            return hotels.order_by(
                F('average_rating').desc(nulls_last=True),
                '-reviews_count',
                'name',
            )

        return hotels.order_by('name')


# სასტუმროს დეტალები გალერეით
class HotelDetailView(RetrieveAPIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    queryset = _public_hotels_queryset().prefetch_related('gallery')
    serializer_class = HotelDetailSerializer


# ნომრების საჯარო სია
class RoomListView(ListAPIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    serializer_class = RoomSerializer
    pagination_class = OptionalPageNumberPagination

    def get_queryset(self):
        filters = RoomListFilters(data=self.request.query_params.dict())
        filters.is_valid(raise_exception=True)
        values = filters.validated_data

        rooms = Room.objects.filter(
            is_active=True,
            hotel__is_active=True,
            hotel__publication_status=Hotel.PublicationStatus.PUBLISHED,
        ).select_related('hotel__city').prefetch_related('hotel__amenities')

        if 'city' in values:
            rooms = rooms.filter(hotel__city_id=values['city'])

        if 'hotel' in values:
            rooms = rooms.filter(hotel_id=values['hotel'])

        search = (values.get('search') or '').strip()
        if search:
            rooms = rooms.filter(
                Q(name__icontains=search)
                | Q(name_en__icontains=search)
                | Q(hotel__name__icontains=search)
                | Q(hotel__name_en__icontains=search)
                | Q(hotel__city__name__icontains=search)
            )

        for slug in _parse_amenity_slugs(values.get('amenities')):
            rooms = rooms.filter(hotel__amenities__slug=slug)

        if 'room_type' in values:
            rooms = rooms.filter(room_type=values['room_type'])

        if 'guests' in values:
            rooms = rooms.filter(capacity__gte=values['guests'])

        if 'min_price' in values:
            rooms = rooms.filter(price_per_night__gte=values['min_price'])

        if 'max_price' in values:
            rooms = rooms.filter(price_per_night__lte=values['max_price'])

        if 'is_featured' in values:
            rooms = rooms.filter(is_featured=values['is_featured'])

        # არჩეულ პერიოდში დაკავებული ნომრების გამორიცხვა
        if 'check_in' in values:
            overlapping = overlapping_bookings(
                values['check_in'],
                values['check_out'],
            ).filter(room_id=OuterRef('pk'))

            rooms = rooms.filter(~Exists(overlapping))

        sort = values.get('sort')
        if sort == 'price_asc':
            return rooms.order_by('price_per_night', 'pk')
        if sort == 'price_desc':
            return rooms.order_by('-price_per_night', 'pk')

        return rooms


# ნომრის დეტალები გალერეით
class RoomDetailView(RetrieveAPIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    queryset = Room.objects.filter(
        is_active=True,
        hotel__is_active=True,
        hotel__publication_status=Hotel.PublicationStatus.PUBLISHED,
    ).select_related('hotel__city').prefetch_related('gallery', 'hotel__amenities')
    serializer_class = RoomDetailSerializer


# მომხმარებლის რჩეული სასტუმროების სია
class FavoriteHotelListView(ListAPIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsSiteUser]
    serializer_class = HotelSerializer

    def get_queryset(self):
        return (
            _public_hotels_queryset()
            .filter(favorited_by__user=self.request.user)
            .order_by('-favorited_by__created_at')
        )


# რჩეულებში დამატება და ამოღება
class FavoriteHotelToggleView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsSiteUser]

    @extend_schema(request=None, responses=OpenApiTypes.OBJECT)
    def post(self, request, hotel_id):
        hotel = get_object_or_404(
            Hotel,
            pk=hotel_id,
            is_active=True,
            publication_status=Hotel.PublicationStatus.PUBLISHED,
        )
        _, created = FavoriteHotel.objects.get_or_create(
            user=request.user,
            hotel=hotel,
        )
        return Response(
            {'hotel': hotel.pk, 'is_favorite': True},
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )

    @extend_schema(responses={204: None})
    def delete(self, request, hotel_id):
        FavoriteHotel.objects.filter(
            user=request.user,
            hotel_id=hotel_id,
        ).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

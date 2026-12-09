from decimal import Decimal

from django.core.files.storage import default_storage
from rest_framework import serializers

from bookings.services import validate_booking_dates

from .models import Amenity, City, Hotel, HotelPhoto, Room, RoomPhoto


# კეთილმოწყობის მონაცემები
class AmenitySerializer(serializers.ModelSerializer):
    class Meta:
        model = Amenity
        fields = ('id', 'slug', 'name')


# ქალაქის მონაცემები
class CitySerializer(serializers.ModelSerializer):
    class Meta:
        model = City
        fields = ('id', 'name')


# ქალაქების საჯარო სია სასტუმროების რაოდენობითა და ქავერით
class CityListSerializer(CitySerializer):
    hotels_count = serializers.IntegerField(read_only=True)
    cover_photo = serializers.SerializerMethodField()

    class Meta(CitySerializer.Meta):
        fields = ('id', 'name', 'hotels_count', 'cover_photo')

    def get_cover_photo(self, obj) -> str | None:
        photo_name = getattr(obj, 'cover_photo', None)
        if not photo_name:
            return None
        url = default_storage.url(photo_name)
        request = self.context.get('request')
        return request.build_absolute_uri(url) if request is not None else url


# სასტუმროს მონაცემები ქალაქის, კეთილმოწყობისა და რეიტინგის ინფორმაციით
class HotelSerializer(serializers.ModelSerializer):
    city = CitySerializer(read_only=True)
    amenities = AmenitySerializer(many=True, read_only=True)
    average_rating = serializers.SerializerMethodField()
    reviews_count = serializers.SerializerMethodField()

    class Meta:
        model = Hotel
        fields = (
            'id',
            'name',
            'name_en',
            'description',
            'description_en',
            'address',
            'address_en',
            'latitude',
            'longitude',
            'photo',
            'city',
            'amenities',
            'average_rating',
            'reviews_count',
        )

    def get_average_rating(self, obj) -> float | None:
        rating = getattr(obj, 'average_rating', None)
        return round(float(rating), 1) if rating is not None else None

    def get_reviews_count(self, obj) -> int:
        return int(getattr(obj, 'reviews_count', 0) or 0)


# სასტუმროების ფილტრის შემოწმება
class HotelListFilters(serializers.Serializer):
    city = serializers.IntegerField(required=False, min_value=1)
    search = serializers.CharField(required=False, max_length=100, allow_blank=True)
    amenities = serializers.CharField(required=False, max_length=300, allow_blank=True)
    sort = serializers.ChoiceField(
        choices=('rating_desc', 'name_asc'),
        required=False,
    )


# ნომრის მონაცემები სასტუმროსა და ქალაქის ინფორმაციით
class RoomSerializer(serializers.ModelSerializer):
    hotel_name = serializers.CharField(source='hotel.name', read_only=True)
    hotel_name_en = serializers.CharField(source='hotel.name_en', read_only=True)
    city = CitySerializer(source='hotel.city', read_only=True)
    amenities = AmenitySerializer(source='hotel.amenities', many=True, read_only=True)
    room_type_display = serializers.CharField(
        source='get_room_type_display',
        read_only=True,
    )

    class Meta:
        model = Room
        fields = (
            'id',
            'hotel',
            'hotel_name',
            'hotel_name_en',
            'city',
            'amenities',
            'room_number',
            'name',
            'name_en',
            'room_type',
            'room_type_display',
            'description',
            'description_en',
            'price_per_night',
            'capacity',
            'photo',
            'is_featured',
        )


# სასტუმროს დამატებითი ფოტო
class HotelPhotoSerializer(serializers.ModelSerializer):
    class Meta:
        model = HotelPhoto
        fields = ('id', 'image', 'caption')


# ნომრის დამატებითი ფოტო
class RoomPhotoSerializer(serializers.ModelSerializer):
    class Meta:
        model = RoomPhoto
        fields = ('id', 'image', 'caption')


# სასტუმროს დეტალები გალერეით
class HotelDetailSerializer(HotelSerializer):
    gallery = HotelPhotoSerializer(many=True, read_only=True)

    class Meta(HotelSerializer.Meta):
        fields = HotelSerializer.Meta.fields + ('gallery',)


# ნომრის დეტალები გალერეით
class RoomDetailSerializer(RoomSerializer):
    gallery = RoomPhotoSerializer(many=True, read_only=True)

    class Meta(RoomSerializer.Meta):
        fields = RoomSerializer.Meta.fields + ('gallery',)


# ნომრების ძებნის პარამეტრების შემოწმება
class RoomListFilters(serializers.Serializer):
    sort = serializers.ChoiceField(
        choices=('price_asc', 'price_desc'),
        required=False,
    )
    city = serializers.IntegerField(required=False, min_value=1)
    hotel = serializers.IntegerField(required=False, min_value=1)
    search = serializers.CharField(required=False, max_length=100, allow_blank=True)
    amenities = serializers.CharField(required=False, max_length=300, allow_blank=True)
    guests = serializers.IntegerField(required=False, min_value=1)
    room_type = serializers.ChoiceField(
        choices=Room.RoomType.choices,
        required=False,
    )
    min_price = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        min_value=Decimal('0.00'),
        required=False,
    )
    max_price = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        min_value=Decimal('0.00'),
        required=False,
    )
    is_featured = serializers.BooleanField(required=False)
    check_in = serializers.DateField(required=False)
    check_out = serializers.DateField(required=False)

    def validate(self, attrs):
        min_price = attrs.get('min_price')
        max_price = attrs.get('max_price')

        # ფასის საზღვრების შემოწმება
        if min_price is not None and max_price is not None:
            if min_price > max_price:
                raise serializers.ValidationError({
                    'max_price': 'მაქსიმალური ფასი მინიმალურზე ნაკლებია.'
                })

        # შესვლისა და გასვლის თარიღების შემოწმება
        if 'check_in' in attrs or 'check_out' in attrs:
            validate_booking_dates(
                attrs.get('check_in'),
                attrs.get('check_out'),
            )

        return attrs
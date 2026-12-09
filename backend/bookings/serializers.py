from rest_framework import serializers

from hotels.serializers import CitySerializer

from .models import Booking, Review


# ჯავშნის მონაცემები სასტუმროსა და ნომრის ინფორმაციით
class BookingSerializer(serializers.ModelSerializer):
    hotel = serializers.IntegerField(source='room.hotel_id', read_only=True)
    hotel_name = serializers.CharField(source='room.hotel.name', read_only=True)
    hotel_name_en = serializers.CharField(source='room.hotel.name_en', read_only=True)
    hotel_photo = serializers.ImageField(source='room.hotel.photo', read_only=True)
    city = CitySerializer(source='room.hotel.city', read_only=True)
    room_name = serializers.CharField(source='room.name', read_only=True)
    room_name_en = serializers.CharField(source='room.name_en', read_only=True)
    room_photo = serializers.ImageField(source='room.photo', read_only=True)
    status_display = serializers.CharField(
        source='get_status_display',
        read_only=True,
    )
    has_review = serializers.SerializerMethodField()
    review_rating = serializers.SerializerMethodField()

    class Meta:
        model = Booking
        fields = (
            'id',
            'hotel',
            'room',
            'room_name',
            'room_name_en',
            'room_photo',
            'hotel_name',
            'hotel_name_en',
            'hotel_photo',
            'city',
            'contact_name',
            'contact_phone',
            'check_in',
            'check_out',
            'price_per_night',
            'total_price',
            'status',
            'status_display',
            'has_review',
            'review_rating',
        )
        read_only_fields = fields

    def get_has_review(self, obj) -> bool:
        return hasattr(obj, 'review') and obj.review is not None

    def get_review_rating(self, obj) -> int | None:
        if hasattr(obj, 'review') and obj.review is not None:
            return obj.review.rating
        return None


# ჯავშნების ქალაქით ფილტრის შემოწმება
class BookingListFilters(serializers.Serializer):
    city = serializers.IntegerField(required=False, min_value=1)


# შემოსული მოთხოვნების ფილტრები
class IncomingBookingListFilters(serializers.Serializer):
    status = serializers.ChoiceField(
        choices=Booking.Status.choices,
        required=False,
    )
    hotel = serializers.IntegerField(required=False, min_value=1)


# ახალი ჯავშნისთვის მიღებული მონაცემების შემოწმება
class BookingCreateSerializer(serializers.Serializer):
    room = serializers.IntegerField(source='room_id', min_value=1)
    contact_name = serializers.CharField(max_length=200)
    contact_phone = serializers.CharField(max_length=20)
    check_in = serializers.DateField()
    check_out = serializers.DateField()


# სასტუმროს შეფასების მონაცემები
class ReviewSerializer(serializers.ModelSerializer):
    author_name = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = ('id', 'booking', 'hotel', 'author_name', 'rating', 'comment', 'created_at')
        read_only_fields = fields

    def get_author_name(self, obj) -> str:
        full_name = f'{obj.user.first_name} {obj.user.last_name}'.strip()
        return full_name or obj.user.username


# ახალი შეფასების შემოწმება
class ReviewCreateSerializer(serializers.Serializer):
    rating = serializers.IntegerField(min_value=1, max_value=5)
    comment = serializers.CharField(max_length=1500, required=False, allow_blank=True, default='')
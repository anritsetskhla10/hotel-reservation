from decimal import Decimal

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

from .validators import validate_uploaded_image

class City(models.Model):
    name = models.CharField(max_length=100, unique=True)

    class Meta:
        ordering = ['name']
        verbose_name = 'ქალაქი'
        verbose_name_plural = 'ქალაქები'

    def __str__(self):
        return self.name


class Amenity(models.Model):
    slug = models.SlugField(max_length=50, unique=True)
    name = models.CharField(max_length=100, unique=True)

    class Meta:
        ordering = ['name']
        verbose_name = 'კეთილმოწყობა'
        verbose_name_plural = 'კეთილმოწყობები'

    def __str__(self):
        return self.name


class Hotel(models.Model):
    # გამოქვეყნების სტატუსები
    class PublicationStatus(models.TextChoices):
        PENDING = 'pending', 'განხილვის მოლოდინში'
        PUBLISHED = 'published', 'გამოქვეყნებული'

    # სასტუმროს მფლობელი
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='owned_hotels',
        null=True,
        blank=True,
        limit_choices_to={'is_staff': False},
        verbose_name='მფლობელი',
    )
    city = models.ForeignKey(
        City,
        on_delete=models.PROTECT,
        related_name='hotels',
    )
    name = models.CharField(max_length=200)
    name_en = models.CharField(max_length=200, blank=True, default='')
    description = models.TextField()
    description_en = models.TextField(blank=True, default='')
    address = models.CharField(max_length=255)
    address_en = models.CharField(max_length=255, blank=True, default='')
    latitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
        validators=[
            MinValueValidator(Decimal('-90.0')),
            MaxValueValidator(Decimal('90.0')),
        ],
    )
    longitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
        validators=[
            MinValueValidator(Decimal('-180.0')),
            MaxValueValidator(Decimal('180.0')),
        ],
    )
    photo = models.ImageField(
        upload_to='hotels/',
        validators=[validate_uploaded_image],
    )
    amenities = models.ManyToManyField(
        Amenity,
        blank=True,
        related_name='hotels',
        verbose_name='კეთილმოწყობა',
    )
    is_active = models.BooleanField(default=True)

    # ახალი სასტუმრო განხილვას ელოდება
    publication_status = models.CharField(
        max_length=9,
        choices=PublicationStatus.choices,
        default=PublicationStatus.PENDING,
        verbose_name='გამოქვეყნების სტატუსი',
    )

    class Meta:
        ordering = ['name']
        verbose_name = 'სასტუმრო'
        verbose_name_plural = 'სასტუმროები'
        indexes = [
            models.Index(
                fields=['publication_status', 'is_active', 'city'],
                name='hotel_public_city_idx',
            ),
        ]
        constraints = [
            models.CheckConstraint(
                condition=(
                    (models.Q(latitude__isnull=True) & models.Q(longitude__isnull=True))
                    | (
                        models.Q(latitude__isnull=False)
                        & models.Q(longitude__isnull=False)
                        & models.Q(latitude__gte=Decimal('-90.0'))
                        & models.Q(latitude__lte=Decimal('90.0'))
                        & models.Q(longitude__gte=Decimal('-180.0'))
                        & models.Q(longitude__lte=Decimal('180.0'))
                    )
                ),
                name='hotel_valid_coordinates_pair',
            ),
        ]

    def __str__(self):
        return self.name


class Room(models.Model):
    # ნომრის ტიპები
    class RoomType(models.TextChoices):
        SINGLE = 'single', 'ერთადგილიანი'
        DOUBLE = 'double', 'ორადგილიანი ორმაგი საწოლით'
        TWIN = 'twin', 'ორადგილიანი ცალკე საწოლებით'
        TRIPLE = 'triple', 'სამადგილიანი'
        FAMILY = 'family', 'საოჯახო'
        DELUXE = 'deluxe', 'დელუქსი'
        OTHER = 'other', 'სხვა'

    # ტიპის მიხედვით ფიქსირებული ტევადობა
    FIXED_CAPACITIES = {
        RoomType.SINGLE: 1,
        RoomType.DOUBLE: 2,
        RoomType.TWIN: 2,
        RoomType.TRIPLE: 3,
    }

    # საწყისი, შესაცვლელი ტევადობა
    DEFAULT_CAPACITIES = {
        RoomType.FAMILY: 4,
        RoomType.DELUXE: 2,
    }

    hotel = models.ForeignKey(
        Hotel,
        on_delete=models.PROTECT,
        related_name='rooms',
    )
    room_number = models.CharField(max_length=20)
    name = models.CharField(max_length=200)
    name_en = models.CharField(max_length=200, blank=True, default='')
    room_type = models.CharField(
        max_length=10,
        choices=RoomType.choices,
    )
    description = models.TextField()
    description_en = models.TextField(blank=True, default='')
    price_per_night = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0.01'))],
    )
    capacity = models.PositiveIntegerField(
        validators=[MinValueValidator(1)],
    )
    photo = models.ImageField(
        upload_to='rooms/',
        validators=[validate_uploaded_image],
    )
    is_featured = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['hotel_id', 'room_number']
        verbose_name = 'ნომერი'
        verbose_name_plural = 'ნომრები'
        indexes = [
            models.Index(
                fields=['hotel', 'is_active', 'price_per_night'],
                name='room_hotel_active_price_idx',
            ),
        ]

        constraints = [
            # ოთახის ნომერი სასტუმროს ფარგლებში უნიკალურია
            models.UniqueConstraint(
                fields=['hotel', 'room_number'],
                name='unique_room_number_per_hotel',
            ),
            models.CheckConstraint(
                condition=models.Q(price_per_night__gt=0),
                name='room_price_positive',
            ),
            models.CheckConstraint(
                condition=models.Q(capacity__gte=1),
                name='room_capacity_at_least_one',
            ),
            # ფიქსირებული ტიპის ნომრების ტევადობის კონსტრეინტი
            models.CheckConstraint(
                condition=(
                    (models.Q(room_type='single') & models.Q(capacity=1))
                    | (models.Q(room_type__in=('double', 'twin')) & models.Q(capacity=2))
                    | (models.Q(room_type='triple') & models.Q(capacity=3))
                    | models.Q(room_type__in=('family', 'deluxe', 'other'))
                ),
                name='room_fixed_type_capacity',
            ),
        ]

    # ტევადობის შესაბამისობა ნომრის ტიპთან
    def clean(self):
        super().clean()
        fixed_capacity = self.FIXED_CAPACITIES.get(self.room_type)
        if fixed_capacity is not None and self.capacity != fixed_capacity:
            raise ValidationError({
                'capacity': f'ამ ტიპის ნომრის ტევადობა უნდა იყოს {fixed_capacity}.',
            })

    def __str__(self):
        return f'{self.name} — №{self.room_number}'


# სასტუმროს დამატებითი ფოტოები
class HotelPhoto(models.Model):
    hotel = models.ForeignKey(Hotel, on_delete=models.CASCADE, related_name='gallery')
    image = models.ImageField(
        'ფოტო',
        upload_to='hotels/gallery/',
        validators=[validate_uploaded_image],
    )
    caption = models.CharField('აღწერა', max_length=200, blank=True)
    position = models.PositiveIntegerField('რიგითობა', default=0)

    class Meta:
        ordering = ['position', 'pk']
        verbose_name = 'სასტუმროს დამატებითი ფოტო'
        verbose_name_plural = 'სასტუმროს გალერეა'

    def __str__(self):
        return self.caption or self.image.name


# ნომრის დამატებითი ფოტოები
class RoomPhoto(models.Model):
    room = models.ForeignKey(Room, on_delete=models.CASCADE, related_name='gallery')
    image = models.ImageField(
        'ფოტო',
        upload_to='rooms/gallery/',
        validators=[validate_uploaded_image],
    )
    caption = models.CharField('აღწერა', max_length=200, blank=True)
    position = models.PositiveIntegerField('რიგითობა', default=0)

    class Meta:
        ordering = ['position', 'pk']
        verbose_name = 'ნომრის დამატებითი ფოტო'
        verbose_name_plural = 'ნომრის გალერეა'

    def __str__(self):
        return self.caption or self.image.name


# მომხმარებლის რჩეული სასტუმროები
class FavoriteHotel(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='favorite_hotels',
    )
    hotel = models.ForeignKey(
        Hotel,
        on_delete=models.CASCADE,
        related_name='favorited_by',
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'რჩეული სასტუმრო'
        verbose_name_plural = 'რჩეული სასტუმროები'
        constraints = [
            models.UniqueConstraint(
                fields=['user', 'hotel'],
                name='unique_favorite_hotel_per_user',
            ),
        ]

    def __str__(self):
        return f'{self.user_id} → {self.hotel_id}'

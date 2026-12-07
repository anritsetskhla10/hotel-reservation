from django.conf import settings
from django.contrib.postgres.constraints import ExclusionConstraint
from django.contrib.postgres.fields import DateRangeField, RangeOperators
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class Booking(models.Model):
    # ჯავშნის სტატუსები
    class Status(models.TextChoices):
        PENDING = 'pending', 'მოლოდინში'
        CONFIRMED = 'confirmed', 'დადასტურებული'
        REJECTED = 'rejected', 'უარყოფილი'
        CANCELLED = 'cancelled', 'გაუქმებული'

    # ჯავშნის ავტორი და არჩეული ნომერი
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='bookings',
    )
    room = models.ForeignKey(
        'hotels.Room',
        on_delete=models.PROTECT,
        related_name='bookings',
    )

    # ჯავშნის საკონტაქტო მონაცემები
    contact_name = models.CharField(max_length=200)
    contact_phone = models.CharField(max_length=20)
    check_in = models.DateField()
    check_out = models.DateField()

    # დაჯავშნისას დაფიქსირებული ფასები
    price_per_night = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        editable=False,
    )
    total_price = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        editable=False,
    )

    status = models.CharField(
        max_length=10,
        choices=Status.choices,
        default=Status.CONFIRMED,
        editable=False,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    cancelled_at = models.DateTimeField(
        null=True,
        blank=True,
        editable=False,
    )

    class Meta:
        # ახალი ჯავშნები პირველ რიგში
        ordering = ['-created_at']
        verbose_name = 'ჯავშანი'
        verbose_name_plural = 'ჯავშნები'
        indexes = [
            models.Index(
                fields=['room', 'status', 'check_in', 'check_out'],
                name='booking_room_status_dates_idx',
            ),
            models.Index(
                fields=['user', '-created_at'],
                name='booking_user_created_idx',
            ),
        ]

        constraints = [
            # გასვლა შესვლის შემდეგ უნდა იყოს
            models.CheckConstraint(
                condition=models.Q(check_out__gt=models.F('check_in')),
                name='booking_checkout_after_checkin',
            ),

            # ფასები დადებითი უნდა იყოს
            models.CheckConstraint(
                condition=models.Q(price_per_night__gt=0),
                name='booking_nightly_price_positive',
            ),
            models.CheckConstraint(
                condition=models.Q(total_price__gt=0),
                name='booking_total_price_positive',
            ),

            # სტატუსისა და გაუქმების დროის შესაბამისობა
            models.CheckConstraint(
                condition=(
                    models.Q(
                        status__in=('pending', 'confirmed', 'rejected'),
                        cancelled_at__isnull=True,
                    )
                    | models.Q(
                        status='cancelled',
                        cancelled_at__isnull=False,
                    )
                ),
                name='booking_status_matches_cancellation',
            ),

            # ერთ ნომერზე გადაფარული დადასტურებული ჯავშნების გამორიცხვა
            ExclusionConstraint(
                name='exclude_overlapping_confirmed_bookings',
                expressions=[
                    ('room', RangeOperators.EQUAL),
                    (
                        models.Func(
                            models.F('check_in'),
                            models.F('check_out'),
                            models.Value('[)'),
                            function='daterange',
                            output_field=DateRangeField(),
                        ),
                        RangeOperators.OVERLAPS,
                    ),
                ],
                condition=models.Q(status='confirmed'),
            ),
        ]

    def __str__(self):
        return f'ჯავშანი #{self.pk} — ნომერი {self.room_id}'


# დასრულებული ჯავშნის ვერიფიცირებული შეფასება
class Review(models.Model):
    booking = models.OneToOneField(
        Booking,
        on_delete=models.CASCADE,
        related_name='review',
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='reviews',
    )
    hotel = models.ForeignKey(
        'hotels.Hotel',
        on_delete=models.CASCADE,
        related_name='reviews',
    )
    rating = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)],
    )
    comment = models.TextField(max_length=1500, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'შეფასება'
        verbose_name_plural = 'შეფასებები'
        indexes = [
            models.Index(
                fields=['hotel', '-created_at'],
                name='review_hotel_created_idx',
            ),
        ]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(rating__gte=1, rating__lte=5),
                name='review_rating_between_1_and_5',
            ),
        ]

    def __str__(self):
        return f'შეფასება #{self.pk} ({self.rating}/5) — სასტუმრო {self.hotel_id}'

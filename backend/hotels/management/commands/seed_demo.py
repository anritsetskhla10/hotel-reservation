import io
from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone
from PIL import Image, ImageDraw

from bookings.models import Booking
from hotels.models import City, Hotel, HotelPhoto, Room, RoomPhoto

User = get_user_model()


def _make_demo_image(filename, primary_rgb, accent_rgb, size=(800, 500)):
    image = Image.new('RGB', size, primary_rgb)
    draw = ImageDraw.Draw(image)
    w, h = size
    draw.rectangle([0, int(h * 0.62), w, h], fill=accent_rgb)
    draw.rounded_rectangle(
        [int(w * 0.1), int(h * 0.16), int(w * 0.9), int(h * 0.56)],
        radius=24,
        outline=(246, 246, 241),
        width=6,
    )
    buffer = io.BytesIO()
    image.save(buffer, format='PNG')
    return ContentFile(buffer.getvalue(), name=filename)


class Command(BaseCommand):
    help = 'ქმნის საწყის დემო მონაცემებს (ქალაქები, მომხმარებლები, სასტუმროები, ნომრები და ჯავშნები).'

    @transaction.atomic
    def handle(self, *args, **options):
        cities = {
            name: City.objects.get_or_create(name=name)[0]
            for name in ('თბილისი', 'ბათუმი', 'ქუთაისი', 'ყაზბეგი')
        }

        owner, owner_created = User.objects.get_or_create(
            username='demo_owner',
            defaults={
                'email': 'owner@darchi.ge',
                'phone': '+995555100200',
                'first_name': 'დავით',
                'last_name': 'მაისურაძე',
            },
        )
        if owner_created:
            owner.set_password('DemoOwner!2026')
            owner.save(update_fields=['password'])

        guest, guest_created = User.objects.get_or_create(
            username='demo_guest',
            defaults={
                'email': 'guest@darchi.ge',
                'phone': '+995599300400',
                'first_name': 'ნინო',
                'last_name': 'კაპანაძე',
            },
        )
        if guest_created:
            guest.set_password('DemoGuest!2026')
            guest.save(update_fields=['password'])

        hotel_specs = [
            {
                'name': 'აივნის ეზო',
                'city': cities['თბილისი'],
                'address': 'ლადო ასათიანის 18, ძველი თბილისი',
                'description': 'ბუტიკური სასტუმრო ძველ თბილისში მშვიდი შიდა ეზოთი, ხის აივნებით და ნათელი ნომრებით.',
                'status': Hotel.PublicationStatus.PUBLISHED,
                'colors': ((33, 91, 69), (24, 70, 49)),
                'gallery': [('სასტუმროს შიდა ეზო', (56, 118, 92), (33, 91, 69))],
                'rooms': [
                    {
                        'room_number': '101',
                        'name': 'ერთადგილიანი სტანდარტი',
                        'room_type': Room.RoomType.SINGLE,
                        'capacity': 1,
                        'price_per_night': Decimal('115.00'),
                        'is_featured': False,
                        'description': 'მყუდრო ერთადგილიანი ნომერი ეზოს ხედითა და სამუშაო კუთხით.',
                    },
                    {
                        'room_number': '201',
                        'name': 'ორადგილიანი ნომერი აივნით',
                        'room_type': Room.RoomType.DOUBLE,
                        'capacity': 2,
                        'price_per_night': Decimal('180.00'),
                        'is_featured': True,
                        'description': 'ნათელი ორადგილიანი ნომერი ორმაგი საწოლითა და კერძო ხის აივნით.',
                    },
                    {
                        'room_number': '202',
                        'name': 'საოჯახო ნომერი',
                        'room_type': Room.RoomType.FAMILY,
                        'capacity': 4,
                        'price_per_night': Decimal('260.00'),
                        'is_featured': False,
                        'description': 'ფართო საოჯახო ნომერი ოთხი სტუმრისთვის ორი საძინებელი ზონით.',
                    },
                ],
            },
            {
                'name': 'ზღვის ბულვარი',
                'city': cities['ბათუმი'],
                'address': 'ნინოშვილის 24, ბათუმი',
                'description': 'თანამედროვე სასტუმრო ბულვართან ახლოს ზღვის პანორამული ხედებით.',
                'status': Hotel.PublicationStatus.PUBLISHED,
                'colors': ((30, 82, 108), (20, 58, 78)),
                'gallery': [('ტერასა ზღვის ხედით', (48, 110, 140), (30, 82, 108))],
                'rooms': [
                    {
                        'room_number': '301',
                        'name': 'თვინ ნომერი ბულვარის ხედით',
                        'room_type': Room.RoomType.TWIN,
                        'capacity': 2,
                        'price_per_night': Decimal('170.00'),
                        'is_featured': True,
                        'description': 'ორი ცალკე საწოლი, აივანი და მშვიდი გარემო სანაპიროსთან.',
                    },
                    {
                        'room_number': '401',
                        'name': 'დელუქს ლუქსი',
                        'room_type': Room.RoomType.DELUXE,
                        'capacity': 3,
                        'price_per_night': Decimal('310.00'),
                        'is_featured': True,
                        'description': 'ფართო დელუქს ნომერი პანორამული ფანჯრებითა და მოსასვენებელი სივრცით.',
                    },
                ],
            },
            {
                'name': 'რიონის სახლი',
                'city': cities['ქუთაისი'],
                'address': 'წმინდა ნინოს 9, ქუთაისი',
                'description': 'ოჯახური ტიპის სასტუმრო ქუთაისის ისტორიულ ცენტრში, მშვიდი ბაღით.',
                'status': Hotel.PublicationStatus.PUBLISHED,
                'colors': ((95, 76, 56), (68, 54, 40)),
                'gallery': [],
                'rooms': [
                    {
                        'room_number': '102',
                        'name': 'სამადგილიანი ეზოს ნომერი',
                        'room_type': Room.RoomType.TRIPLE,
                        'capacity': 3,
                        'price_per_night': Decimal('145.00'),
                        'is_featured': False,
                        'description': 'ნათელი სამადგილიანი ნომერი პირდაპირი გასასვლელით ბაღში.',
                    },
                ],
            },
            {
                'name': 'მყინვარის ხედი',
                'city': cities['ყაზბეგი'],
                'address': 'ალექსანდრე ყაზბეგის 14, სტეფანწმინდა',
                'description': 'მთის ხის სასტუმრო განხილვის მოლოდინის დემონსტრაციისთვის.',
                'status': Hotel.PublicationStatus.PENDING,
                'colors': ((72, 88, 98), (48, 61, 69)),
                'gallery': [],
                'rooms': [
                    {
                        'room_number': '101',
                        'name': 'მთის ხედის ორადგილიანი',
                        'room_type': Room.RoomType.DOUBLE,
                        'capacity': 2,
                        'price_per_night': Decimal('220.00'),
                        'is_featured': False,
                        'description': 'თბილი ხის ინტერიერი და აივანი მთების ხედით.',
                    },
                ],
            },
        ]

        first_published_room = None
        second_published_room = None

        for idx, spec in enumerate(hotel_specs, start=1):
            hotel = Hotel.objects.filter(owner=owner, name=spec['name']).first()
            if hotel is None:
                hotel = Hotel.objects.create(
                    owner=owner,
                    city=spec['city'],
                    name=spec['name'],
                    address=spec['address'],
                    description=spec['description'],
                    photo=_make_demo_image(f'demo-hotel-{idx}.png', *spec['colors']),
                    is_active=True,
                    publication_status=spec['status'],
                )

            for g_idx, (caption, c1, c2) in enumerate(spec['gallery'], start=1):
                if not hotel.gallery.filter(caption=caption).exists():
                    HotelPhoto.objects.create(
                        hotel=hotel,
                        image=_make_demo_image(f'demo-hotel-{idx}-g{g_idx}.png', c1, c2),
                        caption=caption,
                        position=g_idx,
                    )

            for r_spec in spec['rooms']:
                room = Room.objects.filter(
                    hotel=hotel,
                    room_number=r_spec['room_number'],
                ).first()
                if room is None:
                    room = Room.objects.create(
                        hotel=hotel,
                        photo=_make_demo_image(
                            f'demo-room-{idx}-{r_spec["room_number"]}.png',
                            spec['colors'][1],
                            spec['colors'][0],
                        ),
                        is_active=True,
                        **r_spec,
                    )
                    RoomPhoto.objects.create(
                        room=room,
                        image=_make_demo_image(
                            f'demo-room-{idx}-{r_spec["room_number"]}-g1.png',
                            spec['colors'][0],
                            (219, 228, 218),
                        ),
                        caption=f'{room.name} — დამატებითი ხედი',
                        position=1,
                    )

                if spec['status'] == Hotel.PublicationStatus.PUBLISHED:
                    if first_published_room is None:
                        first_published_room = room
                    elif second_published_room is None:
                        second_published_room = room

        today = timezone.localdate()
        if first_published_room and not Booking.objects.filter(
            user=guest,
            room=first_published_room,
            status=Booking.Status.CONFIRMED,
        ).exists():
            Booking.objects.create(
                user=guest,
                room=first_published_room,
                contact_name='ნინო კაპანაძე',
                contact_phone=guest.phone,
                check_in=today + timedelta(days=6),
                check_out=today + timedelta(days=9),
                price_per_night=first_published_room.price_per_night,
                total_price=first_published_room.price_per_night * 3,
                status=Booking.Status.CONFIRMED,
            )

        if second_published_room and not Booking.objects.filter(
            user=guest,
            room=second_published_room,
            status=Booking.Status.PENDING,
        ).exists():
            Booking.objects.create(
                user=guest,
                room=second_published_room,
                contact_name='ნინო კაპანაძე',
                contact_phone=guest.phone,
                check_in=today + timedelta(days=12),
                check_out=today + timedelta(days=15),
                price_per_night=second_published_room.price_per_night,
                total_price=second_published_room.price_per_night * 3,
                status=Booking.Status.PENDING,
            )

        self.stdout.write(
            self.style.SUCCESS(
                'დემო მონაცემები მზადაა (მფლობელი: demo_owner / DemoOwner!2026, '
                'სტუმარი: demo_guest / DemoGuest!2026).'
            )
        )

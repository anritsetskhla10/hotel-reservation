from datetime import timedelta
from decimal import Decimal
from pathlib import Path

from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.utils import timezone

from bookings.models import Booking, Review
from hotels.models import Amenity, City, FavoriteHotel, Hotel, HotelPhoto, Room, RoomPhoto
from hotels.validators import schedule_file_delete

User = get_user_model()
ASSETS_DIR = Path(__file__).resolve().parents[2] / 'demo_assets'


def _load_asset(asset_filename, upload_prefix):
    asset_path = ASSETS_DIR / asset_filename
    return ContentFile(asset_path.read_bytes(), name=f'asset-{upload_prefix}-{asset_filename}')


def _is_old_placeholder(field_file):
    if not field_file or not field_file.name:
        return True
    basename = Path(field_file.name).name
    return basename.startswith(('demo-hotel-', 'demo-room-')) and basename.endswith('.png')


class Command(BaseCommand):
    help = 'ქმნის საწყის დემო მონაცემებს (10 ქართული ქალაქი, 16 სასტუმრო, ნომრები, ფოტოები და ჯავშნები).'

    def add_arguments(self, parser):
        parser.add_argument(
            '--refresh-photos',
            action='store_true',
            help='ანახლებს არსებული დემო სასტუმროებისა და ნომრების ფოტოებს.',
        )

    def handle(self, *args, **options):
        refresh_photos = options['refresh_photos']

        city_names = (
            'თბილისი',
            'ბათუმი',
            'ქუთაისი',
            'ყაზბეგი',
            'სიღნაღი',
            'თელავი',
            'ბორჯომი',
            'ბაკურიანი',
            'მესტია',
            'გუდაური',
        )
        cities = {name: City.objects.get_or_create(name=name)[0] for name in city_names}

        amenity_specs = (
            ('wifi', 'Wi-Fi'),
            ('parking', 'უფასო პარკინგი'),
            ('breakfast', 'საუზმე'),
            ('ac', 'კონდიციონერი'),
            ('balcony', 'აივანი'),
            ('pool', 'აუზი'),
            ('pets', 'შინაური ცხოველები'),
            ('scenic-view', 'პანორამული ხედი'),
        )
        amenities = {
            slug: Amenity.objects.get_or_create(slug=slug, defaults={'name': name})[0]
            for slug, name in amenity_specs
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

        owner2, owner2_created = User.objects.get_or_create(
            username='demo_owner2',
            defaults={
                'email': 'owner2@darchi.ge',
                'phone': '+995555700800',
                'first_name': 'მარიამ',
                'last_name': 'გელაშვილი',
            },
        )
        if owner2_created:
            owner2.set_password('DemoOwner!2026')
            owner2.save(update_fields=['password'])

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
                'owner': owner,
                'name': 'აივნის ეზო',
                'city': cities['თბილისი'],
                'address': 'ლადო ასათიანის 18, ძველი თბილისი',
                'description': 'ბუტიკური სასტუმრო ძველ თბილისში მშვიდი შიდა ეზოთი, ხის აივნებით და ნათელი ნომრებით.',
                'status': Hotel.PublicationStatus.PUBLISHED,
                'photo': 'hotel-tbilisi-sololaki.jpg',
                'gallery': [('სასტუმროს შიდა ეზო', 'hotel-tbilisi-old.jpg')],
                'rooms': [
                    {
                        'room_number': '101',
                        'name': 'ერთადგილიანი სტანდარტი',
                        'room_type': Room.RoomType.SINGLE,
                        'capacity': 1,
                        'price_per_night': Decimal('115.00'),
                        'is_featured': False,
                        'photo': 'room-single.jpg',
                        'gallery': 'hotel-tbilisi-sololaki.jpg',
                        'description': 'მყუდრო ერთადგილიანი ნომერი ეზოს ხედითა და სამუშაო კუთხით.',
                    },
                    {
                        'room_number': '201',
                        'name': 'ორადგილიანი ნომერი აივნით',
                        'room_type': Room.RoomType.DOUBLE,
                        'capacity': 2,
                        'price_per_night': Decimal('180.00'),
                        'is_featured': True,
                        'photo': 'room-deluxe-sea.jpg',
                        'gallery': 'hotel-tbilisi-old.jpg',
                        'description': 'ნათელი ორადგილიანი ნომერი ორმაგი საწოლითა და კერძო ხის აივნით.',
                    },
                    {
                        'room_number': '202',
                        'name': 'საოჯახო ნომერი',
                        'room_type': Room.RoomType.FAMILY,
                        'capacity': 4,
                        'price_per_night': Decimal('260.00'),
                        'is_featured': False,
                        'photo': 'room-triple.jpg',
                        'gallery': 'room-twin.jpg',
                        'description': 'ფართო საოჯახო ნომერი ოთხი სტუმრისთვის ორი საძინებელი ზონით.',
                    },
                ],
            },
            {
                'owner': owner2,
                'name': 'სოლოლაკის სახლი',
                'city': cities['თბილისი'],
                'address': 'გალაკტიონ ტაბიძის 11, თბილისი',
                'description': 'XIX საუკუნის რესტავრირებული სახლი სოლოლაკში, მაღალი ჭერითა და ქალაქის პანორამული ხედით.',
                'status': Hotel.PublicationStatus.PUBLISHED,
                'photo': 'hotel-tbilisi-old.jpg',
                'gallery': [('სოლოლაკის აივანი', 'hotel-tbilisi-sololaki.jpg')],
                'rooms': [
                    {
                        'room_number': '104',
                        'name': 'ორადგილიანი თვინი',
                        'room_type': Room.RoomType.TWIN,
                        'capacity': 2,
                        'price_per_night': Decimal('165.00'),
                        'is_featured': False,
                        'photo': 'room-twin.jpg',
                        'gallery': 'hotel-tbilisi-old.jpg',
                        'description': 'ნათელი ნომერი ორი ცალკე საწოლითა და ქალაქის ძველი უბნის ხედით.',
                    },
                    {
                        'room_number': '302',
                        'name': 'სოლოლაკის დელუქსი',
                        'room_type': Room.RoomType.DELUXE,
                        'capacity': 3,
                        'price_per_night': Decimal('295.00'),
                        'is_featured': True,
                        'photo': 'room-deluxe-mountain.jpg',
                        'gallery': 'hotel-tbilisi-sololaki.jpg',
                        'description': 'ფართო დელუქს ნომერი მოსასვენებელი კუთხითა და ფართო აივნით.',
                    },
                ],
            },
            {
                'owner': owner,
                'name': 'ზღვის ბულვარი',
                'city': cities['ბათუმი'],
                'address': 'ნინოშვილის 24, ბათუმი',
                'description': 'თანამედროვე სასტუმრო ბულვართან ახლოს ზღვის პანორამული ხედებით.',
                'status': Hotel.PublicationStatus.PUBLISHED,
                'photo': 'hotel-batumi.jpg',
                'gallery': [('ტერასა ზღვის ხედით', 'room-deluxe-sea.jpg')],
                'rooms': [
                    {
                        'room_number': '301',
                        'name': 'თვინ ნომერი ბულვარის ხედით',
                        'room_type': Room.RoomType.TWIN,
                        'capacity': 2,
                        'price_per_night': Decimal('170.00'),
                        'is_featured': True,
                        'photo': 'room-twin.jpg',
                        'gallery': 'hotel-batumi.jpg',
                        'description': 'ორი ცალკე საწოლი, აივანი და მშვიდი გარემო სანაპიროსთან.',
                    },
                    {
                        'room_number': '401',
                        'name': 'დელუქს ლუქსი ზღვის ხედით',
                        'room_type': Room.RoomType.DELUXE,
                        'capacity': 3,
                        'price_per_night': Decimal('310.00'),
                        'is_featured': True,
                        'photo': 'room-deluxe-sea.jpg',
                        'gallery': 'hotel-batumi.jpg',
                        'description': 'ფართო დელუქს ნომერი პანორამული ფანჯრებითა და ზღვის ხედის ტერასით.',
                    },
                ],
            },
            {
                'owner': owner2,
                'name': 'მწვანე კონცხის ვილა',
                'city': cities['ბათუმი'],
                'address': 'მწვანე კონცხის აღმართი 7, ბათუმი',
                'description': 'ბოტანიკურ ბაღთან ახლოს განთავსებული მშვიდი ბუტიკური სასტუმრო ზღვისა და სიმწვანის ხედით.',
                'status': Hotel.PublicationStatus.PUBLISHED,
                'photo': 'room-deluxe-sea.jpg',
                'gallery': [('სანაპიროს პანორამა', 'hotel-batumi.jpg')],
                'rooms': [
                    {
                        'room_number': '101',
                        'name': 'სანაპიროს ერთადგილიანი',
                        'room_type': Room.RoomType.SINGLE,
                        'capacity': 1,
                        'price_per_night': Decimal('125.00'),
                        'is_featured': False,
                        'photo': 'room-single.jpg',
                        'gallery': 'hotel-batumi.jpg',
                        'description': 'მშვიდი ერთადგილიანი ნომერი ბაღის მხარეს.',
                    },
                    {
                        'room_number': '205',
                        'name': 'საოჯახო ზღვის ტერასით',
                        'room_type': Room.RoomType.FAMILY,
                        'capacity': 4,
                        'price_per_night': Decimal('340.00'),
                        'is_featured': False,
                        'photo': 'room-triple.jpg',
                        'gallery': 'room-deluxe-sea.jpg',
                        'description': 'ოჯახური აპარტამენტი ფართო ტერასითა და დასასვენებელი ზონით.',
                    },
                ],
            },
            {
                'owner': owner,
                'name': 'რიონის სახლი',
                'city': cities['ქუთაისი'],
                'address': 'წმინდა ნინოს 9, ქუთაისი',
                'description': 'ოჯახური ტიპის სასტუმრო ქუთაისის ისტორიულ ცენტრში, მშვიდი შიდა ბაღით.',
                'status': Hotel.PublicationStatus.PUBLISHED,
                'photo': 'hotel-kutaisi.jpg',
                'gallery': [('შიდა ბაღი და ვერანდა', 'hotel-telavi.jpg')],
                'rooms': [
                    {
                        'room_number': '102',
                        'name': 'სამადგილიანი ეზოს ნომერი',
                        'room_type': Room.RoomType.TRIPLE,
                        'capacity': 3,
                        'price_per_night': Decimal('145.00'),
                        'is_featured': False,
                        'photo': 'room-triple.jpg',
                        'gallery': 'hotel-kutaisi.jpg',
                        'description': 'ნათელი სამადგილიანი ნომერი პირდაპირი გასასვლელით ბაღში.',
                    },
                    {
                        'room_number': '203',
                        'name': 'ორადგილიანი კლასიკი',
                        'room_type': Room.RoomType.DOUBLE,
                        'capacity': 2,
                        'price_per_night': Decimal('110.00'),
                        'is_featured': False,
                        'photo': 'room-single.jpg',
                        'gallery': 'hotel-kutaisi.jpg',
                        'description': 'კომფორტული ორადგილიანი ნომერი ქალაქის ცენტრში.',
                    },
                ],
            },
            {
                'owner': owner2,
                'name': 'ბაგრატის ეზო',
                'city': cities['ქუთაისი'],
                'address': 'უქმერიონის გორა 4, ქუთაისი',
                'description': 'მშვიდი საოჯახო სასტუმრო ბაგრატის ტაძრის სიახლოვეს, ტრადიციული იმერული სტუმართმოყვარეობით.',
                'status': Hotel.PublicationStatus.PUBLISHED,
                'photo': 'hotel-telavi.jpg',
                'gallery': [('სასტუმროს ეზო', 'hotel-kutaisi.jpg')],
                'rooms': [
                    {
                        'room_number': '101',
                        'name': 'იმერული სტანდარტი',
                        'room_type': Room.RoomType.DOUBLE,
                        'capacity': 2,
                        'price_per_night': Decimal('95.00'),
                        'is_featured': False,
                        'photo': 'room-twin.jpg',
                        'gallery': 'hotel-kutaisi.jpg',
                        'description': 'სუფთა და ნათელი ნომერი მყუდრო ეზოს ხედით.',
                    },
                ],
            },
            {
                'owner': owner2,
                'name': 'სტეფანწმინდის ქოხი',
                'city': cities['ყაზბეგი'],
                'address': 'ვაჟა-ფშაველას 22, სტეფანწმინდა',
                'description': 'ხისა და ქვის მთის ბუტიკური სასტუმრო მყინვარწვერის პირდაპირი ხედით.',
                'status': Hotel.PublicationStatus.PUBLISHED,
                'photo': 'hotel-kazbegi.jpg',
                'gallery': [('მთის პანორამა', 'room-deluxe-mountain.jpg')],
                'rooms': [
                    {
                        'room_number': '201',
                        'name': 'მყინვარწვერის დელუქსი',
                        'room_type': Room.RoomType.DELUXE,
                        'capacity': 2,
                        'price_per_night': Decimal('330.00'),
                        'is_featured': True,
                        'photo': 'room-deluxe-mountain.jpg',
                        'gallery': 'hotel-kazbegi.jpg',
                        'description': 'პანორამული ფანჯრები კავკასიონის ხედით და თბილი ხის ინტერიერი.',
                    },
                    {
                        'room_number': '105',
                        'name': 'მთის თვინი',
                        'room_type': Room.RoomType.TWIN,
                        'capacity': 2,
                        'price_per_night': Decimal('210.00'),
                        'is_featured': False,
                        'photo': 'room-twin.jpg',
                        'gallery': 'hotel-kazbegi.jpg',
                        'description': 'კომფორტული ორადგილიანი ნომერი მოლაშქრეებისა და მოგზაურებისთვის.',
                    },
                ],
            },
            {
                'owner': owner,
                'name': 'მყინვარის ხედი',
                'city': cities['ყაზბეგი'],
                'address': 'ალექსანდრე ყაზბეგის 14, სტეფანწმინდა',
                'description': 'მთის ხის სასტუმრო განხილვის მოლოდინის დემონსტრაციისთვის.',
                'status': Hotel.PublicationStatus.PENDING,
                'photo': 'hotel-gudauri.jpg',
                'gallery': [],
                'rooms': [
                    {
                        'room_number': '101',
                        'name': 'მთის ხედის ორადგილიანი',
                        'room_type': Room.RoomType.DOUBLE,
                        'capacity': 2,
                        'price_per_night': Decimal('220.00'),
                        'is_featured': False,
                        'photo': 'room-deluxe-mountain.jpg',
                        'gallery': 'hotel-kazbegi.jpg',
                        'description': 'თბილი ხის ინტერიერი და აივანი მთების ხედით.',
                    },
                ],
            },
            {
                'owner': owner,
                'name': 'ალაზნის ტერასა',
                'city': cities['სიღნაღი'],
                'address': 'კოსტავას 16, სიღნაღი',
                'description': 'რომანტიკული ბუტიკური სასტუმრო სიღნაღის გალავანთან, ალაზნის ველის ულამაზესი ხედებით.',
                'status': Hotel.PublicationStatus.PUBLISHED,
                'photo': 'hotel-telavi.jpg',
                'gallery': [('სასტუმროს ტერასა', 'hotel-tbilisi-sololaki.jpg')],
                'rooms': [
                    {
                        'room_number': '101',
                        'name': 'ველის ხედის ორადგილიანი',
                        'room_type': Room.RoomType.DOUBLE,
                        'capacity': 2,
                        'price_per_night': Decimal('195.00'),
                        'is_featured': False,
                        'photo': 'room-deluxe-sea.jpg',
                        'gallery': 'hotel-telavi.jpg',
                        'description': 'მყუდრო ნომერი კახეთის ხედებითა და მზიანი აივნით.',
                    },
                    {
                        'room_number': '202',
                        'name': 'ვენახის საოჯახო',
                        'room_type': Room.RoomType.FAMILY,
                        'capacity': 4,
                        'price_per_night': Decimal('275.00'),
                        'is_featured': False,
                        'photo': 'room-triple.jpg',
                        'gallery': 'hotel-telavi.jpg',
                        'description': 'ფართო საოჯახო ნომერი კახური აგურისა და ხის ელემენტებით.',
                    },
                ],
            },
            {
                'owner': owner2,
                'name': 'სიღნაღის მარანი',
                'city': cities['სიღნაღი'],
                'address': 'ბარათაშვილის 5, სიღნაღი',
                'description': 'მცირე ღვინის სასტუმრო სიღნაღის ძველ ქუჩაზე, მშვიდი ეზოთი და ტრადიციული მარნით.',
                'status': Hotel.PublicationStatus.PUBLISHED,
                'photo': 'hotel-kutaisi.jpg',
                'gallery': [('მარნის ეზო', 'hotel-telavi.jpg')],
                'rooms': [
                    {
                        'room_number': '103',
                        'name': 'მარნის ერთადგილიანი',
                        'room_type': Room.RoomType.SINGLE,
                        'capacity': 1,
                        'price_per_night': Decimal('105.00'),
                        'is_featured': False,
                        'photo': 'room-single.jpg',
                        'gallery': 'hotel-telavi.jpg',
                        'description': 'მშვიდი ერთადგილიანი ნომერი წყნარი დასვენებისთვის.',
                    },
                ],
            },
            {
                'owner': owner,
                'name': 'ერეკლეს უბანი',
                'city': cities['თელავი'],
                'address': 'ერეკლე II-ის გამზირი 19, თელავი',
                'description': 'კახური რიყის ქვისა და აგურის სასტუმრო თელავის ცენტრში, ტალავრიანი ეზოთი.',
                'status': Hotel.PublicationStatus.PUBLISHED,
                'photo': 'hotel-telavi.jpg',
                'gallery': [('ტალავრიანი ეზო', 'hotel-kutaisi.jpg')],
                'rooms': [
                    {
                        'room_number': '101',
                        'name': 'კახური ორადგილიანი',
                        'room_type': Room.RoomType.DOUBLE,
                        'capacity': 2,
                        'price_per_night': Decimal('150.00'),
                        'is_featured': False,
                        'photo': 'room-twin.jpg',
                        'gallery': 'hotel-telavi.jpg',
                        'description': 'თბილი ფერებით გაფორმებული ორადგილიანი ნომერი.',
                    },
                    {
                        'room_number': '204',
                        'name': 'სამადგილიანი ვერანდით',
                        'room_type': Room.RoomType.TRIPLE,
                        'capacity': 3,
                        'price_per_night': Decimal('205.00'),
                        'is_featured': False,
                        'photo': 'room-triple.jpg',
                        'gallery': 'hotel-telavi.jpg',
                        'description': 'სამადგილიანი ნომერი ფართო ვერანდით.',
                    },
                ],
            },
            {
                'owner': owner,
                'name': 'ფიჭვნარის პარკი',
                'city': cities['ბორჯომი'],
                'address': 'წმინდა ნინოს 31, ბორჯომი',
                'description': 'წიწვოვან ტყეში ჩაფლული მშვიდი სასტუმრო ბორჯომის ცენტრალურ პარკთან ახლოს.',
                'status': Hotel.PublicationStatus.PUBLISHED,
                'photo': 'hotel-borjomi.jpg',
                'gallery': [('ტყის ხედი', 'hotel-bakuriani.jpg')],
                'rooms': [
                    {
                        'room_number': '101',
                        'name': 'ტყის ერთადგილიანი',
                        'room_type': Room.RoomType.SINGLE,
                        'capacity': 1,
                        'price_per_night': Decimal('120.00'),
                        'is_featured': False,
                        'photo': 'room-single.jpg',
                        'gallery': 'hotel-borjomi.jpg',
                        'description': 'მშვიდი ერთადგილიანი ნომერი წიწვოვანი ტყის სურნელითა და ხედით.',
                    },
                    {
                        'room_number': '202',
                        'name': 'ფიჭვნარის საოჯახო',
                        'room_type': Room.RoomType.FAMILY,
                        'capacity': 5,
                        'price_per_night': Decimal('290.00'),
                        'is_featured': False,
                        'photo': 'room-triple.jpg',
                        'gallery': 'hotel-borjomi.jpg',
                        'description': 'დიდი საოჯახო ნომერი ხუთი სტუმრისთვის ბუნების ხედით.',
                    },
                ],
            },
            {
                'owner': owner2,
                'name': 'კოხტა შალე',
                'city': cities['ბაკურიანი'],
                'address': 'კობა წაქაძის 12, ბაკურიანი',
                'description': 'მყუდრო ალპური ხის შალე საბაგიროებთან ახლოს, ბუხრიანი მისაღებითა და მთის ხედებით.',
                'status': Hotel.PublicationStatus.PUBLISHED,
                'photo': 'hotel-bakuriani.jpg',
                'gallery': [('შალეს ინტერიერი', 'room-deluxe-mountain.jpg')],
                'rooms': [
                    {
                        'room_number': '101',
                        'name': 'შალეს საოჯახო აპარტამენტი',
                        'room_type': Room.RoomType.FAMILY,
                        'capacity': 4,
                        'price_per_night': Decimal('280.00'),
                        'is_featured': False,
                        'photo': 'room-deluxe-mountain.jpg',
                        'gallery': 'hotel-bakuriani.jpg',
                        'description': 'ხით მოპირკეთებული თბილი საოჯახო ნომერი ბაკურიანში.',
                    },
                    {
                        'room_number': '201',
                        'name': 'კოტეჯის სტუდიო',
                        'room_type': Room.RoomType.OTHER,
                        'capacity': 6,
                        'price_per_night': Decimal('420.00'),
                        'is_featured': False,
                        'photo': 'room-triple.jpg',
                        'gallery': 'hotel-bakuriani.jpg',
                        'description': 'ორსართულიანი სტუდიო ნომერი მეგობრების ან დიდი ოჯახისთვის.',
                    },
                ],
            },
            {
                'owner': owner,
                'name': 'სვანური კოშკი',
                'city': cities['მესტია'],
                'address': 'სეტის მოედანი 8, მესტია',
                'description': 'ავთენტური სვანური ქვის საოჯახო სასტუმრო კოშკებისა და უშბის მიმართულების ხედებით.',
                'status': Hotel.PublicationStatus.PUBLISHED,
                'photo': 'hotel-mestia.jpg',
                'gallery': [('კავკასიონის ხედი', 'room-deluxe-mountain.jpg')],
                'rooms': [
                    {
                        'room_number': '101',
                        'name': 'სვანური თვინი',
                        'room_type': Room.RoomType.TWIN,
                        'capacity': 2,
                        'price_per_night': Decimal('160.00'),
                        'is_featured': False,
                        'photo': 'room-twin.jpg',
                        'gallery': 'hotel-mestia.jpg',
                        'description': 'თბილი და კომფორტული ნომერი სვანეთის მთების ხედით.',
                    },
                    {
                        'room_number': '202',
                        'name': 'უშბის დელუქსი',
                        'room_type': Room.RoomType.DELUXE,
                        'capacity': 2,
                        'price_per_night': Decimal('270.00'),
                        'is_featured': True,
                        'photo': 'room-deluxe-mountain.jpg',
                        'gallery': 'hotel-mestia.jpg',
                        'description': 'ხის ინტერიერი და ფართო ფანჯრები კოშკებისა და მთების პანორამით.',
                    },
                ],
            },
            {
                'owner': owner,
                'name': 'ალპური თავშესაფარი',
                'city': cities['გუდაური'],
                'address': 'ახალი გუდაური, კორპუსი 3',
                'description': 'თანამედროვე სამთო-სათხილამურო სასტუმრო გონდოლასთან ახლოს, პანორამული აივნებით.',
                'status': Hotel.PublicationStatus.PUBLISHED,
                'photo': 'hotel-gudauri.jpg',
                'gallery': [('ალპური პანორამა', 'hotel-kazbegi.jpg')],
                'rooms': [
                    {
                        'room_number': '301',
                        'name': 'სათხილამურო დელუქსი',
                        'room_type': Room.RoomType.DELUXE,
                        'capacity': 3,
                        'price_per_night': Decimal('360.00'),
                        'is_featured': False,
                        'photo': 'room-deluxe-mountain.jpg',
                        'gallery': 'hotel-gudauri.jpg',
                        'description': 'თანამედროვე ნომერი მთის ფერდობების პირდაპირი ხედით.',
                    },
                    {
                        'room_number': '302',
                        'name': 'ალპური სამადგილიანი',
                        'room_type': Room.RoomType.TRIPLE,
                        'capacity': 3,
                        'price_per_night': Decimal('255.00'),
                        'is_featured': False,
                        'photo': 'room-triple.jpg',
                        'gallery': 'hotel-gudauri.jpg',
                        'description': 'კომფორტული სამადგილიანი ნომერი ზამთრისა და ზაფხულის დასვენებისთვის.',
                    },
                ],
            },
            {
                'owner': owner2,
                'name': 'ლიკანის სახლი',
                'city': cities['ბორჯომი'],
                'address': 'მესხეთის 45, ლიკანი, ბორჯომი',
                'description': 'მშვიდი საოჯახო სასტუმრო ბორჯომ-ხარაგაულის ეროვნული პარკის შესასვლელთან.',
                'status': Hotel.PublicationStatus.PUBLISHED,
                'photo': 'hotel-borjomi.jpg',
                'gallery': [('ბაღი და ტყე', 'hotel-bakuriani.jpg')],
                'rooms': [
                    {
                        'room_number': '102',
                        'name': 'ლიკანის ორადგილიანი',
                        'room_type': Room.RoomType.DOUBLE,
                        'capacity': 2,
                        'price_per_night': Decimal('135.00'),
                        'is_featured': False,
                        'photo': 'room-single.jpg',
                        'gallery': 'hotel-borjomi.jpg',
                        'description': 'მყუდრო ორადგილიანი ნომერი პარკის მიმდებარედ.',
                    },
                ],
            },
        ]

        hotel_amenities_map = {
            'აივნის ეზო': ['wifi', 'breakfast', 'ac', 'balcony'],
            'სოლოლაკის სახლი': ['wifi', 'ac', 'balcony', 'scenic-view'],
            'ზღვის ბულვარი': ['wifi', 'parking', 'breakfast', 'ac', 'pool', 'scenic-view'],
            'მწვანე კონცხის ვილა': ['wifi', 'parking', 'balcony', 'pool', 'scenic-view'],
            'რიონის სახლი': ['wifi', 'parking', 'breakfast', 'pets'],
            'ბაგრატის ეზო': ['wifi', 'parking', 'ac'],
            'სტეფანწმინდის ქოხი': ['wifi', 'parking', 'breakfast', 'balcony', 'scenic-view'],
            'მყინვარის ხედი': ['wifi', 'parking', 'scenic-view'],
            'ალაზნის ტერასა': ['wifi', 'parking', 'breakfast', 'balcony', 'scenic-view'],
            'სიღნაღის მარანი': ['wifi', 'breakfast', 'pets'],
            'ერეკლეს უბანი': ['wifi', 'parking', 'breakfast', 'ac'],
            'ფიჭვნარის პარკი': ['wifi', 'parking', 'breakfast', 'pets', 'scenic-view'],
            'კოხტა შალე': ['wifi', 'parking', 'balcony', 'pets', 'scenic-view'],
            'სვანური კოშკი': ['wifi', 'parking', 'breakfast', 'scenic-view'],
            'ალპური თავშესაფარი': ['wifi', 'parking', 'breakfast', 'balcony', 'scenic-view'],
            'ლიკანის სახლი': ['wifi', 'parking', 'pets'],
        }

        owner_published_rooms = []
        owner2_published_rooms = []
        seeded_hotels_by_name = {}

        for idx, spec in enumerate(hotel_specs, start=1):
            hotel = Hotel.objects.filter(owner=spec['owner'], name=spec['name']).first()
            if hotel is None:
                hotel = Hotel.objects.create(
                    owner=spec['owner'],
                    city=spec['city'],
                    name=spec['name'],
                    address=spec['address'],
                    description=spec['description'],
                    photo=_load_asset(spec['photo'], f'h{idx}'),
                    is_active=True,
                    publication_status=spec['status'],
                )
            elif refresh_photos or _is_old_placeholder(hotel.photo):
                old_photo = hotel.photo
                hotel.photo = _load_asset(spec['photo'], f'h{idx}')
                hotel.save(update_fields=['photo'])
                schedule_file_delete(old_photo)

            if not hotel.amenities.exists():
                slugs = hotel_amenities_map.get(hotel.name, ['wifi'])
                hotel.amenities.set([amenities[slug] for slug in slugs])

            seeded_hotels_by_name[hotel.name] = hotel

            for g_idx, (caption, g_asset) in enumerate(spec['gallery'], start=1):
                existing_photo = hotel.gallery.filter(caption=caption).first()
                if existing_photo is None:
                    HotelPhoto.objects.create(
                        hotel=hotel,
                        image=_load_asset(g_asset, f'h{idx}-g{g_idx}'),
                        caption=caption,
                        position=g_idx,
                    )
                elif refresh_photos or _is_old_placeholder(existing_photo.image):
                    old_image = existing_photo.image
                    existing_photo.image = _load_asset(g_asset, f'h{idx}-g{g_idx}')
                    existing_photo.save(update_fields=['image'])
                    schedule_file_delete(old_image)

            for r_spec in spec['rooms']:
                room_photo_asset = r_spec['photo']
                room_gallery_asset = r_spec['gallery']
                room_fields = {
                    k: v for k, v in r_spec.items() if k not in ('photo', 'gallery')
                }
                room = Room.objects.filter(
                    hotel=hotel,
                    room_number=r_spec['room_number'],
                ).first()
                if room is None:
                    room = Room.objects.create(
                        hotel=hotel,
                        photo=_load_asset(room_photo_asset, f'h{idx}-r{r_spec["room_number"]}'),
                        is_active=True,
                        **room_fields,
                    )
                elif refresh_photos or _is_old_placeholder(room.photo):
                    old_room_photo = room.photo
                    room.photo = _load_asset(room_photo_asset, f'h{idx}-r{r_spec["room_number"]}')
                    room.save(update_fields=['photo'])
                    schedule_file_delete(old_room_photo)

                gallery_caption = f'{room.name} — დამატებითი ხედი'
                existing_rphoto = room.gallery.filter(caption=gallery_caption).first()
                if existing_rphoto is None:
                    RoomPhoto.objects.create(
                        room=room,
                        image=_load_asset(room_gallery_asset, f'h{idx}-r{r_spec["room_number"]}-g1'),
                        caption=gallery_caption,
                        position=1,
                    )
                elif refresh_photos or _is_old_placeholder(existing_rphoto.image):
                    old_rimage = existing_rphoto.image
                    existing_rphoto.image = _load_asset(
                        room_gallery_asset,
                        f'h{idx}-r{r_spec["room_number"]}-g1',
                    )
                    existing_rphoto.save(update_fields=['image'])
                    schedule_file_delete(old_rimage)

                if spec['status'] == Hotel.PublicationStatus.PUBLISHED:
                    if spec['owner'] == owner:
                        owner_published_rooms.append(room)
                    else:
                        owner2_published_rooms.append(room)

        today = timezone.localdate()
        sample_bookings = [
            (owner_published_rooms[0], 6, 9, Booking.Status.CONFIRMED, None),
            (owner2_published_rooms[0], 10, 13, Booking.Status.CONFIRMED, None),
            (owner_published_rooms[1], 12, 15, Booking.Status.PENDING, None),
            (owner_published_rooms[3], 18, 21, Booking.Status.PENDING, None),
            (owner_published_rooms[2], 22, 24, Booking.Status.REJECTED, None),
            (owner2_published_rooms[1], 25, 28, Booking.Status.CANCELLED, timezone.now()),
        ]

        for room, start_offset, end_offset, booking_status, cancelled_at in sample_bookings:
            if not Booking.objects.filter(
                user=guest,
                room=room,
                status=booking_status,
            ).exists():
                nights = end_offset - start_offset
                Booking.objects.create(
                    user=guest,
                    room=room,
                    contact_name='ნინო კაპანაძე',
                    contact_phone=guest.phone,
                    check_in=today + timedelta(days=start_offset),
                    check_out=today + timedelta(days=end_offset),
                    price_per_night=room.price_per_night,
                    total_price=room.price_per_night * nights,
                    status=booking_status,
                    cancelled_at=cancelled_at,
                )

        # დასრულებული ჯავშნები და ვერიფიცირებული შეფასებები (ანალიტიკისა და რეიტინგისთვის)
        completed_specs = [
            (
                owner_published_rooms[0],
                guest,
                42,
                39,
                5,
                'ულამაზესი შიდა ეზო და ძალიან თბილი მასპინძლობა. ნომერი იყო იდეალურად სუფთა და მყუდრო.',
            ),
            (
                owner_published_rooms[3],
                guest,
                28,
                25,
                5,
                'ზღვის ხედი საოცარი იყო, ლოკაცია ბულვართან ძალიან მოსახერხებელია. აუცილებლად დავბრუნდები!',
            ),
            (
                owner2_published_rooms[2],
                guest,
                19,
                16,
                4,
                'მშვიდი გარემო და გემრიელი საუზმე, ძალიან კარგი შთაბეჭდილება დაგვრჩა.',
            ),
            (
                owner_published_rooms[1],
                guest,
                11,
                9,
                None,
                '',
            ),
        ]

        for room, booker, days_ago_in, days_ago_out, rating, comment in completed_specs:
            past_in = today - timedelta(days=days_ago_in)
            past_out = today - timedelta(days=days_ago_out)
            booking = Booking.objects.filter(
                user=booker,
                room=room,
                check_in=past_in,
                check_out=past_out,
            ).first()
            if booking is None:
                nights = days_ago_in - days_ago_out
                booking = Booking.objects.create(
                    user=booker,
                    room=room,
                    contact_name='ნინო კაპანაძე',
                    contact_phone=booker.phone,
                    check_in=past_in,
                    check_out=past_out,
                    price_per_night=room.price_per_night,
                    total_price=room.price_per_night * nights,
                    status=Booking.Status.CONFIRMED,
                )
            if rating is not None and not Review.objects.filter(booking=booking).exists():
                Review.objects.create(
                    booking=booking,
                    user=booker,
                    hotel=room.hotel,
                    rating=rating,
                    comment=comment,
                )

        # დემო სტუმრის რჩეული სასტუმროები
        for fav_name in ('აივნის ეზო', 'ზღვის ბულვარი', 'სტეფანწმინდის ქოხი'):
            fav_hotel = seeded_hotels_by_name.get(fav_name)
            if fav_hotel is not None:
                FavoriteHotel.objects.get_or_create(user=guest, hotel=fav_hotel)

        self.stdout.write(
            self.style.SUCCESS(
                f'დემო მონაცემები მზადაა: {City.objects.count()} ქალაქი, '
                f'{Hotel.objects.count()} სასტუმრო, {Room.objects.count()} ნომერი '
                '(მფლობელი: demo_owner / DemoOwner!2026, სტუმარი: demo_guest / DemoGuest!2026).'
            )
        )

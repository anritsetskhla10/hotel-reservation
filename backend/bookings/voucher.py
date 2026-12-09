from pathlib import Path

from django.utils import timezone
from fpdf import FPDF

from bookings.models import Booking
from hotels.models import Room

FONTS_DIR = Path(__file__).resolve().parent / 'fonts'

CITY_NAMES_EN = {
    'თბილისი': 'Tbilisi',
    'ბათუმი': 'Batumi',
    'ქუთაისი': 'Kutaisi',
    'ყაზბეგი': 'Kazbegi',
    'სიღნაღი': 'Sighnaghi',
    'თელავი': 'Telavi',
    'ბორჯომი': 'Borjomi',
    'ბაკურიანი': 'Bakuriani',
    'მესტია': 'Mestia',
    'გუდაური': 'Gudauri',
}

ROOM_TYPES_EN = {
    Room.RoomType.SINGLE: 'Single room',
    Room.RoomType.DOUBLE: 'Double room (queen/king bed)',
    Room.RoomType.TWIN: 'Twin room (two single beds)',
    Room.RoomType.TRIPLE: 'Triple room',
    Room.RoomType.FAMILY: 'Family room',
    Room.RoomType.DELUXE: 'Deluxe room',
    Room.RoomType.OTHER: 'Other',
}


def _localized(ka_value: str, en_value: str, lang: str) -> str:
    if lang == 'en' and en_value:
        return en_value
    return ka_value


def build_booking_voucher_pdf(booking: Booking, lang: str = 'ka') -> bytes:
    """დადასტურებული ჯავშნის PDF ქვითრის (ვაუჩერის) გენერაცია."""
    locale = 'en' if lang == 'en' else 'ka'
    hotel = booking.room.hotel
    city_ka = hotel.city.name
    city_label = CITY_NAMES_EN.get(city_ka, city_ka) if locale == 'en' else city_ka

    hotel_name = _localized(hotel.name, hotel.name_en, locale)
    hotel_address = _localized(hotel.address, hotel.address_en, locale)
    room_name = _localized(booking.room.name, booking.room.name_en, locale)
    room_type_label = (
        ROOM_TYPES_EN.get(booking.room.room_type, booking.room.get_room_type_display())
        if locale == 'en'
        else booking.room.get_room_type_display()
    )

    nights = (booking.check_out - booking.check_in).days
    issued_at = timezone.localtime().strftime('%Y-%m-%d %H:%M')

    pdf = FPDF(orientation='P', unit='mm', format='A4')
    pdf.set_auto_page_break(auto=True, margin=18)
    pdf.add_page()

    pdf.add_font('NotoKA', '', str(FONTS_DIR / 'NotoSansGeorgian-Regular.ttf'))
    pdf.add_font('NotoKA', 'B', str(FONTS_DIR / 'NotoSansGeorgian-Bold.ttf'))
    pdf.add_font('NotoLatin', '', str(FONTS_DIR / 'NotoSans-Regular.ttf'))
    pdf.add_font('NotoLatin', 'B', str(FONTS_DIR / 'NotoSans-Bold.ttf'))

    if locale == 'en':
        primary, fallback = 'NotoLatin', 'NotoKA'
    else:
        primary, fallback = 'NotoKA', 'NotoLatin'

    pdf.set_fallback_fonts([fallback])

    # ბრენდის ზედა ზოლი
    pdf.set_fill_color(33, 91, 69)  # #215b45
    pdf.rect(0, 0, 210, 38, style='F')

    pdf.set_xy(16, 10)
    pdf.set_text_color(255, 255, 255)
    pdf.set_font(primary, 'B', 20)
    brand_title = 'Darchi' if locale == 'en' else 'დარჩი'
    pdf.cell(0, 9, brand_title, new_x='LMARGIN', new_y='NEXT')

    pdf.set_x(16)
    pdf.set_font(primary, '', 10)
    subtitle = (
        'BOOKING CONFIRMATION VOUCHER'
        if locale == 'en'
        else 'ჯავშნის დადასტურების ვაუჩერი'
    )
    pdf.cell(0, 6, subtitle)

    # ჯავშნის კოდი მარჯვნივ
    pdf.set_xy(130, 11)
    pdf.set_font(primary, 'B', 13)
    ref_text = f'#{booking.pk}'
    pdf.cell(64, 8, ref_text, align='R', new_x='LMARGIN', new_y='NEXT')

    pdf.set_xy(130, 20)
    pdf.set_font(primary, '', 9)
    status_text = 'CONFIRMED' if locale == 'en' else 'დადასტურებული'
    pdf.cell(64, 6, status_text, align='R')

    pdf.set_y(48)
    pdf.set_text_color(28, 25, 23)

    # სასტუმროს ბლოკი
    pdf.set_x(16)
    pdf.set_font(primary, 'B', 15)
    pdf.multi_cell(178, 8, hotel_name, new_x='LMARGIN', new_y='NEXT')

    pdf.set_x(16)
    pdf.set_font(primary, '', 10)
    pdf.set_text_color(87, 83, 78)
    pdf.multi_cell(178, 6, f'{city_label} · {hotel_address}', new_x='LMARGIN', new_y='NEXT')

    pdf.ln(5)

    def section_heading(title: str):
        pdf.set_x(16)
        pdf.set_fill_color(237, 241, 236)
        pdf.set_text_color(33, 91, 69)
        pdf.set_font(primary, 'B', 10.5)
        pdf.cell(178, 8, f'  {title}', fill=True, new_x='LMARGIN', new_y='NEXT')
        pdf.ln(2)

    def info_row(label: str, value: str, bold_value: bool = False):
        pdf.set_x(18)
        pdf.set_text_color(87, 83, 78)
        pdf.set_font(primary, '', 10)
        pdf.cell(56, 7, label)
        pdf.set_text_color(28, 25, 23)
        pdf.set_font(primary, 'B' if bold_value else '', 10)
        pdf.multi_cell(118, 7, value, new_x='LMARGIN', new_y='NEXT')

    # დარჩენის დეტალები
    section_heading('Stay details' if locale == 'en' else 'ვიზიტის დეტალები')
    info_row('Room' if locale == 'en' else 'ნომერი', f'{room_name} (№{booking.room.room_number})', bold_value=True)
    info_row('Room type' if locale == 'en' else 'ნომრის ტიპი', room_type_label)
    info_row('Check-in' if locale == 'en' else 'შესვლის თარიღი', booking.check_in.isoformat(), bold_value=True)
    info_row('Check-out' if locale == 'en' else 'გასვლის თარიღი', booking.check_out.isoformat(), bold_value=True)
    nights_label = (
        f'{nights} {"night" if nights == 1 else "nights"}'
        if locale == 'en'
        else f'{nights} ღამე'
    )
    info_row('Duration' if locale == 'en' else 'ხანგრძლივობა', nights_label)
    pdf.ln(4)

    # სტუმრის მონაცემები
    section_heading('Guest information' if locale == 'en' else 'სტუმრის მონაცემები')
    info_row('Guest name' if locale == 'en' else 'საკონტაქტო პირი', booking.contact_name, bold_value=True)
    info_row('Phone' if locale == 'en' else 'ტელეფონი', booking.contact_phone)
    pdf.ln(4)

    # ფასის შეჯამება
    section_heading('Payment summary' if locale == 'en' else 'ფასის შეჯამება')
    info_row(
        'Nightly rate' if locale == 'en' else 'ღამის ფასი',
        f'{booking.price_per_night:.2f} GEL',
    )
    info_row(
        'Nights' if locale == 'en' else 'ღამეების რაოდენობა',
        str(nights),
    )

    pdf.ln(2)
    pdf.set_draw_color(214, 211, 209)
    pdf.line(18, pdf.get_y(), 192, pdf.get_y())
    pdf.ln(3)

    pdf.set_x(18)
    pdf.set_font(primary, 'B', 12)
    pdf.set_text_color(33, 91, 69)
    pdf.cell(56, 8, 'Total price' if locale == 'en' else 'ჯამური ფასი')
    pdf.cell(118, 8, f'{booking.total_price:.2f} GEL', new_x='LMARGIN', new_y='NEXT')

    # შენიშვნა და ქვედა ზოლი
    pdf.ln(10)
    pdf.set_x(16)
    pdf.set_font(primary, '', 9)
    pdf.set_text_color(120, 113, 108)
    note = (
        'Please present this confirmation voucher upon arrival. '
        'Free online cancellation is available strictly before the check-in date (Asia/Tbilisi time).'
        if locale == 'en'
        else 'გთხოვთ, სასტუმროში მისვლისას წარადგინოთ აღნიშნული დადასტურების ვაუჩერი. '
        'ონლაინ გაუქმება შესაძლებელია მხოლოდ შესვლის დღემდე (თბილისის დროით).'
    )
    pdf.multi_cell(178, 5.5, note, new_x='LMARGIN', new_y='NEXT')

    pdf.ln(6)
    pdf.set_x(16)
    pdf.set_font(primary, '', 8.5)
    footer_line = (
        f'Issued: {issued_at} (Asia/Tbilisi) · darchi.onrender.com'
        if locale == 'en'
        else f'გაცემის დრო: {issued_at} (თბილისის დრო) · darchi.onrender.com'
    )
    pdf.cell(178, 5, footer_line)

    return bytes(pdf.output())

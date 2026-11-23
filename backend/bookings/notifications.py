from django.conf import settings
from django.core.mail import send_mail
from django.db import transaction


def _send_email_on_commit(*, subject, message, recipient):
    if not recipient:
        return

    from_email = getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@darchi.ge')

    def _send():
        send_mail(
            subject=subject,
            message=message,
            from_email=from_email,
            recipient_list=[recipient],
            fail_silently=True,
        )

    transaction.on_commit(_send)


# მფლობელის ინფორმირება ახალ შემოსულ მოთხოვნაზე
def notify_owner_new_booking(booking):
    owner = booking.room.hotel.owner
    if not owner or not owner.email:
        return

    _send_email_on_commit(
        subject=f'დარჩი — ახალი ჯავშნის მოთხოვნა #{booking.pk}',
        message=(
            f'სასტუმრო: {booking.room.hotel.name}\n'
            f'ნომერი: {booking.room.name}\n'
            f'თარიღები: {booking.check_in} – {booking.check_out}\n'
            f'სტუმარი: {booking.contact_name} ({booking.contact_phone})\n'
            f'ჯამური ფასი: {booking.total_price} ₾'
        ),
        recipient=owner.email,
    )


# სტუმრის ინფორმირება მფლობელის გადაწყვეტილებაზე
def notify_guest_booking_decision(booking):
    if not booking.user.email:
        return

    status_label = booking.get_status_display()
    _send_email_on_commit(
        subject=f'დარჩი — ჯავშანი #{booking.pk}: {status_label}',
        message=(
            f'თქვენი ჯავშნის მოთხოვნის სტატუსი შეიცვალა: {status_label}.\n'
            f'სასტუმრო: {booking.room.hotel.name}\n'
            f'ნომერი: {booking.room.name}\n'
            f'თარიღები: {booking.check_in} – {booking.check_out}\n'
            f'ჯამური ფასი: {booking.total_price} ₾'
        ),
        recipient=booking.user.email,
    )


# მფლობელის ინფორმირება გაუქმებულ ჯავშანზე
def notify_owner_booking_cancelled(booking):
    owner = booking.room.hotel.owner
    if not owner or not owner.email:
        return

    _send_email_on_commit(
        subject=f'დარჩი — ჯავშანი #{booking.pk} გაუქმდა',
        message=(
            f'ჯავშანი #{booking.pk} გაუქმდა.\n'
            f'სასტუმრო: {booking.room.hotel.name}\n'
            f'ნომერი: {booking.room.name}\n'
            f'თარიღები: {booking.check_in} – {booking.check_out}'
        ),
        recipient=owner.email,
    )

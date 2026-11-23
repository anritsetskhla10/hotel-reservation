from django import forms
from django.contrib.auth import get_user_model

from hotels.models import Hotel, Room

from .models import Booking

User = get_user_model()


class RoomChoiceField(forms.ModelChoiceField):
    def label_from_instance(self, room):
        return f'{room.hotel.name} — {room}'


class BookingCreateForm(forms.ModelForm):
    user = forms.ModelChoiceField(
        label='სტუმარი',
        queryset=User.objects.filter(
            is_active=True,
            is_staff=False,
        ).order_by('username'),
    )
    room = RoomChoiceField(
        label='ნომერი',
        queryset=Room.objects.filter(
            is_active=True,
            hotel__is_active=True,
            hotel__publication_status=Hotel.PublicationStatus.PUBLISHED,
        ).select_related('hotel'),
    )

    class Meta:
        model = Booking
        fields = (
            'user',
            'room',
            'contact_name',
            'contact_phone',
            'check_in',
            'check_out',
        )
        widgets = {
            'check_in': forms.DateInput(
                format='%Y-%m-%d',
                attrs={'type': 'date'},
            ),
            'check_out': forms.DateInput(
                format='%Y-%m-%d',
                attrs={'type': 'date'},
            ),
        }

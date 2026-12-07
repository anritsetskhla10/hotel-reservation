from django.urls import path

from bookings.views import HotelReviewListView

from .availability import RoomAvailabilityView
from .owner_gallery import (
    MyHotelPhotoDetailView, MyHotelPhotoListCreateView,
    MyRoomPhotoDetailView, MyRoomPhotoListCreateView,
)
from .owner_views import (
    MyHotelEditView, MyHotelListCreateView, MyRoomEditView, MyRoomFeaturedView,
    MyRoomListCreateView,
)
from .views import (
    AmenityListView,
    CityListView,
    FavoriteHotelListView,
    FavoriteHotelToggleView,
    HotelDetailView,
    HotelListView,
    RoomDetailView,
    RoomListView,
)

app_name = 'hotels'

urlpatterns = [
    path('amenities/', AmenityListView.as_view(), name='amenity-list'),
    path('cities/', CityListView.as_view(), name='city-list'),
    path('favorites/', FavoriteHotelListView.as_view(), name='favorite-list'),
    path('favorites/<int:hotel_id>/', FavoriteHotelToggleView.as_view(), name='favorite-toggle'),
    path('hotels/', HotelListView.as_view(), name='hotel-list'),
    path('my/hotels/', MyHotelListCreateView.as_view(), name='my-hotel-list'),
    path('my/hotels/<int:pk>/', MyHotelEditView.as_view(), name='my-hotel-edit'),
    path(
        'my/hotels/<int:hotel_id>/photos/',
        MyHotelPhotoListCreateView.as_view(),
        name='my-hotel-photo-list',
    ),
    path(
        'my/hotels/<int:hotel_id>/photos/<int:pk>/',
        MyHotelPhotoDetailView.as_view(),
        name='my-hotel-photo-detail',
    ),
    path(
        'my/hotels/<int:hotel_id>/rooms/',
        MyRoomListCreateView.as_view(),
        name='my-room-list',
    ),
    path(
        'my/hotels/<int:hotel_id>/rooms/<int:room_id>/',
        MyRoomEditView.as_view(),
        name='my-room-edit',
    ),
    path(
        'my/hotels/<int:hotel_id>/rooms/<int:room_id>/photos/',
        MyRoomPhotoListCreateView.as_view(),
        name='my-room-photo-list',
    ),
    path(
        'my/hotels/<int:hotel_id>/rooms/<int:room_id>/photos/<int:pk>/',
        MyRoomPhotoDetailView.as_view(),
        name='my-room-photo-detail',
    ),
    path(
        'my/hotels/<int:hotel_id>/rooms/<int:room_id>/featured/',
        MyRoomFeaturedView.as_view(),
        name='my-room-featured',
    ),
    path('hotels/<int:pk>/', HotelDetailView.as_view(), name='hotel-detail'),
    path('hotels/<int:hotel_id>/reviews/', HotelReviewListView.as_view(), name='hotel-reviews'),
    path('rooms/', RoomListView.as_view(), name='room-list'),
    path('rooms/<int:pk>/', RoomDetailView.as_view(), name='room-detail'),
    path(
        'rooms/<int:pk>/availability/',
        RoomAvailabilityView.as_view(),
        name='room-availability',
    ),
]

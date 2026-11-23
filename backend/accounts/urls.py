from django.urls import path

from . import views

app_name = 'accounts'

urlpatterns = [
    path('csrf/', views.csrf_token, name='csrf'),
    path('register/', views.RegisterView.as_view(), name='register'),
    path('login/', views.LoginView.as_view(), name='login'),
    path('me/', views.MeView.as_view(), name='me'),
    path('password/', views.PasswordChangeView.as_view(), name='password-change'),
    path('logout/', views.LogoutView.as_view(), name='logout'),
]
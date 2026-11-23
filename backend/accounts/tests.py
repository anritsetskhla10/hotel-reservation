from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.db import IntegrityError
from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

User = get_user_model()


class AuthAPITests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.user_password = 'StrongPass!2026'
        cls.user = User.objects.create_user(
            username='giorgi',
            email='giorgi@example.com',
            phone='+995555112233',
            first_name='გიორგი',
            last_name='ბერიძე',
            password=cls.user_password,
        )
        cls.staff_user = User.objects.create_user(
            username='adminuser',
            email='admin@example.com',
            phone='+995555000000',
            first_name='ადმინ',
            last_name='მომხმარებელი',
            password=cls.user_password,
            is_staff=True,
        )

    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.csrf_url = reverse('accounts:csrf')
        self.register_url = reverse('accounts:register')
        self.login_url = reverse('accounts:login')
        self.me_url = reverse('accounts:me')
        self.logout_url = reverse('accounts:logout')

    def _valid_registration_payload(self, **overrides):
        payload = {
            'first_name': 'ნინო',
            'last_name': 'კაპანაძე',
            'username': 'nino_k',
            'email': 'Nino@Example.com',
            'phone': '+995599123456',
            'password': self.user_password,
            'password_confirm': self.user_password,
        }
        payload.update(overrides)
        return payload

    # CSRF ტოკენის მიღება და შემოწმება
    def test_csrf_endpoint_returns_token_and_sets_cookie(self):
        response = self.client.get(self.csrf_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('csrfToken', response.json())
        self.assertIn('csrftoken', response.cookies)

    def test_register_and_login_enforce_csrf(self):
        csrf_client = APIClient(enforce_csrf_checks=True)

        no_csrf_register = csrf_client.post(
            self.register_url,
            self._valid_registration_payload(),
            format='json',
        )
        self.assertEqual(no_csrf_register.status_code, status.HTTP_403_FORBIDDEN)

        csrf_response = csrf_client.get(self.csrf_url)
        token = csrf_response.json()['csrfToken']

        with_csrf_login = csrf_client.post(
            self.login_url,
            {'username': self.user.username, 'password': self.user_password},
            format='json',
            HTTP_X_CSRFTOKEN=token,
        )
        self.assertEqual(with_csrf_login.status_code, status.HTTP_200_OK)

    # რეგისტრაცია
    def test_register_creates_site_user_with_lowercased_email(self):
        response = self.client.post(
            self.register_url,
            self._valid_registration_payload(),
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        created = User.objects.get(username='nino_k')
        self.assertEqual(created.email, 'nino@example.com')
        self.assertEqual(created.phone, '+995599123456')
        self.assertFalse(created.is_staff)
        self.assertTrue(created.check_password(self.user_password))

    def test_register_rejects_mismatched_passwords(self):
        response = self.client.post(
            self.register_url,
            self._valid_registration_payload(password_confirm='Different!2026'),
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('password_confirm', response.json())

    def test_register_rejects_weak_password(self):
        response = self.client.post(
            self.register_url,
            self._valid_registration_payload(password='12345678', password_confirm='12345678'),
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('password', response.json())

    def test_register_rejects_duplicate_email_case_insensitively(self):
        response = self.client.post(
            self.register_url,
            self._valid_registration_payload(email='GIORGI@EXAMPLE.COM'),
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('email', response.json())

    def test_register_rejects_duplicate_username(self):
        response = self.client.post(
            self.register_url,
            self._valid_registration_payload(username='giorgi'),
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('username', response.json())

    def test_register_requires_first_and_last_name(self):
        response = self.client.post(
            self.register_url,
            self._valid_registration_payload(first_name='', last_name=''),
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        body = response.json()
        self.assertIn('first_name', body)
        self.assertIn('last_name', body)

    # შესვლა, პროფილი და გამოსვლა
    def test_login_and_me_and_logout_flow(self):
        login_response = self.client.post(
            self.login_url,
            {'username': self.user.username, 'password': self.user_password},
            format='json',
        )
        self.assertEqual(login_response.status_code, status.HTTP_200_OK)
        self.assertEqual(login_response.json()['username'], self.user.username)
        self.assertIn('csrfToken', login_response.json())

        me_response = self.client.get(self.me_url)
        self.assertEqual(me_response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            me_response.json(),
            {
                'id': self.user.pk,
                'username': self.user.username,
                'first_name': self.user.first_name,
                'last_name': self.user.last_name,
                'email': self.user.email,
                'phone': self.user.phone,
            },
        )

        logout_response = self.client.post(self.logout_url)
        self.assertEqual(logout_response.status_code, status.HTTP_204_NO_CONTENT)

        after_logout = self.client.get(self.me_url)
        self.assertEqual(after_logout.status_code, status.HTTP_403_FORBIDDEN)

    def test_login_rejects_invalid_credentials(self):
        response = self.client.post(
            self.login_url,
            {'username': self.user.username, 'password': 'WrongPassword!1'},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('detail', response.json())

    def test_login_blocks_staff_accounts_from_site_api(self):
        response = self.client.post(
            self.login_url,
            {'username': self.staff_user.username, 'password': self.user_password},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(response.json()['code'], 'admin_only')

    def test_me_blocks_anonymous_and_staff_sessions(self):
        anon_response = self.client.get(self.me_url)
        self.assertEqual(anon_response.status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_login(self.staff_user)
        staff_response = self.client.get(self.me_url)
        self.assertEqual(staff_response.status_code, status.HTTP_403_FORBIDDEN)

    def test_database_enforces_case_insensitive_unique_email(self):
        with self.assertRaises(IntegrityError):
            User.objects.create_user(
                username='another_user',
                email='GIORGI@EXAMPLE.COM',
                phone='+995555999999',
                password=self.user_password,
            )

    def test_register_and_login_rate_limits_return_429(self):
        for idx in range(5):
            response = self.client.post(
                self.register_url,
                self._valid_registration_payload(
                    username=f'rateuser_{idx}',
                    email=f'rate_{idx}@example.com',
                ),
                format='json',
            )
            self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        throttled = self.client.post(
            self.register_url,
            self._valid_registration_payload(
                username='rateuser_over',
                email='rate_over@example.com',
            ),
            format='json',
        )
        self.assertEqual(throttled.status_code, status.HTTP_429_TOO_MANY_REQUESTS)

    def test_profile_update_and_duplicate_email_validation(self):
        other = User.objects.create_user(
            username='other_profile',
            email='other@example.com',
            phone='+995555888888',
            password=self.user_password,
        )
        self.client.force_login(self.user)

        updated = self.client.patch(
            self.me_url,
            {
                'first_name': 'გიო',
                'last_name': 'ბერიძე',
                'email': 'Updated@Example.com',
                'phone': '+995599000111',
            },
            format='json',
        )
        self.assertEqual(updated.status_code, status.HTTP_200_OK)
        self.assertEqual(updated.json()['email'], 'updated@example.com')
        self.assertEqual(updated.json()['first_name'], 'გიო')

        duplicate = self.client.patch(
            self.me_url,
            {'email': other.email.upper()},
            format='json',
        )
        self.assertEqual(duplicate.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('email', duplicate.json())

    def test_password_change_keeps_session_active_and_validates_current(self):
        password_url = reverse('accounts:password-change')
        self.client.force_login(self.user)

        wrong_current = self.client.post(
            password_url,
            {
                'current_password': 'WrongPassword!1',
                'new_password': 'NewStrongPass!2026',
                'new_password_confirm': 'NewStrongPass!2026',
            },
            format='json',
        )
        self.assertEqual(wrong_current.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('current_password', wrong_current.json())

        changed = self.client.post(
            password_url,
            {
                'current_password': self.user_password,
                'new_password': 'NewStrongPass!2026',
                'new_password_confirm': 'NewStrongPass!2026',
            },
            format='json',
        )
        self.assertEqual(changed.status_code, status.HTTP_200_OK)

        # სესია აქტიური რჩება და ახალი პაროლი მუშაობს
        self.assertEqual(self.client.get(self.me_url).status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password('NewStrongPass!2026'))

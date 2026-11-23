from django.contrib.auth.models import AbstractUser
from django.db import models
from django.db.models.functions import Lower


class User(AbstractUser):
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=20)

    REQUIRED_FIELDS = ['email', 'phone']

    class Meta(AbstractUser.Meta):
        constraints = [
            models.UniqueConstraint(
                Lower('email'),
                name='unique_user_email_ci',
            ),
        ]
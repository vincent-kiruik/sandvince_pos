from django.contrib.auth.models import AbstractUser
from django.db import models 

class CustomUser(AbstractUser):
    ROLE_CHOICES =[
        ('admin','Admin'),
        ('manager', 'Manager'),
        ('cashier', 'Cashier')
    ]

    email = models.EmailField(unique=True)
    role = models.CharField(max_length=20, choices= ROLE_CHOICES, default='cashier')
    is_active = models.BooleanField(default=True)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['username', 'role']

    def __str__(self):
        return f'{self.email} ({self.role})'

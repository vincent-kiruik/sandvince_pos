from django.db import models
from apps.users.models import CustomUser
from apps.products.models import ProductVariant


class Sale(models.Model):
    PAYMENT_CHOICES = [
        ('cash',   'Cash'),
        ('mpesa',  'M-Pesa'),
        ('equity', 'Equity Till'),
    ]
    STATUS_CHOICES = [
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]

    cashier         = models.ForeignKey(
        CustomUser,
        on_delete=models.SET_NULL,
        null=True,
        related_name='sales'
    )
    payment_method  = models.CharField(max_length=20, choices=PAYMENT_CHOICES)
    amount_tendered = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    change_given    = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    transaction_ref = models.CharField(max_length=100, blank=True, null=True)
    total_amount    = models.DecimalField(max_digits=12, decimal_places=2)
    status          = models.CharField(max_length=20, choices=STATUS_CHOICES, default='completed')
    created_at      = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'Sale #{self.id} - KES {self.total_amount} ({self.payment_method})'


class SaleItem(models.Model):
    sale       = models.ForeignKey(
        Sale,
        on_delete=models.CASCADE,
        related_name='items'
    )
    variant    = models.ForeignKey(
        ProductVariant,
        on_delete=models.RESTRICT,
        related_name='sale_items'
    )
    quantity   = models.PositiveIntegerField()
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)

    class Meta:
        ordering = ['id']

    def __str__(self):
        return f'{self.variant} x {self.quantity}'

    @property
    def subtotal(self):
        return self.quantity * self.unit_price
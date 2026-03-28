from django.db import models
from apps.users.models import CustomUser
from apps.products.models import ProductVariant


class Sale(models.Model):
    PAYMENT_CHOICES = [
        ('cash',   'Cash'),
        ('mpesa',  'M-Pesa'),
        ('equity', 'Equity Till'),
        ('credit', 'Credit'),
    ]
    STATUS_CHOICES = [
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]

    cashier         = models.ForeignKey(
        CustomUser, on_delete=models.SET_NULL,
        null=True, related_name='sales'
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
    sale       = models.ForeignKey(Sale, on_delete=models.CASCADE, related_name='items')
    variant    = models.ForeignKey(ProductVariant, on_delete=models.RESTRICT, related_name='sale_items')
    quantity   = models.PositiveIntegerField()
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)

    class Meta:
        ordering = ['id']

    def __str__(self):
        return f'{self.variant} x {self.quantity}'

    @property
    def subtotal(self):
        return self.quantity * self.unit_price


class Credit(models.Model):
    STATUS_CHOICES = [
        ('unpaid',          'Unpaid'),
        ('partial',         'Partially Paid'),
        ('paid',            'Fully Paid'),
        ('overdue',         'Overdue'),
    ]

    sale            = models.OneToOneField(
        Sale, on_delete=models.CASCADE, related_name='credit'
    )
    buyer_name      = models.CharField(max_length=150)
    buyer_phone     = models.CharField(max_length=20)
    buyer_id_number = models.CharField(max_length=50, blank=True, null=True)
    pledged_date    = models.DateField()
    total_amount    = models.DecimalField(max_digits=12, decimal_places=2)
    amount_paid     = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    status          = models.CharField(max_length=20, choices=STATUS_CHOICES, default='unpaid')
    notes           = models.TextField(blank=True, null=True)
    created_at      = models.DateTimeField(auto_now_add=True)
    updated_at      = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['pledged_date']

    def __str__(self):
        return f'Credit #{self.id} - {self.buyer_name} - KES {self.total_amount}'

    @property
    def balance(self):
        return self.total_amount - self.amount_paid

    @property
    def is_overdue(self):
        from django.utils import timezone
        return (
            self.status not in ('paid',)
            and self.pledged_date < timezone.localdate()
        )

    def update_status(self):
        from django.utils import timezone
        if self.amount_paid >= self.total_amount:
            self.status = 'paid'
        elif self.amount_paid > 0:
            self.status = 'partial'
        elif self.pledged_date < timezone.localdate():
            self.status = 'overdue'
        else:
            self.status = 'unpaid'
        self.save()


class CreditPayment(models.Model):
    PAYMENT_METHOD_CHOICES = [
        ('cash',   'Cash'),
        ('mpesa',  'M-Pesa'),
        ('equity', 'Equity Till'),
    ]

    credit         = models.ForeignKey(
        Credit, on_delete=models.CASCADE, related_name='payments'
    )
    amount         = models.DecimalField(max_digits=12, decimal_places=2)
    payment_method = models.CharField(max_length=20, choices=PAYMENT_METHOD_CHOICES)
    transaction_ref = models.CharField(max_length=100, blank=True, null=True)
    received_by    = models.ForeignKey(
        CustomUser, on_delete=models.SET_NULL,
        null=True, related_name='credit_payments'
    )
    notes          = models.TextField(blank=True, null=True)
    created_at     = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'Payment of KES {self.amount} for Credit #{self.credit.id}'
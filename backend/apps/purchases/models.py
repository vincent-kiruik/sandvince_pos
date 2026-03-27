from django.db import models
from apps.users.models import CustomUser
from apps.products.models import ProductVariant


class Purchase(models.Model):
    recorded_by = models.ForeignKey(
        CustomUser, on_delete=models.SET_NULL,
        null=True, related_name='purchases'
    )
    notes      = models.TextField(blank=True, null=True)
    total_cost = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'Purchase #{self.id} - KES {self.total_cost}'


class PurchaseItem(models.Model):
    purchase  = models.ForeignKey(Purchase, on_delete=models.CASCADE, related_name='items')
    variant   = models.ForeignKey(ProductVariant, on_delete=models.RESTRICT, related_name='purchase_items')
    quantity  = models.PositiveIntegerField()
    unit_cost = models.DecimalField(max_digits=10, decimal_places=2)

    class Meta:
        ordering = ['id']

    def __str__(self):
        return f'{self.variant} x {self.quantity}'

    @property
    def subtotal(self):
        return self.quantity * self.unit_cost
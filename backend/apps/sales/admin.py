from django.contrib import admin
from .models import Sale, SaleItem


class SaleItemInline(admin.TabularInline):
    model  = SaleItem
    extra  = 0
    fields = ['variant', 'quantity', 'unit_price']
    readonly_fields = ['unit_price']


@admin.register(Sale)
class SaleAdmin(admin.ModelAdmin):
    list_display  = ['id', 'cashier', 'payment_method', 'total_amount', 'status', 'created_at']
    list_filter   = ['payment_method', 'status', 'created_at']
    search_fields = ['cashier__username', 'transaction_ref']
    readonly_fields = ['total_amount', 'change_given']
    inlines       = [SaleItemInline]
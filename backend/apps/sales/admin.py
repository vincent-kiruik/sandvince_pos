from django.contrib import admin
from .models import Sale, SaleItem, Credit, CreditPayment


class SaleItemInline(admin.TabularInline):
    model       = SaleItem
    extra       = 0
    fields      = ['variant', 'quantity', 'unit_price']
    readonly_fields = ['unit_price']


@admin.register(Sale)
class SaleAdmin(admin.ModelAdmin):
    list_display  = ['id', 'cashier', 'payment_method', 'total_amount', 'status', 'created_at']
    list_filter   = ['payment_method', 'status', 'created_at']
    search_fields = ['cashier__username', 'transaction_ref']
    readonly_fields = ['total_amount', 'change_given']
    inlines       = [SaleItemInline]


class CreditPaymentInline(admin.TabularInline):
    model  = CreditPayment
    extra  = 0
    fields = ['amount', 'payment_method', 'transaction_ref', 'received_by']


@admin.register(Credit)
class CreditAdmin(admin.ModelAdmin):
    list_display  = ['id', 'buyer_name', 'buyer_phone', 'total_amount', 'amount_paid', 'status', 'pledged_date']
    list_filter   = ['status']
    search_fields = ['buyer_name', 'buyer_phone']
    inlines       = [CreditPaymentInline]
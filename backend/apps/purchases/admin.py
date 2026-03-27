from django.contrib import admin
from .models import Purchase, PurchaseItem


class PurchaseItemInline(admin.TabularInline):
    model  = PurchaseItem
    extra  = 1
    fields = ['variant', 'quantity', 'unit_cost']


@admin.register(Purchase)
class PurchaseAdmin(admin.ModelAdmin):
    list_display  = ['id', 'recorded_by', 'total_cost', 'created_at']
    list_filter   = ['created_at']
    search_fields = ['recorded_by__username']
    inlines       = [PurchaseItemInline]
from django.contrib import admin
from .models import Category, Product, ProductVariant


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display  = ['name', 'type']
    list_filter   = ['type']
    search_fields = ['name']


class ProductVariantInline(admin.TabularInline):
    model  = ProductVariant
    extra  = 1
    fields = ['size', 'color', 'sku', 'stock_qty']


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display  = ['name', 'category', 'gender', 'selling_price', 'total_stock', 'is_active']
    list_filter   = ['category', 'gender', 'is_active']
    search_fields = ['name']
    inlines       = [ProductVariantInline]
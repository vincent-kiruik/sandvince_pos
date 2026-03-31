from django.urls import path
from .views import (
    CategoryListCreateView,
    CategoryDetailView,
    ProductListCreateView,
    ProductDetailView,
    VariantListCreateView,
    VariantDetailView,
    ProductImportView,
)

urlpatterns = [
    # Categories
    path('categories/',        CategoryListCreateView.as_view(), name='category_list_create'),
    path('categories/<int:pk>/', CategoryDetailView.as_view(),  name='category_detail'),

    # Products
    path('',                   ProductListCreateView.as_view(), name='product_list_create'),
    path('<int:pk>/',          ProductDetailView.as_view(),     name='product_detail'),

    # Variants
    path('<int:product_id>/variants/',          VariantListCreateView.as_view(), name='variant_list_create'),
    path('<int:product_id>/variants/<int:pk>/', VariantDetailView.as_view(),     name='variant_detail'),
    path('import/', ProductImportView.as_view(), name  = 'product_import'),
]
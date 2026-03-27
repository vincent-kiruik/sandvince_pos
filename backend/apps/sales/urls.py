from django.urls import path
from .views import SaleListCreateView, SaleDetailView, CancelSaleView

urlpatterns = [
    path('',              SaleListCreateView.as_view(), name='sale_list_create'),
    path('<int:pk>/',     SaleDetailView.as_view(),     name='sale_detail'),
    path('<int:pk>/cancel/', CancelSaleView.as_view(),  name='cancel_sale'),
]
from django.urls import path
from .views import (
    SaleListCreateView, SaleDetailView, CancelSaleView,
    CreditListView, CreditDetailView,
    RecordCreditPaymentView, CreditSummaryView,
)

urlpatterns = [
    path('',                    SaleListCreateView.as_view(),    name='sale_list_create'),
    path('<int:pk>/',           SaleDetailView.as_view(),        name='sale_detail'),
    path('<int:pk>/cancel/',    CancelSaleView.as_view(),        name='cancel_sale'),

    path('credits/',            CreditListView.as_view(),        name='credit_list'),
    path('credits/summary/',    CreditSummaryView.as_view(),     name='credit_summary'),
    path('credits/<int:pk>/',   CreditDetailView.as_view(),      name='credit_detail'),
    path('credits/<int:pk>/pay/', RecordCreditPaymentView.as_view(), name='credit_pay'),
]
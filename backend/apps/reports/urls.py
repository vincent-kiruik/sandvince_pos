from django.urls import path
from .views import (
    DashboardSummaryView,
    SalesReportView,
    TopSellingProductsView,
    StockReportView,
    ProfitReportView,
)

urlpatterns = [
    path('dashboard/',     DashboardSummaryView.as_view(),    name='dashboard_summary'),
    path('sales/',         SalesReportView.as_view(),         name='sales_report'),
    path('top-products/',  TopSellingProductsView.as_view(),  name='top_products'),
    path('stock/',         StockReportView.as_view(),         name='stock_report'),
    path('profit/',        ProfitReportView.as_view(),        name='profit_report'),
]
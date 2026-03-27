from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.db.models import Sum, Count, F, DecimalField
from django.db.models.functions import TruncDate, TruncMonth
from django.utils import timezone
from datetime import timedelta

from apps.sales.models import Sale, SaleItem
from apps.products.models import Product, ProductVariant
from apps.purchases.models import Purchase
from apps.users.permissions import IsAdminOrManager, IsCashierOrAbove


class DashboardSummaryView(APIView):
    """Quick stats for the dashboard — today's sales, stock alerts, totals."""
    permission_classes = [IsCashierOrAbove]

    def get(self, request):
        today = timezone.localdate()

        # Today's sales
        today_sales = Sale.objects.filter(
            created_at__date=today,
            status='completed'
        )
        today_revenue  = today_sales.aggregate(
            total=Sum('total_amount')
        )['total'] or 0
        today_count    = today_sales.count()

        # This month's sales
        month_sales = Sale.objects.filter(
            created_at__year=today.year,
            created_at__month=today.month,
            status='completed'
        )
        month_revenue = month_sales.aggregate(
            total=Sum('total_amount')
        )['total'] or 0

        # Payment method breakdown for today
        payment_breakdown = today_sales.values('payment_method').annotate(
            count=Count('id'),
            total=Sum('total_amount')
        ).order_by('payment_method')

        # Low stock products
        all_products   = Product.objects.filter(is_active=True).prefetch_related('variants')
        low_stock_list = []
        for product in all_products:
            if product.is_low_stock:
                low_stock_list.append({
                    'id':            product.id,
                    'name':          product.name,
                    'total_stock':   product.total_stock,
                    'reorder_level': product.reorder_level,
                })

        return Response({
            'today': {
                'date':          str(today),
                'revenue':       today_revenue,
                'transactions':  today_count,
            },
            'this_month': {
                'revenue': month_revenue,
            },
            'payment_breakdown': list(payment_breakdown),
            'low_stock_count':   len(low_stock_list),
            'low_stock_items':   low_stock_list,
        })


class SalesReportView(APIView):
    """Daily or monthly sales report with optional date range filter."""
    permission_classes = [IsAdminOrManager]

    def get(self, request):
        period    = request.query_params.get('period', 'daily')
        date_from = request.query_params.get('from')
        date_to   = request.query_params.get('to')

        sales = Sale.objects.filter(status='completed')

        # Default range — last 30 days if no dates provided
        if not date_from and not date_to:
            date_from = str(timezone.localdate() - timedelta(days=30))

        if date_from:
            sales = sales.filter(created_at__date__gte=date_from)
        if date_to:
            sales = sales.filter(created_at__date__lte=date_to)

        if period == 'monthly':
            report = sales.annotate(
                period=TruncMonth('created_at')
            ).values('period').annotate(
                revenue=Sum('total_amount'),
                transactions=Count('id'),
            ).order_by('period')
        else:
            report = sales.annotate(
                period=TruncDate('created_at')
            ).values('period').annotate(
                revenue=Sum('total_amount'),
                transactions=Count('id'),
            ).order_by('period')

        # Payment method totals for the period
        payment_totals = sales.values('payment_method').annotate(
            total=Sum('total_amount'),
            count=Count('id'),
        ).order_by('payment_method')

        return Response({
            'period':         period,
            'date_from':      date_from,
            'date_to':        date_to,
            'report':         list(report),
            'payment_totals': list(payment_totals),
            'grand_total':    sales.aggregate(
                total=Sum('total_amount')
            )['total'] or 0,
        })


class TopSellingProductsView(APIView):
    """Top selling products by quantity and revenue."""
    permission_classes = [IsAdminOrManager]

    def get(self, request):
        date_from = request.query_params.get('from')
        date_to   = request.query_params.get('to')
        limit     = int(request.query_params.get('limit', 10))

        items = SaleItem.objects.filter(sale__status='completed')

        if date_from:
            items = items.filter(sale__created_at__date__gte=date_from)
        if date_to:
            items = items.filter(sale__created_at__date__lte=date_to)

        top_products = items.values(
            product_id   = F('variant__product__id'),
            product_name = F('variant__product__name'),
        ).annotate(
            total_qty     = Sum('quantity'),
            total_revenue = Sum(
                F('quantity') * F('unit_price'),
                output_field=DecimalField()
            ),
        ).order_by('-total_qty')[:limit]

        return Response({
            'date_from':    date_from,
            'date_to':      date_to,
            'top_products': list(top_products),
        })


class StockReportView(APIView):
    """Full stock valuation report."""
    permission_classes = [IsAdminOrManager]

    def get(self, request):
        category_id = request.query_params.get('category')
        low_stock   = request.query_params.get('low_stock')

        products = Product.objects.filter(
            is_active=True
        ).select_related('category').prefetch_related('variants')

        if category_id:
            products = products.filter(category_id=category_id)

        report        = []
        total_value   = 0
        total_selling = 0

        for product in products:
            stock = product.total_stock
            if low_stock == 'true' and not product.is_low_stock:
                continue

            cost_value    = float(product.cost_price) * stock
            selling_value = float(product.selling_price) * stock
            total_value   += cost_value
            total_selling += selling_value

            # Variant breakdown
            variants = []
            for v in product.variants.all():
                variants.append({
                    'id':        v.id,
                    'size':      v.size,
                    'color':     v.color,
                    'stock_qty': v.stock_qty,
                })

            report.append({
                'id':              product.id,
                'name':            product.name,
                'category':        product.category.name if product.category else None,
                'gender':          product.gender,
                'cost_price':      str(product.cost_price),
                'selling_price':   str(product.selling_price),
                'reorder_level':   product.reorder_level,
                'total_stock':     stock,
                'is_low_stock':    product.is_low_stock,
                'stock_cost_value':    round(cost_value, 2),
                'stock_selling_value': round(selling_value, 2),
                'variants':        variants,
            })

        return Response({
            'total_products':           len(report),
            'total_stock_cost_value':   round(total_value, 2),
            'total_stock_selling_value': round(total_selling, 2),
            'potential_profit':         round(total_selling - total_value, 2),
            'products':                 report,
        })


class ProfitReportView(APIView):
    """Gross profit report — revenue minus cost of goods sold."""
    permission_classes = [IsAdminOrManager]

    def get(self, request):
        date_from = request.query_params.get('from')
        date_to   = request.query_params.get('to')

        items = SaleItem.objects.filter(
            sale__status='completed'
        ).select_related('variant__product')

        if date_from:
            items = items.filter(sale__created_at__date__gte=date_from)
        if date_to:
            items = items.filter(sale__created_at__date__lte=date_to)

        total_revenue = 0
        total_cost    = 0

        for item in items:
            revenue       = float(item.unit_price) * item.quantity
            cost          = float(item.variant.product.cost_price) * item.quantity
            total_revenue += revenue
            total_cost    += cost

        gross_profit  = total_revenue - total_cost
        profit_margin = (gross_profit / total_revenue * 100) if total_revenue > 0 else 0

        return Response({
            'date_from':      date_from,
            'date_to':        date_to,
            'total_revenue':  round(total_revenue, 2),
            'total_cost':     round(total_cost, 2),
            'gross_profit':   round(gross_profit, 2),
            'profit_margin':  round(profit_margin, 2),
        })
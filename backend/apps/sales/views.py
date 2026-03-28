from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.utils import timezone

from .models import Sale, Credit
from .serializers import (
    CreateSaleSerializer, SaleSerializer,
    CancelSaleSerializer, CreditSerializer,
    RecordCreditPaymentSerializer, CreditPaymentSerializer,
)
from apps.users.permissions import IsAdminOrManager, IsCashierOrAbove


class SaleListCreateView(APIView):
    def get_permissions(self):
        if self.request.method == 'GET':
            return [IsAdminOrManager()]
        return [IsCashierOrAbove()]

    def get(self, request):
        sales = Sale.objects.all().select_related('cashier').prefetch_related(
            'items__variant__product', 'credit'
        )
        date_from      = request.query_params.get('from')
        date_to        = request.query_params.get('to')
        payment_method = request.query_params.get('payment_method')
        cashier_id     = request.query_params.get('cashier')

        if date_from:      sales = sales.filter(created_at__date__gte=date_from)
        if date_to:        sales = sales.filter(created_at__date__lte=date_to)
        if payment_method: sales = sales.filter(payment_method=payment_method)
        if cashier_id:     sales = sales.filter(cashier_id=cashier_id)

        return Response(SaleSerializer(sales, many=True).data)

    def post(self, request):
        serializer = CreateSaleSerializer(
            data=request.data, context={'request': request}
        )
        if serializer.is_valid():
            sale = serializer.save()
            return Response(
                SaleSerializer(sale).data,
                status=status.HTTP_201_CREATED
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class SaleDetailView(APIView):
    def get_permissions(self):
        if self.request.method == 'GET':
            return [IsCashierOrAbove()]
        return [IsAdminOrManager()]

    def get_object(self, pk):
        try:
            return Sale.objects.select_related('cashier').prefetch_related(
                'items__variant__product', 'credit__payments'
            ).get(pk=pk)
        except Sale.DoesNotExist:
            return None

    def get(self, request, pk):
        sale = self.get_object(pk)
        if not sale:
            return Response({'error': 'Sale not found.'}, status=status.HTTP_404_NOT_FOUND)
        return Response(SaleSerializer(sale).data)


class CancelSaleView(APIView):
    permission_classes = [IsAdminOrManager]

    def post(self, request, pk):
        try:
            sale = Sale.objects.prefetch_related('items__variant').get(pk=pk)
        except Sale.DoesNotExist:
            return Response({'error': 'Sale not found.'}, status=status.HTTP_404_NOT_FOUND)

        serializer = CancelSaleSerializer()
        try:
            serializer.update(sale, {})
            return Response(
                {'message': f'Sale #{pk} cancelled and stock restored.'},
                status=status.HTTP_200_OK
            )
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)


# ─── Credit views ──────────────────────────────────────────────

class CreditListView(APIView):
    permission_classes = [IsCashierOrAbove]

    def get(self, request):
        credits = Credit.objects.all().select_related(
            'sale__cashier'
        ).prefetch_related('payments')

        status_filter = request.query_params.get('status')
        date_from     = request.query_params.get('from')
        date_to       = request.query_params.get('to')
        search        = request.query_params.get('search')

        if status_filter: credits = credits.filter(status=status_filter)
        if date_from:     credits = credits.filter(pledged_date__gte=date_from)
        if date_to:       credits = credits.filter(pledged_date__lte=date_to)
        if search:
            credits = credits.filter(buyer_name__icontains=search)

        # Auto-update overdue status
        today = timezone.localdate()
        for c in credits:
            if c.status not in ('paid',) and c.pledged_date < today:
                if c.status != 'overdue':
                    c.status = 'overdue'
                    c.save()

        return Response(CreditSerializer(credits, many=True).data)


class CreditDetailView(APIView):
    permission_classes = [IsCashierOrAbove]

    def get_object(self, pk):
        try:
            return Credit.objects.select_related('sale').prefetch_related(
                'payments__received_by'
            ).get(pk=pk)
        except Credit.DoesNotExist:
            return None

    def get(self, request, pk):
        credit = self.get_object(pk)
        if not credit:
            return Response({'error': 'Credit not found.'}, status=status.HTTP_404_NOT_FOUND)
        return Response(CreditSerializer(credit).data)

    def put(self, request, pk):
        credit = self.get_object(pk)
        if not credit:
            return Response({'error': 'Credit not found.'}, status=status.HTTP_404_NOT_FOUND)
        serializer = CreditSerializer(credit, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class RecordCreditPaymentView(APIView):
    permission_classes = [IsCashierOrAbove]

    def post(self, request, pk):
        try:
            credit = Credit.objects.get(pk=pk)
        except Credit.DoesNotExist:
            return Response({'error': 'Credit not found.'}, status=status.HTTP_404_NOT_FOUND)

        if credit.status == 'paid':
            return Response(
                {'error': 'This credit has already been fully paid.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer = RecordCreditPaymentSerializer(
            data=request.data,
            context={'request': request, 'credit': credit}
        )
        if serializer.is_valid():
            payment = serializer.save()
            return Response(
                CreditPaymentSerializer(payment).data,
                status=status.HTTP_201_CREATED
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class CreditSummaryView(APIView):
    permission_classes = [IsAdminOrManager]

    def get(self, request):
        from django.db.models import Sum, Count
        today   = timezone.localdate()
        credits = Credit.objects.all()

        total_credit     = credits.aggregate(t=Sum('total_amount'))['t'] or 0
        total_collected  = credits.aggregate(t=Sum('amount_paid'))['t'] or 0
        total_balance    = total_credit - total_collected

        upcoming = credits.filter(
            pledged_date__gte=today,
            status__in=('unpaid', 'partial')
        ).order_by('pledged_date')[:5]

        overdue  = credits.filter(
            pledged_date__lt=today,
            status__in=('unpaid', 'partial', 'overdue')
        ).order_by('pledged_date')

        return Response({
            'summary': {
                'total_credit':    total_credit,
                'total_collected': total_collected,
                'total_balance':   total_balance,
                'count_unpaid':    credits.filter(status='unpaid').count(),
                'count_partial':   credits.filter(status='partial').count(),
                'count_overdue':   credits.filter(status='overdue').count(),
                'count_paid':      credits.filter(status='paid').count(),
            },
            'upcoming': CreditSerializer(upcoming, many=True).data,
            'overdue':  CreditSerializer(overdue,  many=True).data,
        })
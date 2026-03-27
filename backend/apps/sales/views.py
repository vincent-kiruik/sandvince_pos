from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from .models import Sale
from .serializers import CreateSaleSerializer, SaleSerializer, CancelSaleSerializer
from apps.users.permissions import IsAdminOrManager, IsCashierOrAbove


class SaleListCreateView(APIView):
    def get_permissions(self):
        if self.request.method == 'GET':
            return [IsAdminOrManager()]
        return [IsCashierOrAbove()]

    def get(self, request):
        sales = Sale.objects.all().select_related('cashier').prefetch_related(
            'items__variant__product'
        )

        # Optional filters
        date_from      = request.query_params.get('from')
        date_to        = request.query_params.get('to')
        payment_method = request.query_params.get('payment_method')
        cashier_id     = request.query_params.get('cashier')

        if date_from:
            sales = sales.filter(created_at__date__gte=date_from)
        if date_to:
            sales = sales.filter(created_at__date__lte=date_to)
        if payment_method:
            sales = sales.filter(payment_method=payment_method)
        if cashier_id:
            sales = sales.filter(cashier_id=cashier_id)

        serializer = SaleSerializer(sales, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = CreateSaleSerializer(
            data=request.data,
            context={'request': request}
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
                'items__variant__product'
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
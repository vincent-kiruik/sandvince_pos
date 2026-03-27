from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from .models import Purchase
from .serializers import CreatePurchaseSerializer, PurchaseSerializer
from apps.users.permissions import IsAdminOrManager


class PurchaseListCreateView(APIView):
    permission_classes = [IsAdminOrManager]

    def get(self, request):
        purchases = Purchase.objects.all().select_related('recorded_by').prefetch_related(
            'items__variant__product'
        )

        # Optional date filters
        date_from = request.query_params.get('from')
        date_to   = request.query_params.get('to')
        if date_from:
            purchases = purchases.filter(created_at__date__gte=date_from)
        if date_to:
            purchases = purchases.filter(created_at__date__lte=date_to)

        serializer = PurchaseSerializer(purchases, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = CreatePurchaseSerializer(
            data=request.data,
            context={'request': request}
        )
        if serializer.is_valid():
            purchase = serializer.save()
            return Response(
                PurchaseSerializer(purchase).data,
                status=status.HTTP_201_CREATED
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class PurchaseDetailView(APIView):
    permission_classes = [IsAdminOrManager]

    def get_object(self, pk):
        try:
            return Purchase.objects.select_related('recorded_by').prefetch_related(
                'items__variant__product'
            ).get(pk=pk)
        except Purchase.DoesNotExist:
            return None

    def get(self, request, pk):
        purchase = self.get_object(pk)
        if not purchase:
            return Response({'error': 'Purchase not found.'}, status=status.HTTP_404_NOT_FOUND)
        return Response(PurchaseSerializer(purchase).data)
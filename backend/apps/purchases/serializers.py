from rest_framework import serializers
from .models import Purchase, PurchaseItem
from apps.products.models import ProductVariant


class PurchaseItemInputSerializer(serializers.Serializer):
    """Validates each item line when recording a new purchase."""
    variant_id = serializers.IntegerField()
    quantity   = serializers.IntegerField(min_value=1)
    unit_cost  = serializers.DecimalField(max_digits=10, decimal_places=2)

    def validate_variant_id(self, value):
        if not ProductVariant.objects.filter(pk=value).exists():
            raise serializers.ValidationError(f'Variant with id {value} does not exist.')
        return value


class PurchaseItemSerializer(serializers.ModelSerializer):
    variant_name = serializers.SerializerMethodField()
    subtotal     = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model  = PurchaseItem
        fields = ['id', 'variant', 'variant_name', 'quantity', 'unit_cost', 'subtotal']

    def get_variant_name(self, obj):
        v = obj.variant
        parts = [v.product.name]
        if v.size:  parts.append(v.size)
        if v.color: parts.append(v.color)
        return ' - '.join(parts)


class PurchaseSerializer(serializers.ModelSerializer):
    items       = PurchaseItemSerializer(many=True, read_only=True)
    recorded_by_name = serializers.CharField(source='recorded_by.username', read_only=True)

    class Meta:
        model  = Purchase
        fields = ['id', 'recorded_by', 'recorded_by_name', 'notes', 'total_cost', 'items', 'created_at']
        read_only_fields = ['id', 'recorded_by', 'total_cost', 'created_at']


class CreatePurchaseSerializer(serializers.Serializer):
    """Handles the full purchase creation with stock update."""
    notes = serializers.CharField(required=False, allow_blank=True)
    items = PurchaseItemInputSerializer(many=True, min_length=1)

    def create(self, validated_data):
        from django.db import transaction
        user  = self.context['request'].user
        notes = validated_data.get('notes', '')
        items = validated_data['items']

        with transaction.atomic():
            # Calculate total cost
            total_cost = sum(
                item['quantity'] * item['unit_cost']
                for item in items
            )

            # Create the purchase record
            purchase = Purchase.objects.create(
                recorded_by=user,
                notes=notes,
                total_cost=total_cost,
            )

            # Create each item and update stock
            for item in items:
                variant = ProductVariant.objects.select_for_update().get(pk=item['variant_id'])

                PurchaseItem.objects.create(
                    purchase  = purchase,
                    variant   = variant,
                    quantity  = item['quantity'],
                    unit_cost = item['unit_cost'],
                )

                # Increase stock
                variant.stock_qty += item['quantity']
                variant.save()

        return purchase
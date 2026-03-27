from rest_framework import serializers
from django.db import transaction
from .models import Sale, SaleItem
from apps.products.models import ProductVariant

class SaleItemInputSerializer(serializers.Serializer):
    """Validates each item line when processing a sale."""
    variant_id = serializers.IntegerField()
    quantity   = serializers.IntegerField(min_value=1)

    def validate_variant_id(self, value):
        if not ProductVariant.objects.filter(pk=value).exists():
            raise serializers.ValidationError(f'Variant {value} does not exist.')
        return value
    
class SaleItemSerializer(serializers.ModelSerializer):
    variant_name = serializers.SerializerMethodField()
    subtotal     = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    unit_price   = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)

    class Meta:
        model  = SaleItem
        fields = ['id', 'variant', 'variant_name', 'quantity', 'unit_price', 'subtotal']

    def get_variant_name(self, obj):
        v = obj.variant
        parts = [v.product.name]
        if v.size:  parts.append(v.size)
        if v.color: parts.append(v.color)
        return ' - '.join(parts)
    
class SaleSerializer(serializers.ModelSerializer):
    items          = SaleItemSerializer(many=True, read_only=True)
    cashier_name   = serializers.CharField(source='cashier.username', read_only=True)
    payment_method_display = serializers.CharField(source='get_payment_method_display', read_only=True)

    class Meta:
        model  = Sale
        fields = [
            'id', 'cashier', 'cashier_name',
            'payment_method', 'payment_method_display',
            'amount_tendered', 'change_given',
            'transaction_ref', 'total_amount',
            'status', 'items', 'created_at',
        ]
        read_only_fields = ['id', 'cashier', 'total_amount', 'change_given', 'status', 'created_at']

class CreateSaleSerializer(serializers.Serializer):
    """Handles full checkout — validates stock, deducts inventory, records sale."""
    payment_method  = serializers.ChoiceField(choices=['cash', 'mpesa', 'equity'])
    amount_tendered = serializers.DecimalField(max_digits=12, decimal_places=2, required=False)
    transaction_ref = serializers.CharField(required=False, allow_blank=True)
    items           = SaleItemInputSerializer(many=True, min_length=1)

    def validate(self, data):
        payment = data.get('payment_method')

        # Cash requires amount tendered
        if payment == 'cash':
            if not data.get('amount_tendered'):
                raise serializers.ValidationError(
                    {'amount_tendered': 'Amount tendered is required for cash payments.'}
                )

        # Mobile payments require a transaction reference
        if payment in ('mpesa', 'equity'):
            if not data.get('transaction_ref'):
                raise serializers.ValidationError(
                    {'transaction_ref': 'Transaction reference is required for M-Pesa and Equity Till payments.'}
                )

        return data

    def create(self, validated_data):
        user            = self.context['request'].user
        payment_method  = validated_data['payment_method']
        amount_tendered = validated_data.get('amount_tendered')
        transaction_ref = validated_data.get('transaction_ref', '')
        items_data      = validated_data['items']

        with transaction.atomic():
            total_amount = 0
            resolved_items = []

            for item in items_data:
                variant = ProductVariant.objects.select_for_update().select_related(
                    'product'
                ).get(pk=item['variant_id'])

                # Check sufficient stock
                if variant.stock_qty < item['quantity']:
                    raise serializers.ValidationError({
                        'stock_error': (
                            f'Insufficient stock for {variant}. '
                            f'Available: {variant.stock_qty}, '
                            f'Requested: {item["quantity"]}.'
                        )
                    })

                unit_price    = variant.product.selling_price
                total_amount += unit_price * item['quantity']
                resolved_items.append({
                    'variant':    variant,
                    'quantity':   item['quantity'],
                    'unit_price': unit_price,
                })

            # Calculate change for cash payments
            change_given = 0
            if payment_method == 'cash' and amount_tendered:
                if amount_tendered < total_amount:
                    raise serializers.ValidationError({
                        'amount_tendered': (
                            f'Amount tendered (KES {amount_tendered}) is less '
                            f'than total (KES {total_amount}).'
                        )
                    })
                change_given = amount_tendered - total_amount

            # Create the sale record
            sale = Sale.objects.create(
                cashier         = user,
                payment_method  = payment_method,
                amount_tendered = amount_tendered,
                change_given    = change_given,
                transaction_ref = transaction_ref,
                total_amount    = total_amount,
            )

            # Create sale items and deduct stock
            for item in resolved_items:
                SaleItem.objects.create(
                    sale       = sale,
                    variant    = item['variant'],
                    quantity   = item['quantity'],
                    unit_price = item['unit_price'],
                )
                item['variant'].stock_qty -= item['quantity']
                item['variant'].save()

        return sale
    
class CancelSaleSerializer(serializers.Serializer):
    """Cancels a completed sale and restores stock."""

    def update(self, instance, validated_data):
        if instance.status == 'cancelled':
            raise serializers.ValidationError({'error': 'Sale is already cancelled.'})

        with transaction.atomic():
            # Restore stock for each item
            for item in instance.items.select_related('variant').all():
                variant = ProductVariant.objects.select_for_update().get(pk=item.variant.pk)
                variant.stock_qty += item.quantity
                variant.save()

            instance.status = 'cancelled'
            instance.save()

        return instance
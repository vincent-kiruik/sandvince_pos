from rest_framework import serializers
from django.db import transaction
from django.utils import timezone
from .models import Sale, SaleItem, Credit, CreditPayment
from apps.products.models import ProductVariant


class SaleItemInputSerializer(serializers.Serializer):
    variant_id = serializers.IntegerField()
    quantity   = serializers.IntegerField(min_value=1)
    unit_price = serializers.DecimalField(
        max_digits=10, decimal_places=2, required=False
    )

    def validate_variant_id(self, value):
        if not ProductVariant.objects.filter(pk=value).exists():
            raise serializers.ValidationError(f'Variant {value} does not exist.')
        return value


class CreditInfoSerializer(serializers.Serializer):
    buyer_name      = serializers.CharField(max_length=150)
    buyer_phone     = serializers.CharField(max_length=20)
    buyer_id_number = serializers.CharField(max_length=50, required=False, allow_blank=True)
    pledged_date    = serializers.DateField()
    notes           = serializers.CharField(required=False, allow_blank=True)

    def validate_pledged_date(self, value):
        if value <= timezone.localdate():
            raise serializers.ValidationError(
                'Pledged date must be in the future.'
            )
        return value


class SaleItemSerializer(serializers.ModelSerializer):
    variant_name = serializers.SerializerMethodField()
    subtotal     = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model  = SaleItem
        fields = ['id', 'variant', 'variant_name', 'quantity', 'unit_price', 'subtotal']

    def get_variant_name(self, obj):
        v     = obj.variant
        parts = [v.product.name]
        if v.size:  parts.append(v.size)
        if v.color: parts.append(v.color)
        return ' - '.join(parts)


class CreditPaymentSerializer(serializers.ModelSerializer):
    received_by_name = serializers.CharField(source='received_by.username', read_only=True)

    class Meta:
        model  = CreditPayment
        fields = [
            'id', 'amount', 'payment_method', 'transaction_ref',
            'received_by', 'received_by_name', 'notes', 'created_at',
        ]
        read_only_fields = ['id', 'received_by', 'created_at']


class CreditSerializer(serializers.ModelSerializer):
    payments  = CreditPaymentSerializer(many=True, read_only=True)
    balance   = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    is_overdue = serializers.BooleanField(read_only=True)
    sale_id   = serializers.IntegerField(source='sale.id', read_only=True)

    class Meta:
        model  = Credit
        fields = [
            'id', 'sale_id', 'buyer_name', 'buyer_phone', 'buyer_id_number',
            'pledged_date', 'total_amount', 'amount_paid', 'balance',
            'status', 'is_overdue', 'notes', 'payments',
            'created_at', 'updated_at',
        ]
        read_only_fields = [
            'id', 'total_amount', 'amount_paid',
            'balance', 'status', 'created_at', 'updated_at',
        ]


class SaleSerializer(serializers.ModelSerializer):
    items                  = SaleItemSerializer(many=True, read_only=True)
    cashier_name           = serializers.CharField(source='cashier.username', read_only=True)
    payment_method_display = serializers.CharField(source='get_payment_method_display', read_only=True)
    credit                 = CreditSerializer(read_only=True)

    class Meta:
        model  = Sale
        fields = [
            'id', 'cashier', 'cashier_name',
            'payment_method', 'payment_method_display',
            'amount_tendered', 'change_given',
            'transaction_ref', 'total_amount',
            'status', 'credit', 'items', 'created_at',
        ]
        read_only_fields = [
            'id', 'cashier', 'total_amount',
            'change_given', 'status', 'created_at',
        ]


class CreateSaleSerializer(serializers.Serializer):
    payment_method  = serializers.ChoiceField(choices=['cash', 'mpesa', 'equity', 'credit'])
    amount_tendered = serializers.DecimalField(max_digits=12, decimal_places=2, required=False)
    transaction_ref = serializers.CharField(required=False, allow_blank=True)
    credit_info     = CreditInfoSerializer(required=False)
    items           = SaleItemInputSerializer(many=True, min_length=1)

    def validate(self, data):
        payment = data.get('payment_method')
        if payment == 'cash' and not data.get('amount_tendered'):
            raise serializers.ValidationError(
                {'amount_tendered': 'Required for cash payments.'}
            )
        if payment in ('mpesa', 'equity') and not data.get('transaction_ref'):
            raise serializers.ValidationError(
                {'transaction_ref': 'Required for M-Pesa and Equity Till.'}
            )
        if payment == 'credit' and not data.get('credit_info'):
            raise serializers.ValidationError(
                {'credit_info': 'Buyer information is required for credit sales.'}
            )
        return data

    def create(self, validated_data):
        user            = self.context['request'].user
        payment_method  = validated_data['payment_method']
        amount_tendered = validated_data.get('amount_tendered')
        transaction_ref = validated_data.get('transaction_ref', '')
        credit_info     = validated_data.get('credit_info')
        items_data      = validated_data['items']

        with transaction.atomic():
            total_amount   = 0
            resolved_items = []

            for item in items_data:
                variant = ProductVariant.objects.select_for_update().select_related(
                    'product'
                ).get(pk=item['variant_id'])

                if variant.stock_qty < item['quantity']:
                    raise serializers.ValidationError({
                        'stock_error': (
                            f'Insufficient stock for {variant}. '
                            f'Available: {variant.stock_qty}, '
                            f'Requested: {item["quantity"]}.'
                        )
                    })

                unit_price  = item.get('unit_price') or variant.product.selling_price
                cost_price  = variant.product.cost_price
                min_allowed = cost_price* float(1.4)
                max_allowed = variant.product.selling_price

                if unit_price < min_allowed:
                    raise serializers.ValidationError({
                        'price_error': (
                            f'Price for {variant.product.name} is below minimum '
                            f'(KES {min_allowed:.2f}).'
                        )
                    })
                if unit_price > max_allowed:
                    raise serializers.ValidationError({
                        'price_error': (
                            f'Price for {variant.product.name} exceeds '
                            f'selling price (KES {max_allowed:.2f}).'
                        )
                    })

                total_amount += unit_price * item['quantity']
                resolved_items.append({
                    'variant':    variant,
                    'quantity':   item['quantity'],
                    'unit_price': unit_price,
                })

            # Change for cash
            change_given = 0
            if payment_method == 'cash' and amount_tendered:
                if amount_tendered < total_amount:
                    raise serializers.ValidationError({
                        'amount_tendered': (
                            f'Amount tendered is less than total '
                            f'(KES {total_amount:.2f}).'
                        )
                    })
                change_given = amount_tendered - total_amount

            # Create sale
            sale = Sale.objects.create(
                cashier         = user,
                payment_method  = payment_method,
                amount_tendered = amount_tendered,
                change_given    = change_given,
                transaction_ref = transaction_ref,
                total_amount    = total_amount,
            )

            # Create items and deduct stock
            for item in resolved_items:
                SaleItem.objects.create(
                    sale       = sale,
                    variant    = item['variant'],
                    quantity   = item['quantity'],
                    unit_price = item['unit_price'],
                )
                item['variant'].stock_qty -= item['quantity']
                item['variant'].save()

            # Create credit record
            if payment_method == 'credit' and credit_info:
                Credit.objects.create(
                    sale            = sale,
                    buyer_name      = credit_info['buyer_name'],
                    buyer_phone     = credit_info['buyer_phone'],
                    buyer_id_number = credit_info.get('buyer_id_number', ''),
                    pledged_date    = credit_info['pledged_date'],
                    total_amount    = total_amount,
                    notes           = credit_info.get('notes', ''),
                )

        return sale


class RecordCreditPaymentSerializer(serializers.Serializer):
    amount          = serializers.DecimalField(max_digits=12, decimal_places=2, min_value=1)
    payment_method  = serializers.ChoiceField(choices=['cash', 'mpesa', 'equity'])
    transaction_ref = serializers.CharField(required=False, allow_blank=True)
    notes           = serializers.CharField(required=False, allow_blank=True)

    def validate(self, data):
        credit = self.context['credit']
        if data['amount'] > credit.balance:
            raise serializers.ValidationError({
                'amount': (
                    f'Payment amount (KES {data["amount"]}) exceeds '
                    f'outstanding balance (KES {credit.balance}).'
                )
            })
        if data['payment_method'] in ('mpesa', 'equity') and not data.get('transaction_ref'):
            raise serializers.ValidationError(
                {'transaction_ref': 'Required for M-Pesa and Equity Till.'}
            )
        return data

    def create(self, validated_data):
        credit = self.context['credit']
        user   = self.context['request'].user

        with transaction.atomic():
            payment = CreditPayment.objects.create(
                credit          = credit,
                amount          = validated_data['amount'],
                payment_method  = validated_data['payment_method'],
                transaction_ref = validated_data.get('transaction_ref', ''),
                received_by     = user,
                notes           = validated_data.get('notes', ''),
            )
            credit.amount_paid += validated_data['amount']
            credit.update_status()

        return payment


class CancelSaleSerializer(serializers.Serializer):
    def update(self, instance, validated_data):
        if instance.status == 'cancelled':
            raise serializers.ValidationError({'error': 'Sale is already cancelled.'})

        with transaction.atomic():
            for item in instance.items.select_related('variant').all():
                variant = ProductVariant.objects.select_for_update().get(pk=item.variant.pk)
                variant.stock_qty += item.quantity
                variant.save()
            instance.status = 'cancelled'
            instance.save()

        return instance
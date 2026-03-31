from rest_framework import serializers
from .models import Category, Product, ProductVariant


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model  = Category
        fields = ['id', 'name', 'type']


class ProductVariantSerializer(serializers.ModelSerializer):
    is_low_stock = serializers.BooleanField(read_only=True)

    class Meta:
        model  = ProductVariant
        fields = ['id', 'product', 'size', 'color', 'sku', 'stock_qty', 'is_low_stock', 'created_at']
        read_only_fields = ['id', 'created_at']


class NestedVariantSerializer(serializers.ModelSerializer):
    """Used only when creating variants nested inside a product.
    Excludes product field since it is assigned automatically."""

    class Meta:
        model  = ProductVariant
        fields = ['id', 'size', 'color', 'sku', 'stock_qty']
        read_only_fields = ['id']


class ProductSerializer(serializers.ModelSerializer):
    variants      = ProductVariantSerializer(many=True, read_only=True)
    category_name = serializers.CharField(source='category.name', read_only=True)
    total_stock   = serializers.IntegerField(read_only=True)
    is_low_stock  = serializers.BooleanField(read_only=True)
    image_url = serializers.SerializerMethodField()

    class Meta:
        model  = Product
        fields = [
            'id', 'name', 'category', 'category_name', 'gender',
            'cost_price', 'selling_price', 'reorder_level',
            'is_active', 'total_stock', 'is_low_stock',
            'variants', 'created_at','image','image_url',
        ]
        read_only_fields = ['id', 'created_at']

        def get_image_url(self,obj):
            if obj.image:
                request = self.context.get('request')
                if request:
                    return request.build_absolute_uri(obj.image.url)
                return obj.image.url
            return None


class CreateProductSerializer(serializers.ModelSerializer):
    """Used when creating a product.
    Accepts variants as nested input without requiring product id."""
    variants = NestedVariantSerializer(many=True, required=False)
    image = serializers.ImageField(required=False, allow_null = True)

    class Meta:
        model  = Product
        fields = [
            'name', 'category', 'gender',
            'cost_price', 'selling_price',
            'reorder_level', 'variants','image',
        ]

    def create(self, validated_data):
        variants_data = validated_data.pop('variants', [])
        product = Product.objects.create(**validated_data)

        if variants_data:
            for v in variants_data:
                ProductVariant.objects.create(product=product, **v)
        else:
            # Home textiles — auto create one default variant
            ProductVariant.objects.create(product=product)

        return product

    def update(self, instance, validated_data):
        validated_data.pop('variants', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        return instance
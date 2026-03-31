import csv
import io
from decimal import Decimal, InvalidOperation

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser

from .models import Category, Product, ProductVariant
from .serializers import (
    CategorySerializer,
    ProductSerializer,
    CreateProductSerializer,
    ProductVariantSerializer,
)
from apps.users.permissions import IsAdminOrManager, IsCashierOrAbove


# ─── Categories ───────────────────────────────────────────────

class CategoryListCreateView(APIView):
    def get_permissions(self):
        if self.request.method == 'GET':
            return [IsCashierOrAbove()]
        return [IsAdminOrManager()]

    def get(self, request):
        categories = Category.objects.all()
        return Response(CategorySerializer(categories, many=True).data)

    def post(self, request):
        serializer = CategorySerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class CategoryDetailView(APIView):
    permission_classes = [IsAdminOrManager]

    def get_object(self, pk):
        try:
            return Category.objects.get(pk=pk)
        except Category.DoesNotExist:
            return None

    def put(self, request, pk):
        category = self.get_object(pk)
        if not category:
            return Response({'error': 'Category not found.'}, status=status.HTTP_404_NOT_FOUND)
        serializer = CategorySerializer(category, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        category = self.get_object(pk)
        if not category:
            return Response({'error': 'Category not found.'}, status=status.HTTP_404_NOT_FOUND)
        category.delete()
        return Response({'message': 'Category deleted.'})


# ─── Products ─────────────────────────────────────────────────

class ProductListCreateView(APIView):
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_permissions(self):
        if self.request.method == 'GET':
            return [IsCashierOrAbove()]
        return [IsAdminOrManager()]

    def get(self, request):
        products = Product.objects.filter(
            is_active=True
        ).select_related('category').prefetch_related('variants')

        category_id  = request.query_params.get('category')
        gender       = request.query_params.get('gender')
        low_stock    = request.query_params.get('low_stock')
        search       = request.query_params.get('search')

        if category_id: products = products.filter(category_id=category_id)
        if gender:      products = products.filter(gender=gender)
        if search:      products = products.filter(name__icontains=search)
        if low_stock == 'true':
            low_ids  = [p.id for p in products if p.is_low_stock]
            products = products.filter(id__in=low_ids)

        serializer = ProductSerializer(
            products, many=True, context={'request': request}
        )
        return Response(serializer.data)

    def post(self, request):
        # Handle variants sent as JSON string in multipart form
        # Safer way - don't deepcopy when files are involved
        if request.method == 'POST' or request.method == 'PATCH':
            data = request.data.dict() if hasattr(request.data, 'dict') else dict(request.data)
        else:
            data = request.data.copy()
        import json
        if 'variants' in data and isinstance(data['variants'], str):
            try:
                data.setlist('variants', json.loads(data['variants']))
            except Exception:
                pass

        serializer = CreateProductSerializer(data=data)
        if serializer.is_valid():
            product = serializer.save()
            return Response(
                ProductSerializer(product, context={'request': request}).data,
                status=status.HTTP_201_CREATED
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ProductDetailView(APIView):
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_permissions(self):
        if self.request.method == 'GET':
            return [IsCashierOrAbove()]
        return [IsAdminOrManager()]

    def get_object(self, pk):
        try:
            return Product.objects.select_related('category').prefetch_related(
                'variants'
            ).get(pk=pk)
        except Product.DoesNotExist:
            return None

    def get(self, request, pk):
        product = self.get_object(pk)
        if not product:
            return Response({'error': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        return Response(
            ProductSerializer(product, context={'request': request}).data
        )

    def put(self, request, pk):
        product = self.get_object(pk)
        if not product:
            return Response({'error': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        serializer = CreateProductSerializer(product, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(
                ProductSerializer(product, context={'request': request}).data
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        product = self.get_object(pk)
        if not product:
            return Response({'error': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        product.is_active = False
        product.save()
        return Response({'message': 'Product deactivated.'})


# ─── Variants ─────────────────────────────────────────────────

class VariantListCreateView(APIView):
    def get_permissions(self):
        if self.request.method == 'GET':
            return [IsCashierOrAbove()]
        return [IsAdminOrManager()]

    def get(self, request, product_id):
        variants = ProductVariant.objects.filter(product_id=product_id)
        return Response(ProductVariantSerializer(variants, many=True).data)

    def post(self, request, product_id):
        try:
            product = Product.objects.get(pk=product_id)
        except Product.DoesNotExist:
            return Response({'error': 'Product not found.'}, status=status.HTTP_404_NOT_FOUND)
        data         = request.data.copy()
        data['product'] = product.id
        serializer   = ProductVariantSerializer(data=data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class VariantDetailView(APIView):
    permission_classes = [IsAdminOrManager]

    def get_object(self, pk):
        try:
            return ProductVariant.objects.get(pk=pk)
        except ProductVariant.DoesNotExist:
            return None

    def put(self, request, product_id, pk):
        variant = self.get_object(pk)
        if not variant:
            return Response({'error': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        serializer = ProductVariantSerializer(variant, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, product_id, pk):
        variant = self.get_object(pk)
        if not variant:
            return Response({'error': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        variant.delete()
        return Response({'message': 'Variant deleted.'})


# ─── CSV / Excel Import ────────────────────────────────────────

class ProductImportView(APIView):
    parser_classes     = [MultiPartParser, FormParser]
    permission_classes = [IsAdminOrManager]

    # Expected columns (case-insensitive):
    # name, category, gender, cost_price, selling_price,
    # reorder_level, size, color, stock_qty

    def post(self, request):
        file = request.FILES.get('file')
        if not file:
            return Response(
                {'error': 'No file uploaded.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        filename = file.name.lower()

        try:
            if filename.endswith('.csv'):
                rows = self._parse_csv(file)
            elif filename.endswith('.xlsx') or filename.endswith('.xls'):
                rows = self._parse_excel(file)
            else:
                return Response(
                    {'error': 'Only .csv, .xlsx and .xls files are supported.'},
                    status=status.HTTP_400_BAD_REQUEST
                )
        except Exception as e:
            return Response(
                {'error': f'Failed to parse file: {str(e)}'},
                status=status.HTTP_400_BAD_REQUEST
            )

        results  = {'created': 0, 'updated': 0, 'errors': []}
        for i, row in enumerate(rows, start=2):  # start=2 for header row
            try:
                self._process_row(row, results)
            except Exception as e:
                results['errors'].append({'row': i, 'error': str(e)})

        return Response(results, status=status.HTTP_200_OK)

    def _parse_csv(self, file):
        decoded = file.read().decode('utf-8-sig')
        reader  = csv.DictReader(io.StringIO(decoded))
        return [
            {k.strip().lower(): v.strip() for k, v in row.items()}
            for row in reader
        ]

    def _parse_excel(self, file):
        try:
            import openpyxl
            wb   = openpyxl.load_workbook(file, data_only=True)
            ws   = wb.active
            rows = list(ws.iter_rows(values_only=True))
            if not rows:
                return []
            headers = [str(h).strip().lower() if h else '' for h in rows[0]]
            result  = []
            for row in rows[1:]:
                if all(cell is None for cell in row):
                    continue
                result.append({
                    headers[i]: str(row[i]).strip() if row[i] is not None else ''
                    for i in range(len(headers))
                })
            return result
        except ImportError:
            raise Exception(
                'openpyxl is required for Excel imports. '
                'Run: pip install openpyxl'
            )

    def _process_row(self, row, results):
        name = row.get('name', '').strip()
        if not name:
            return

        # Resolve category
        category_name = row.get('category', '').strip()
        category      = None
        if category_name:
            category, _ = Category.objects.get_or_create(
                name__iexact=category_name,
                defaults={
                    'name': category_name,
                    'type': 'home_textiles',
                }
            )

        # Parse prices
        def to_decimal(val, default='0'):
            try:
                return Decimal(str(val).replace(',', '').strip() or default)
            except InvalidOperation:
                return Decimal(default)

        cost_price    = to_decimal(row.get('cost_price', 0))
        selling_price = to_decimal(row.get('selling_price', 0))
        reorder_level = int(row.get('reorder_level', 5) or 5)

        gender = row.get('gender', 'none').strip().lower()
        if gender not in ('men', 'women', 'children', 'unisex', 'none'):
            gender = 'none'

        # Create or update product
        product, created = Product.objects.get_or_create(
            name__iexact=name,
            defaults={
                'name':          name,
                'category':      category,
                'gender':        gender,
                'cost_price':    cost_price,
                'selling_price': selling_price,
                'reorder_level': reorder_level,
            }
        )

        if not created:
            product.category      = category or product.category
            product.gender        = gender
            product.cost_price    = cost_price or product.cost_price
            product.selling_price = selling_price or product.selling_price
            product.reorder_level = reorder_level
            product.save()
            results['updated'] += 1
        else:
            results['created'] += 1

        # Handle variant
        size      = row.get('size', '').strip() or None
        color     = row.get('color', '').strip() or None
        stock_qty = int(row.get('stock_qty', 0) or 0)

        variant = ProductVariant.objects.filter(
            product=product,
            size=size,
            color=color,
        ).first()

        if variant:
            variant.stock_qty += stock_qty
            variant.save()
        else:
            ProductVariant.objects.create(
                product=product,
                size=size,
                color=color,
                stock_qty=stock_qty,
            )
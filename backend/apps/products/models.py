from django.db import models


class Category(models.Model):
    TYPE_CHOICES = [
        ('clothing_footwear', 'Clothing & Footwear'),
        ('home_textiles',     'Home Textiles'),
    ]
    name = models.CharField(max_length=100, unique=True)
    type = models.CharField(max_length=20, choices=TYPE_CHOICES)

    class Meta:
        verbose_name_plural = 'categories'
        ordering = ['name']

    def __str__(self):
        return self.name


class Product(models.Model):
    GENDER_CHOICES = [
        ('men',      'Men'),
        ('women',    'Women'),
        ('children', 'Children'),
        ('unisex',   'Unisex'),
        ('none',     'N/A'),
    ]

    name          = models.CharField(max_length=150)
    category      = models.ForeignKey(Category, on_delete=models.SET_NULL, null=True, related_name='products')
    gender        = models.CharField(max_length=10, choices=GENDER_CHOICES, default='none')
    cost_price    = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    selling_price = models.DecimalField(max_digits=10, decimal_places=2)
    reorder_level = models.PositiveIntegerField(default=5)
    image = models.ImageField(upload_to='products/', blank=True, null= True)
    is_active     = models.BooleanField(default=True)
    created_at    = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return self.name

    @property
    def total_stock(self):
        return sum(v.stock_qty for v in self.variants.all())

    @property
    def is_low_stock(self):
        return self.total_stock <= self.reorder_level


class ProductVariant(models.Model):
    product    = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='variants')
    size       = models.CharField(max_length=20, blank=True, null=True)
    color      = models.CharField(max_length=50, blank=True, null=True)
    sku        = models.CharField(max_length=100, unique=True, blank=True, null=True)
    stock_qty  = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['size', 'color']

    def __str__(self):
        parts = [self.product.name]
        if self.size:  parts.append(self.size)
        if self.color: parts.append(self.color)
        return ' - '.join(parts)

    @property
    def is_low_stock(self):
        return self.stock_qty <= self.product.reorder_level
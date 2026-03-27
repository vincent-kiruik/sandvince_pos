from django.db import transaction


def increase_stock(variant, quantity):
    """Safely increase stock for a variant."""
    with transaction.atomic():
        variant.stock_qty += quantity
        variant.save()
    return variant.stock_qty


def decrease_stock(variant, quantity):
    """
    Safely decrease stock for a variant.
    Raises ValueError if stock is insufficient.
    """
    with transaction.atomic():
        if variant.stock_qty < quantity:
            raise ValueError(
                f'Insufficient stock for {variant}. '
                f'Available: {variant.stock_qty}, Requested: {quantity}.'
            )
        variant.stock_qty -= quantity
        variant.save()
    return variant.stock_qty


def check_stock(variant, quantity):
    """Returns True if enough stock is available, False otherwise."""
    return variant.stock_qty >= quantity


def get_low_stock_variants(threshold=None):
    """
    Returns all variants where stock is at or below
    their product reorder level.
    """
    from apps.products.models import ProductVariant
    variants = ProductVariant.objects.select_related('product').all()
    low = []
    for v in variants:
        level = threshold if threshold is not None else v.product.reorder_level
        if v.stock_qty <= level:
            low.append(v)
    return low
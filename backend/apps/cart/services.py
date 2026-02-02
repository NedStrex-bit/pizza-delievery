from decimal import Decimal
from typing import Iterable, Tuple
from django.db import transaction
from django.utils import timezone
from django.utils.crypto import get_random_string
from apps.cart.models import Cart, CartItem
from apps.catalog.models import ProductVariant, Topping
from apps.marketing.models import PromoCode


def normalize_toppings(toppings: Iterable[int]) -> Tuple[int, ...]:
    return tuple(sorted({int(t) for t in toppings if t}))


def get_or_create_cart(user, token: str | None):
    if user and user.is_authenticated:
        cart, _ = Cart.objects.get_or_create(user=user)
        return cart, False
    if token:
        cart, created = Cart.objects.get_or_create(token=token, user__isnull=True)
        return cart, created
    new_token = get_random_string(32)
    cart = Cart.objects.create(token=new_token)
    return cart, True


def calculate_cart_totals(cart: Cart):
    items = cart.items.select_related("variant").all()
    topping_ids = set()
    for item in items:
        topping_ids.update(item.toppings or [])

    toppings = {t.id: t for t in Topping.objects.filter(id__in=topping_ids, is_active=True)}

    subtotal = Decimal("0.00")
    toppings_total = Decimal("0.00")
    for item in items:
        base_price = item.variant.base_price
        subtotal += base_price * item.quantity
        item_toppings_total = sum(Decimal(toppings[t_id].price) for t_id in (item.toppings or []) if t_id in toppings)
        toppings_total += item_toppings_total * item.quantity

    discount = Decimal("0.00")
    promo = cart.promocode
    if promo and promo.is_active:
        if promo.expires_at and promo.expires_at < timezone.now():
            promo = None
        elif promo.min_sum and (subtotal + toppings_total) < promo.min_sum:
            promo = None

    if promo:
        base_amount = subtotal + toppings_total
        if promo.type == PromoCode.Type.PERCENT:
            discount = (base_amount * promo.value / Decimal("100.00")).quantize(Decimal("0.01"))
        elif promo.type == PromoCode.Type.FIXED:
            discount = min(promo.value, base_amount)
        elif promo.type == PromoCode.Type.FREE_DELIVERY:
            discount = Decimal("0.00")

    total = subtotal + toppings_total - discount
    return subtotal, toppings_total, discount, total


@transaction.atomic
def add_item(cart: Cart, variant_id: int, qty: int, toppings: Iterable[int]):
    variant = ProductVariant.objects.select_for_update().get(id=variant_id)
    normalized = normalize_toppings(toppings)
    existing = cart.items.filter(variant=variant, toppings=list(normalized)).first()
    if existing:
        existing.quantity += qty
        existing.save(update_fields=["quantity"])
        return existing

    topping_prices = Topping.objects.filter(id__in=normalized, is_active=True).values_list("price", flat=True)
    toppings_total = sum(Decimal(price) for price in topping_prices)
    snapshot = variant.base_price + toppings_total

    return CartItem.objects.create(
        cart=cart,
        variant=variant,
        quantity=qty,
        toppings=list(normalized),
        item_price_snapshot=snapshot,
    )


@transaction.atomic
def merge_carts(user_cart: Cart, guest_cart: Cart):
    for item in guest_cart.items.all():
        add_item(user_cart, item.variant_id, item.quantity, item.toppings)
    if not user_cart.promocode and guest_cart.promocode:
        user_cart.promocode = guest_cart.promocode
        user_cart.save(update_fields=["promocode"])
    guest_cart.delete()

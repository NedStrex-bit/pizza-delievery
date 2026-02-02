from django.conf import settings
from django.db import models
from django.utils import timezone
from apps.catalog.models import ProductVariant


class Cart(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="carts",
    )
    token = models.CharField(max_length=64, blank=True, db_index=True)
    promocode = models.ForeignKey(
        "marketing.PromoCode",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="carts",
    )
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        if self.user_id:
            return f"Cart #{self.pk} for {self.user_id}"
        return f"Cart #{self.pk} guest"


class CartItem(models.Model):
    cart = models.ForeignKey(Cart, on_delete=models.CASCADE, related_name="items")
    variant = models.ForeignKey(ProductVariant, on_delete=models.PROTECT)
    quantity = models.PositiveIntegerField(default=1)
    toppings = models.JSONField(default=list, blank=True)
    item_price_snapshot = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]

    def __str__(self) -> str:
        return f"{self.variant} x {self.quantity}"

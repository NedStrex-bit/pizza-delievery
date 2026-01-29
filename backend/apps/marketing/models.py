from django.db import models


class PromoCode(models.Model):
    class Type(models.TextChoices):
        PERCENT = "percent", "Percent"
        FIXED = "fixed", "Fixed"
        FREE_DELIVERY = "free_delivery", "Free delivery"

    code = models.CharField(max_length=32, unique=True)
    type = models.CharField(max_length=20, choices=Type.choices)
    value = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    min_sum = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    expires_at = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        if self.code:
            self.code = self.code.upper()
        super().save(*args, **kwargs)

    def __str__(self) -> str:
        return self.code


class DeliverySettings(models.Model):
    delivery_fee = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    min_order_sum = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    working_hours = models.JSONField(default=dict, blank=True)
    accept_orders = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return "Delivery settings"

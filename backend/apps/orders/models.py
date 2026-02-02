from django.conf import settings
from django.db import models


class Order(models.Model):
    class Status(models.TextChoices):
        NEW = "NEW", "New"
        CONFIRMED = "CONFIRMED", "Confirmed"
        COOKING = "COOKING", "Cooking"
        AVAILABLE_FOR_COURIER = "AVAILABLE_FOR_COURIER", "Available for courier"
        ASSIGNED = "ASSIGNED", "Assigned"
        PICKED_UP = "PICKED_UP", "Picked up"
        ON_THE_WAY = "ON_THE_WAY", "On the way"
        DELIVERED = "DELIVERED", "Delivered"
        CANCELED = "CANCELED", "Canceled"
        FAILED = "FAILED", "Failed"

    class PaymentMethod(models.TextChoices):
        ONLINE_CARD = "ONLINE_CARD", "Online card"
        CARD_ON_DELIVERY = "CARD_ON_DELIVERY", "Card on delivery"

    class DeliveryType(models.TextChoices):
        DELIVERY = "delivery", "Delivery"
        PICKUP = "pickup", "Pickup"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="orders",
    )
    courier = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="assigned_orders",
    )
    contact_name = models.CharField(max_length=120)
    contact_phone = models.CharField(max_length=32, blank=True)
    contact_email = models.EmailField(blank=True)
    delivery_type = models.CharField(max_length=20, choices=DeliveryType.choices)
    payment_method = models.CharField(max_length=20, choices=PaymentMethod.choices, default=PaymentMethod.ONLINE_CARD)
    address_snapshot = models.JSONField(default=dict, blank=True)
    comment = models.TextField(blank=True)
    subtotal = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    discount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    delivery_fee = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    status = models.CharField(max_length=32, choices=Status.choices, default=Status.NEW)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"Order #{self.pk}"

    def set_status(self, status: str, comment: str = "", actor=None) -> None:
        if status not in dict(self.Status.choices):
            raise ValueError("Invalid status")
        if self.status == status:
            return
        self.status = status
        self.save(update_fields=["status", "updated_at"])
        OrderStatusHistory.objects.create(order=self, status=status, comment=comment, changed_by=actor)
        from apps.orders.realtime import publish_event

        publish_event(
            "order_updated",
            {"id": self.id, "status": self.status, "updated_at": self.updated_at.isoformat()},
        )


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product_name_snapshot = models.CharField(max_length=150)
    variant_label_snapshot = models.CharField(max_length=150)
    base_price_snapshot = models.DecimalField(max_digits=8, decimal_places=2)
    toppings_snapshot = models.JSONField(default=list, blank=True)
    quantity = models.PositiveIntegerField()
    line_total = models.DecimalField(max_digits=10, decimal_places=2)

    def __str__(self) -> str:
        return f"{self.product_name_snapshot} x {self.quantity}"


class OrderStatusHistory(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="status_history")
    status = models.CharField(max_length=32, choices=Order.Status.choices)
    comment = models.TextField(blank=True)
    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="order_status_changes",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

from rest_framework import serializers
from apps.orders.models import Order, OrderItem, OrderStatusHistory


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = [
            "id",
            "product_name_snapshot",
            "variant_label_snapshot",
            "base_price_snapshot",
            "toppings_snapshot",
            "quantity",
            "line_total",
        ]


class OrderStatusHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderStatusHistory
        fields = ["id", "status", "comment", "created_at"]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    status_history = OrderStatusHistorySerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = [
            "id",
            "contact_name",
            "contact_phone",
            "contact_email",
            "delivery_type",
            "address_snapshot",
            "comment",
            "subtotal",
            "discount",
            "delivery_fee",
            "total",
            "status",
            "created_at",
            "items",
            "status_history",
        ]


class OrderCreateSerializer(serializers.Serializer):
    contact_name = serializers.CharField(max_length=120)
    contact_phone = serializers.CharField(max_length=32, required=False, allow_blank=True)
    contact_email = serializers.EmailField(required=False, allow_blank=True)
    delivery_type = serializers.ChoiceField(choices=Order.DeliveryType.choices)
    address_snapshot = serializers.JSONField(required=False, default=dict)
    comment = serializers.CharField(allow_blank=True, required=False)


class OrderStatusUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=Order.Status.choices)
    comment = serializers.CharField(required=False, allow_blank=True)

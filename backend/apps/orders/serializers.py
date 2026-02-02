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
    actor = serializers.SerializerMethodField()

    class Meta:
        model = OrderStatusHistory
        fields = ["id", "status", "comment", "created_at", "actor"]

    def get_actor(self, obj: OrderStatusHistory):
        if not obj.changed_by:
            return None
        return {
            "id": obj.changed_by.id,
            "email": obj.changed_by.email,
            "role": getattr(obj.changed_by, "role", None),
        }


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
            "payment_method",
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
    payment_method = serializers.ChoiceField(choices=Order.PaymentMethod.choices, required=False)
    address_snapshot = serializers.JSONField(required=False, default=dict)
    comment = serializers.CharField(allow_blank=True, required=False)


class OrderStatusUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=Order.Status.choices)
    comment = serializers.CharField(required=False, allow_blank=True)


class AdminOrderListSerializer(serializers.ModelSerializer):
    number = serializers.SerializerMethodField()
    address_short = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = [
            "id",
            "number",
            "status",
            "created_at",
            "total",
            "delivery_type",
            "payment_method",
            "contact_name",
            "contact_phone",
            "address_short",
        ]

    def get_number(self, obj: Order) -> str:
        return str(obj.id)

    def get_address_short(self, obj: Order) -> str:
        address = obj.address_snapshot or {}
        parts = [address.get("city"), address.get("street"), address.get("house")]
        return ", ".join([part for part in parts if part])


class AdminOrderDetailSerializer(serializers.ModelSerializer):
    number = serializers.SerializerMethodField()
    address_full = serializers.SerializerMethodField()
    items = serializers.SerializerMethodField()
    status_history = OrderStatusHistorySerializer(many=True, read_only=True)
    next_statuses = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = [
            "id",
            "number",
            "status",
            "created_at",
            "total",
            "subtotal",
            "discount",
            "delivery_fee",
            "delivery_type",
            "payment_method",
            "contact_name",
            "contact_phone",
            "comment",
            "address_full",
            "items",
            "status_history",
            "next_statuses",
        ]

    def get_number(self, obj: Order) -> str:
        return str(obj.id)

    def get_address_full(self, obj: Order) -> str:
        address = obj.address_snapshot or {}
        parts = [
            address.get("city"),
            address.get("street"),
            address.get("house"),
            address.get("apartment"),
            address.get("entrance"),
            address.get("floor"),
        ]
        return ", ".join([part for part in parts if part])

    def get_items(self, obj: Order):
        items = obj.items.all()
        return [
            {
                "id": item.id,
                "name": item.product_name_snapshot,
                "variant_label": item.variant_label_snapshot,
                "qty": item.quantity,
                "base_price": str(item.base_price_snapshot),
                "toppings": item.toppings_snapshot,
                "line_total": str(item.line_total),
            }
            for item in items
        ]

    def get_next_statuses(self, obj: Order):
        transitions = {
            Order.Status.NEW: [Order.Status.CONFIRMED, Order.Status.CANCELED],
            Order.Status.CONFIRMED: [Order.Status.COOKING, Order.Status.CANCELED],
            Order.Status.COOKING: [Order.Status.ON_THE_WAY, Order.Status.CANCELED],
            Order.Status.ON_THE_WAY: [Order.Status.DELIVERED, Order.Status.CANCELED],
            Order.Status.DELIVERED: [],
            Order.Status.CANCELED: [],
        }
        return transitions.get(obj.status, [])


class CourierOrderListSerializer(serializers.ModelSerializer):
    address_short = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = [
            "id",
            "status",
            "created_at",
            "total",
            "delivery_type",
            "payment_method",
            "contact_name",
            "contact_phone",
            "address_short",
        ]

    def get_address_short(self, obj: Order) -> str:
        address = obj.address_snapshot or {}
        parts = [address.get("city"), address.get("street"), address.get("house")]
        return ", ".join([part for part in parts if part])


class CourierOrderDetailSerializer(serializers.ModelSerializer):
    address_full = serializers.SerializerMethodField()
    items = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = [
            "id",
            "status",
            "created_at",
            "total",
            "subtotal",
            "discount",
            "delivery_fee",
            "delivery_type",
            "payment_method",
            "contact_name",
            "contact_phone",
            "comment",
            "address_full",
            "items",
        ]

    def get_address_full(self, obj: Order) -> str:
        address = obj.address_snapshot or {}
        parts = [
            address.get("city"),
            address.get("street"),
            address.get("house"),
            address.get("apartment"),
            address.get("entrance"),
            address.get("floor"),
        ]
        return ", ".join([part for part in parts if part])

    def get_items(self, obj: Order):
        items = obj.items.all()
        return [
            {
                "id": item.id,
                "name": item.product_name_snapshot,
                "variant_label": item.variant_label_snapshot,
                "qty": item.quantity,
                "base_price": str(item.base_price_snapshot),
                "toppings": item.toppings_snapshot,
                "line_total": str(item.line_total),
            }
            for item in items
        ]

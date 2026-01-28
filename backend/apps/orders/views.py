from decimal import Decimal
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.cart.services import get_or_create_cart, calculate_cart_totals
from apps.catalog.models import Topping
from apps.orders.models import Order, OrderItem, OrderStatusHistory
from apps.orders.serializers import OrderSerializer, OrderCreateSerializer, OrderStatusUpdateSerializer


class IsOperatorOrAdmin(permissions.BasePermission):
    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.is_staff:
            return True
        return getattr(user, "role", None) in {"operator", "admin"}


class OrderCreateView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = OrderCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        token = request.COOKIES.get("cart_token")
        cart, _ = get_or_create_cart(request.user, token)
        items = cart.items.select_related("variant", "variant__product").all()
        if not items.exists():
            return Response({"detail": "Cart is empty"}, status=status.HTTP_400_BAD_REQUEST)

        subtotal, toppings_total, discount, total = calculate_cart_totals(cart)

        order = Order.objects.create(
            user=request.user if request.user.is_authenticated else None,
            contact_name=serializer.validated_data["contact_name"],
            contact_phone=serializer.validated_data.get("contact_phone", ""),
            contact_email=serializer.validated_data.get("contact_email", ""),
            delivery_type=serializer.validated_data["delivery_type"],
            address_snapshot=serializer.validated_data.get("address_snapshot", {}),
            comment=serializer.validated_data.get("comment", ""),
            subtotal=subtotal,
            discount=discount,
            delivery_fee=Decimal("0.00"),
            total=total,
            status=Order.Status.NEW,
        )

        topping_ids = set()
        for item in items:
            topping_ids.update(item.toppings or [])
        toppings = {t.id: t for t in Topping.objects.filter(id__in=topping_ids)}

        order_items = []
        for item in items:
            variant = item.variant
            product = variant.product
            topping_snapshots = []
            for topping_id in item.toppings or []:
                topping = toppings.get(topping_id)
                if topping:
                    topping_snapshots.append({"name": topping.name, "price": str(topping.price)})
            line_total = (variant.base_price + sum(Decimal(t["price"]) for t in topping_snapshots)) * item.quantity
            order_items.append(
                OrderItem(
                    order=order,
                    product_name_snapshot=product.name,
                    variant_label_snapshot=f"{variant.name} ({variant.size}, {variant.dough})",
                    base_price_snapshot=variant.base_price,
                    toppings_snapshot=topping_snapshots,
                    quantity=item.quantity,
                    line_total=line_total,
                )
            )

        OrderItem.objects.bulk_create(order_items)
        OrderStatusHistory.objects.create(order=order, status=Order.Status.NEW, comment="Order created")

        cart.items.all().delete()

        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


class OrderDetailView(generics.RetrieveAPIView):
    serializer_class = OrderSerializer
    queryset = Order.objects.prefetch_related("items", "status_history")
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user
        if user.is_authenticated and (user.is_staff or getattr(user, "role", None) in {"operator", "admin"}):
            return queryset
        if user.is_authenticated:
            return queryset.filter(user=user)
        return queryset.none()


class MeOrdersView(generics.ListAPIView):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_authenticated and (user.is_staff or getattr(user, "role", None) in {"operator", "admin"}):
            return Order.objects.prefetch_related("items", "status_history")
        return Order.objects.filter(user=user).prefetch_related("items", "status_history")


class OperatorOrdersListView(generics.ListAPIView):
    serializer_class = OrderSerializer
    permission_classes = [IsOperatorOrAdmin]

    def get_queryset(self):
        queryset = Order.objects.prefetch_related("items", "status_history")
        status_filter = self.request.query_params.get("status")
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        return queryset


class OperatorOrderStatusUpdateView(generics.GenericAPIView):
    serializer_class = OrderStatusUpdateSerializer
    permission_classes = [IsOperatorOrAdmin]
    queryset = Order.objects.all()

    def patch(self, request, *args, **kwargs):
        order = self.get_object()
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order.set_status(serializer.validated_data["status"], serializer.validated_data.get("comment", ""))
        return Response(OrderSerializer(order).data)

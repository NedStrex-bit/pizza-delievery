from decimal import Decimal
from django.db import transaction
from django.db.models import Q
from rest_framework import generics, permissions, status
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.cart.services import get_or_create_cart, calculate_cart_totals, merge_carts
from apps.catalog.models import Topping
from apps.orders.models import Order, OrderItem, OrderStatusHistory
from apps.orders.serializers import (
    OrderSerializer,
    OrderCreateSerializer,
    OrderStatusUpdateSerializer,
    AdminOrderListSerializer,
    AdminOrderDetailSerializer,
    CourierOrderListSerializer,
    CourierOrderDetailSerializer,
)
from apps.orders.realtime import stream_orders_events, authenticate_admin_token, publish_event


class IsOperatorOrAdmin(permissions.BasePermission):
    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.is_staff:
            return True
        return getattr(user, "role", None) in {"operator", "manager", "admin"}


class IsCourier(permissions.BasePermission):
    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        return getattr(user, "role", None) == "courier"


class OrderCreateView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = OrderCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        token = request.COOKIES.get("cart_token")
        if request.user.is_authenticated and token:
            from apps.cart.models import Cart

            cart, _ = get_or_create_cart(request.user, None)
            guest_cart = Cart.objects.filter(token=token, user__isnull=True).first()
            if guest_cart:
                merge_carts(cart, guest_cart)
        else:
            cart, _ = get_or_create_cart(request.user, token)
        items = cart.items.select_related("variant", "variant__product").all()
        if not items.exists():
            return Response({"detail": "Cart is empty"}, status=status.HTTP_400_BAD_REQUEST)

        subtotal, toppings_total, discount, total = calculate_cart_totals(cart)

        order_status = (
            Order.Status.AVAILABLE_FOR_COURIER
            if serializer.validated_data["delivery_type"] == Order.DeliveryType.DELIVERY
            else Order.Status.NEW
        )
        order = Order.objects.create(
            user=request.user if request.user.is_authenticated else None,
            contact_name=serializer.validated_data["contact_name"],
            contact_phone=serializer.validated_data.get("contact_phone", ""),
            contact_email=serializer.validated_data.get("contact_email", ""),
            delivery_type=serializer.validated_data["delivery_type"],
            payment_method=serializer.validated_data.get("payment_method", Order.PaymentMethod.ONLINE_CARD),
            address_snapshot=serializer.validated_data.get("address_snapshot", {}),
            comment=serializer.validated_data.get("comment", ""),
            subtotal=subtotal,
            discount=discount,
            delivery_fee=Decimal("0.00"),
            total=total,
            status=order_status,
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
        OrderStatusHistory.objects.create(
            order=order,
            status=order_status,
            comment="Order created",
            changed_by=request.user if request.user.is_authenticated else None,
        )

        cart.items.all().delete()

        publish_event(
            "order_created",
            {"id": order.id, "status": order.status, "updated_at": order.updated_at.isoformat()},
        )

        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


class OrderDetailView(generics.RetrieveAPIView):
    serializer_class = OrderSerializer
    queryset = Order.objects.prefetch_related("items", "status_history")
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user
        if user.is_authenticated and (user.is_staff or getattr(user, "role", None) in {"operator", "manager", "admin"}):
            return queryset
        if user.is_authenticated:
            return queryset.filter(user=user)
        return queryset.none()


class MeOrdersView(generics.ListAPIView):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_authenticated and (user.is_staff or getattr(user, "role", None) in {"operator", "manager", "admin"}):
            return Order.objects.prefetch_related("items", "status_history")
        return Order.objects.filter(user=user).prefetch_related("items", "status_history")


class OperatorOrdersPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = "page_size"


class OperatorOrdersListView(generics.ListAPIView):
    serializer_class = AdminOrderListSerializer
    permission_classes = [IsOperatorOrAdmin]
    pagination_class = OperatorOrdersPagination

    def get_queryset(self):
        queryset = Order.objects.prefetch_related("items", "status_history")
        status_filter = self.request.query_params.get("status")
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        query = self.request.query_params.get("q")
        if query:
            filters = Q(contact_phone__icontains=query) | Q(contact_name__icontains=query)
            if query.isdigit():
                filters |= Q(id=int(query))
            queryset = queryset.filter(filters)
        return queryset


class OperatorOrderDetailView(generics.RetrieveAPIView):
    serializer_class = AdminOrderDetailSerializer
    permission_classes = [IsOperatorOrAdmin]
    queryset = Order.objects.prefetch_related("items", "status_history")


class OperatorOrderStatusUpdateView(generics.GenericAPIView):
    serializer_class = OrderStatusUpdateSerializer
    permission_classes = [IsOperatorOrAdmin]
    queryset = Order.objects.all()

    def patch(self, request, *args, **kwargs):
        order = self.get_object()
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order.set_status(
            serializer.validated_data["status"],
            serializer.validated_data.get("comment", ""),
            actor=request.user,
        )
        return Response(AdminOrderDetailSerializer(order).data)


class OperatorOrdersStreamView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        token = request.query_params.get("token")
        if not token:
            return Response({"detail": "Token required"}, status=status.HTTP_401_UNAUTHORIZED)
        user = authenticate_admin_token(token)
        if not user or (not user.is_staff and user.role not in {"operator", "manager", "admin"}):
            return Response({"detail": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        return stream_orders_events(token)


class CourierOrdersAvailableView(generics.ListAPIView):
    serializer_class = CourierOrderListSerializer
    permission_classes = [IsCourier]

    def get_queryset(self):
        return Order.objects.filter(
            status=Order.Status.AVAILABLE_FOR_COURIER,
            delivery_type=Order.DeliveryType.DELIVERY,
        ).prefetch_related("items")


class CourierOrdersMineView(generics.ListAPIView):
    serializer_class = CourierOrderListSerializer
    permission_classes = [IsCourier]

    def get_queryset(self):
        return Order.objects.filter(courier=self.request.user).prefetch_related("items")


class CourierOrderDetailView(generics.RetrieveAPIView):
    serializer_class = CourierOrderDetailSerializer
    permission_classes = [IsCourier]
    queryset = Order.objects.prefetch_related("items")

    def get_queryset(self):
        return Order.objects.filter(
            Q(status=Order.Status.AVAILABLE_FOR_COURIER) | Q(courier=self.request.user)
        ).prefetch_related("items")


class CourierOrderClaimView(APIView):
    permission_classes = [IsCourier]

    def post(self, request, pk: int):
        with transaction.atomic():
            order = (
                Order.objects.select_for_update()
                .filter(id=pk, status=Order.Status.AVAILABLE_FOR_COURIER, courier__isnull=True)
                .first()
            )
            if not order:
                return Response({"detail": "Order already claimed"}, status=status.HTTP_409_CONFLICT)
            order.courier = request.user
            order.set_status(Order.Status.ASSIGNED, actor=request.user, comment="Claimed by courier")
            order.save(update_fields=["courier"])
        return Response(CourierOrderDetailSerializer(order).data)


class CourierOrderStatusUpdateView(generics.GenericAPIView):
    permission_classes = [IsCourier]
    serializer_class = OrderStatusUpdateSerializer
    queryset = Order.objects.all()

    def patch(self, request, pk: int):
        order = self.get_object()
        if order.courier_id != request.user.id:
            return Response({"detail": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        new_status = serializer.validated_data["status"]
        comment = serializer.validated_data.get("comment", "")

        allowed = {
            Order.Status.ASSIGNED: {Order.Status.PICKED_UP, Order.Status.FAILED},
            Order.Status.PICKED_UP: {Order.Status.ON_THE_WAY, Order.Status.FAILED},
            Order.Status.ON_THE_WAY: {Order.Status.DELIVERED, Order.Status.FAILED},
        }
        current = order.status
        if new_status == Order.Status.FAILED and not comment:
            return Response({"detail": "Comment required for FAILED"}, status=status.HTTP_400_BAD_REQUEST)
        if new_status not in allowed.get(current, set()):
            return Response({"detail": "Invalid status transition"}, status=status.HTTP_400_BAD_REQUEST)

        order.set_status(new_status, actor=request.user, comment=comment)
        return Response(CourierOrderDetailSerializer(order).data)

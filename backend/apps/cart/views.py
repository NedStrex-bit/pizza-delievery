from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.cart.models import Cart, CartItem
from apps.cart.serializers import CartSerializer, AddCartItemSerializer, UpdateCartItemSerializer, CartItemSerializer
from apps.cart.services import get_or_create_cart, calculate_cart_totals, add_item
from apps.marketing.models import PromoCode
from django.utils import timezone


CART_COOKIE_NAME = "cart_token"
CART_COOKIE_MAX_AGE = 60 * 60 * 24 * 30


class CartView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        token = request.COOKIES.get(CART_COOKIE_NAME)
        cart, created = get_or_create_cart(request.user, token)
        subtotal, toppings_total, discount, total = calculate_cart_totals(cart)
        data = CartSerializer(cart).data
        data.update(
            {
                "subtotal": f"{subtotal:.2f}",
                "toppings_total": f"{toppings_total:.2f}",
                "discount": f"{discount:.2f}",
                "total": f"{total:.2f}",
            }
        )
        response = Response(data)
        if not request.user.is_authenticated and (created or not token):
            response.set_cookie(CART_COOKIE_NAME, cart.token, max_age=CART_COOKIE_MAX_AGE, httponly=True)
        return response


class CartItemCreateView(generics.CreateAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = AddCartItemSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        token = request.COOKIES.get(CART_COOKIE_NAME)
        cart, created = get_or_create_cart(request.user, token)

        item = add_item(
            cart,
            serializer.validated_data["variant_id"],
            serializer.validated_data.get("qty", 1),
            serializer.validated_data.get("toppings", []),
        )

        subtotal, toppings_total, discount, total = calculate_cart_totals(cart)
        cart_data = CartSerializer(cart).data
        cart_data.update(
            {
                "subtotal": f"{subtotal:.2f}",
                "toppings_total": f"{toppings_total:.2f}",
                "discount": f"{discount:.2f}",
                "total": f"{total:.2f}",
            }
        )

        response = Response(cart_data, status=status.HTTP_201_CREATED)
        if not request.user.is_authenticated and (created or not token):
            response.set_cookie(CART_COOKIE_NAME, cart.token, max_age=CART_COOKIE_MAX_AGE, httponly=True)
        return response


class CartItemUpdateDeleteView(generics.GenericAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = UpdateCartItemSerializer

    def get_queryset(self):
        token = self.request.COOKIES.get(CART_COOKIE_NAME)
        cart, _ = get_or_create_cart(self.request.user, token)
        return CartItem.objects.filter(cart=cart)

    def patch(self, request, *args, **kwargs):
        cart_item = self.get_object()
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        cart_item.quantity = serializer.validated_data["qty"]
        cart_item.save(update_fields=["quantity"])

        cart = cart_item.cart
        subtotal, toppings_total, discount, total = calculate_cart_totals(cart)
        data = CartSerializer(cart).data
        data.update(
            {
                "subtotal": f"{subtotal:.2f}",
                "toppings_total": f"{toppings_total:.2f}",
                "discount": f"{discount:.2f}",
                "total": f"{total:.2f}",
            }
        )
        return Response(data)

    def delete(self, request, *args, **kwargs):
        cart_item = self.get_object()
        cart = cart_item.cart
        cart_item.delete()
        subtotal, toppings_total, discount, total = calculate_cart_totals(cart)
        data = CartSerializer(cart).data
        data.update(
            {
                "subtotal": f"{subtotal:.2f}",
                "toppings_total": f"{toppings_total:.2f}",
                "discount": f"{discount:.2f}",
                "total": f"{total:.2f}",
            }
        )
        return Response(data)


class ApplyPromocodeView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        code = str(request.data.get("code", "")).strip().upper()
        if not code:
            return Response({"detail": "Введите промокод"}, status=status.HTTP_400_BAD_REQUEST)

        token = request.COOKIES.get(CART_COOKIE_NAME)
        cart, created = get_or_create_cart(request.user, token)

        promocode = PromoCode.objects.filter(code=code, is_active=True).first()
        if not promocode:
            return Response({"detail": "Промокод не найден или не активен"}, status=status.HTTP_400_BAD_REQUEST)
        if promocode.expires_at and promocode.expires_at < timezone.now():
            return Response({"detail": "Промокод истёк"}, status=status.HTTP_400_BAD_REQUEST)

        subtotal, toppings_total, _, _ = calculate_cart_totals(cart)
        if promocode.min_sum and (subtotal + toppings_total) < promocode.min_sum:
            return Response({"detail": "Сумма корзины ниже минимальной"}, status=status.HTTP_400_BAD_REQUEST)

        cart.promocode = promocode
        cart.save(update_fields=["promocode"])

        subtotal, toppings_total, discount, total = calculate_cart_totals(cart)
        data = CartSerializer(cart).data
        data.update(
            {
                "subtotal": f"{subtotal:.2f}",
                "toppings_total": f"{toppings_total:.2f}",
                "discount": f"{discount:.2f}",
                "total": f"{total:.2f}",
                "message": f"Промокод {promocode.code} применён",
            }
        )
        response = Response(data)
        if not request.user.is_authenticated and (created or not token):
            response.set_cookie(CART_COOKIE_NAME, cart.token, max_age=CART_COOKIE_MAX_AGE, httponly=True)
        return response

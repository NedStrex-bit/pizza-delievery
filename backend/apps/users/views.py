from rest_framework import generics, permissions
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenRefreshView

from apps.users.models import Address
from apps.users.serializers import (
    RegisterSerializer,
    LoginSerializer,
    UserSerializer,
    AddressSerializer,
    StaffUserSerializer,
    StaffCreateSerializer,
    StaffUpdateSerializer,
)
from apps.users.permissions import IsAdminUserRole
from apps.users.models import User


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]


class LoginView(generics.GenericAPIView):
    serializer_class = LoginSerializer
    permission_classes = [permissions.AllowAny]

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        cart_token = request.COOKIES.get("cart_token")
        if cart_token:
            from apps.cart.models import Cart
            from apps.cart.services import get_or_create_cart, merge_carts

            user_cart, _ = get_or_create_cart(user, None)
            guest_cart = Cart.objects.filter(token=cart_token, user__isnull=True).first()
            if guest_cart:
                merge_carts(user_cart, guest_cart)
        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "access": str(refresh.access_token),
                "refresh": str(refresh),
            }
        )


class MeView(generics.RetrieveAPIView):
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user


class AddressListCreateView(generics.ListCreateAPIView):
    serializer_class = AddressSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Address.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class AddressDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = AddressSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Address.objects.filter(user=self.request.user)


class RefreshView(TokenRefreshView):
    permission_classes = [permissions.AllowAny]


class AdminLoginView(generics.GenericAPIView):
    serializer_class = LoginSerializer
    permission_classes = [permissions.AllowAny]

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        if user.role not in {"operator", "manager", "admin"} and not user.is_staff:
            return Response({"detail": "Forbidden"}, status=403)
        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "user": {"id": user.id, "email": user.email, "role": user.role},
            }
        )


class AdminRefreshView(TokenRefreshView):
    permission_classes = [permissions.AllowAny]


class CourierLoginView(generics.GenericAPIView):
    serializer_class = LoginSerializer
    permission_classes = [permissions.AllowAny]

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        if user.role != "courier":
            return Response({"detail": "Forbidden"}, status=403)
        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "user": {"id": user.id, "email": user.email, "role": user.role},
            }
        )


class CourierRefreshView(TokenRefreshView):
    permission_classes = [permissions.AllowAny]


class StaffListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsAdminUserRole]

    def get_queryset(self):
        return User.objects.exclude(role=User.Role.CLIENT).order_by("-created_at")

    def get_serializer_class(self):
        if self.request.method == "POST":
            return StaffCreateSerializer
        return StaffUserSerializer


class StaffDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsAdminUserRole]
    http_method_names = ["get", "patch"]
    serializer_class = StaffUpdateSerializer

    def get_queryset(self):
        return User.objects.exclude(role=User.Role.CLIENT)

    def get_serializer_class(self):
        if self.request.method == "GET":
            return StaffUserSerializer
        return StaffUpdateSerializer

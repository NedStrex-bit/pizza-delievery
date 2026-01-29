from django.db.models import Min
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser

from apps.catalog.models import Category, Product, ProductVariant, Topping, ProductToppingRule
from apps.catalog.admin_serializers import (
    CategoryAdminSerializer,
    ProductAdminListSerializer,
    ProductAdminDetailSerializer,
    ProductVariantAdminSerializer,
    ToppingAdminSerializer,
)


class IsManagerOrAdmin(permissions.BasePermission):
    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.is_staff:
            return True
        return getattr(user, "role", None) in {"manager", "admin"}


class CategoryAdminViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategoryAdminSerializer
    permission_classes = [IsManagerOrAdmin]


class ToppingAdminViewSet(viewsets.ModelViewSet):
    queryset = Topping.objects.all()
    serializer_class = ToppingAdminSerializer
    permission_classes = [IsManagerOrAdmin]


class VariantAdminViewSet(viewsets.ModelViewSet):
    queryset = ProductVariant.objects.all()
    serializer_class = ProductVariantAdminSerializer
    permission_classes = [IsManagerOrAdmin]


class ProductAdminViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.all().select_related("category").prefetch_related("variants")
    permission_classes = [IsManagerOrAdmin]

    def get_serializer_class(self):
        if self.action == "list":
            return ProductAdminListSerializer
        return ProductAdminDetailSerializer

    def get_queryset(self):
        queryset = super().get_queryset()
        if self.action == "list":
            return queryset.annotate(price_from=Min("variants__base_price"))
        return queryset

    @action(detail=True, methods=["post"], parser_classes=[MultiPartParser, FormParser])
    def image(self, request, pk=None):
        product = self.get_object()
        file = request.FILES.get("image")
        if not file:
            return Response({"detail": "Image required"}, status=status.HTTP_400_BAD_REQUEST)
        product.image = file
        product.save(update_fields=["image", "updated_at"])
        return Response({"image": product.image.url if product.image else None})

    @action(detail=True, methods=["put"])
    def toppings(self, request, pk=None):
        product = self.get_object()
        topping_ids = request.data.get("topping_ids", [])
        ProductToppingRule.objects.filter(product=product).delete()
        rules = [
            ProductToppingRule(product=product, topping_id=topping_id, is_allowed=True)
            for topping_id in topping_ids
        ]
        ProductToppingRule.objects.bulk_create(rules)
        return Response({"topping_ids": topping_ids})

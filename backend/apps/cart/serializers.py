from decimal import Decimal
from rest_framework import serializers
from apps.cart.models import Cart, CartItem
from apps.catalog.models import ProductVariant, Topping


class CartItemSerializer(serializers.ModelSerializer):
    variant_name = serializers.CharField(source="variant.name", read_only=True)
    base_price = serializers.DecimalField(source="variant.base_price", max_digits=8, decimal_places=2, read_only=True)
    toppings_detail = serializers.SerializerMethodField()

    class Meta:
        model = CartItem
        fields = [
            "id",
            "variant",
            "variant_name",
            "quantity",
            "toppings",
            "toppings_detail",
            "base_price",
            "item_price_snapshot",
        ]

    def get_toppings_detail(self, obj):
        if not obj.toppings:
            return []
        toppings = Topping.objects.filter(id__in=obj.toppings, is_active=True)
        return [{"id": topping.id, "name": topping.name, "price": topping.price} for topping in toppings]


class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)
    subtotal = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    toppings_total = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    discount = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    total = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    promocode = serializers.CharField(source="promocode.code", read_only=True)

    class Meta:
        model = Cart
        fields = ["id", "items", "subtotal", "toppings_total", "discount", "total", "promocode"]


class AddCartItemSerializer(serializers.Serializer):
    variant_id = serializers.IntegerField()
    qty = serializers.IntegerField(min_value=1, default=1)
    toppings = serializers.ListField(child=serializers.IntegerField(), required=False, default=list)

    def validate_variant_id(self, value):
        if not ProductVariant.objects.filter(id=value, is_active=True, product__is_active=True).exists():
            raise serializers.ValidationError("Variant not available")
        return value


class UpdateCartItemSerializer(serializers.Serializer):
    qty = serializers.IntegerField(min_value=1)

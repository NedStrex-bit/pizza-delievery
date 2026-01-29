from rest_framework import serializers
from apps.catalog.models import Category, Product, ProductVariant, Topping, ProductToppingRule


class CategoryAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "slug", "sort_order", "is_active", "updated_at"]


class ToppingAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = Topping
        fields = ["id", "name", "slug", "price", "is_active", "updated_at"]


class ProductVariantAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductVariant
        fields = [
            "id",
            "product",
            "name",
            "size",
            "dough",
            "sku",
            "base_price",
            "weight",
            "calories",
            "is_active",
            "updated_at",
        ]


class ProductAdminListSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    price_from = serializers.DecimalField(max_digits=8, decimal_places=2, read_only=True)

    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "slug",
            "category",
            "category_name",
            "is_active",
            "price_from",
            "updated_at",
        ]


class ProductAdminDetailSerializer(serializers.ModelSerializer):
    variants = ProductVariantAdminSerializer(many=True, read_only=True)
    allowed_toppings = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "slug",
            "description",
            "category",
            "is_active",
            "image",
            "updated_at",
            "variants",
            "allowed_toppings",
        ]

    def get_allowed_toppings(self, obj):
        rules = ProductToppingRule.objects.filter(product=obj, is_allowed=True).select_related("topping")
        return [
            {
                "id": rule.topping.id,
                "name": rule.topping.name,
                "price": str(rule.topping.price),
            }
            for rule in rules
        ]

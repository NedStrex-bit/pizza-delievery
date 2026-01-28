from rest_framework import serializers
from apps.catalog.models import Category, Product, ProductVariant, Topping


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "slug", "sort_order"]


class ProductVariantSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductVariant
        fields = [
            "id",
            "name",
            "size",
            "dough",
            "sku",
            "base_price",
            "weight",
            "calories",
        ]


class ToppingSerializer(serializers.ModelSerializer):
    class Meta:
        model = Topping
        fields = ["id", "name", "slug", "price"]


class ProductListSerializer(serializers.ModelSerializer):
    category = serializers.SlugRelatedField(read_only=True, slug_field="slug")

    class Meta:
        model = Product
        fields = ["id", "category", "name", "slug", "description", "image"]


class ProductDetailSerializer(serializers.ModelSerializer):
    category = serializers.SlugRelatedField(read_only=True, slug_field="slug")
    variants = ProductVariantSerializer(many=True, read_only=True)
    toppings = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            "id",
            "category",
            "name",
            "slug",
            "description",
            "image",
            "variants",
            "toppings",
        ]

    def get_toppings(self, obj):
        rules = obj.topping_rules.select_related("topping").filter(is_allowed=True, topping__is_active=True)
        toppings = [rule.topping for rule in rules]
        return ToppingSerializer(toppings, many=True).data

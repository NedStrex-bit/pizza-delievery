from django.contrib import admin
from apps.catalog.models import Category, Product, ProductVariant, Topping, ProductToppingRule


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "slug", "sort_order", "is_active")
    list_filter = ("is_active",)
    search_fields = ("name", "slug")
    prepopulated_fields = {"slug": ("name",)}


class ProductVariantInline(admin.TabularInline):
    model = ProductVariant
    extra = 1


class ProductToppingRuleInline(admin.TabularInline):
    model = ProductToppingRule
    extra = 1
    autocomplete_fields = ("topping",)


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "category", "is_active")
    list_filter = ("category", "is_active")
    search_fields = ("name", "slug")
    prepopulated_fields = {"slug": ("name",)}
    inlines = [ProductVariantInline, ProductToppingRuleInline]


@admin.register(Topping)
class ToppingAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "slug", "price", "is_active")
    list_filter = ("is_active",)
    search_fields = ("name", "slug")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(ProductToppingRule)
class ProductToppingRuleAdmin(admin.ModelAdmin):
    list_display = ("id", "product", "topping", "is_allowed")
    list_filter = ("is_allowed",)
    search_fields = ("product__name", "topping__name")

from django.contrib import admin
from apps.marketing.models import PromoCode, DeliverySettings


@admin.register(PromoCode)
class PromoCodeAdmin(admin.ModelAdmin):
    list_display = ("code", "type", "value", "min_sum", "expires_at", "is_active")
    list_filter = ("type", "is_active")
    search_fields = ("code",)


@admin.register(DeliverySettings)
class DeliverySettingsAdmin(admin.ModelAdmin):
    list_display = ("delivery_fee", "min_order_sum", "accept_orders", "updated_at")

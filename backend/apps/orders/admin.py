from django.contrib import admin
from apps.orders.models import Order, OrderItem, OrderStatusHistory


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = (
        "product_name_snapshot",
        "variant_label_snapshot",
        "base_price_snapshot",
        "toppings_snapshot",
        "quantity",
        "line_total",
    )


class OrderStatusInline(admin.TabularInline):
    model = OrderStatusHistory
    extra = 0
    readonly_fields = ("status", "comment", "changed_by", "created_at")


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("id", "status", "total", "created_at")
    list_filter = ("status",)
    search_fields = ("id", "contact_phone", "contact_email", "contact_name")
    inlines = [OrderItemInline, OrderStatusInline]
    actions = ["mark_confirmed", "mark_cooking", "mark_on_the_way", "mark_delivered", "mark_canceled"]

    def _bulk_set_status(self, request, queryset, status):
        for order in queryset:
            order.set_status(status, comment=f"Changed by {request.user}", actor=request.user)

    def mark_confirmed(self, request, queryset):
        self._bulk_set_status(request, queryset, Order.Status.CONFIRMED)

    def mark_cooking(self, request, queryset):
        self._bulk_set_status(request, queryset, Order.Status.COOKING)

    def mark_on_the_way(self, request, queryset):
        self._bulk_set_status(request, queryset, Order.Status.ON_THE_WAY)

    def mark_delivered(self, request, queryset):
        self._bulk_set_status(request, queryset, Order.Status.DELIVERED)

    def mark_canceled(self, request, queryset):
        self._bulk_set_status(request, queryset, Order.Status.CANCELED)

    mark_confirmed.short_description = "Mark selected orders as CONFIRMED"
    mark_cooking.short_description = "Mark selected orders as COOKING"
    mark_on_the_way.short_description = "Mark selected orders as ON_THE_WAY"
    mark_delivered.short_description = "Mark selected orders as DELIVERED"
    mark_canceled.short_description = "Mark selected orders as CANCELED"

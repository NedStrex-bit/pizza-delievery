from django.contrib import admin
from apps.menu.models import MenuItem


@admin.register(MenuItem)
class MenuItemAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "price", "is_available")
    list_filter = ("is_available",)
    search_fields = ("name",)

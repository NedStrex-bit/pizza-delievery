from rest_framework import serializers
from apps.marketing.models import PromoCode, DeliverySettings


class PromoCodeSerializer(serializers.ModelSerializer):
    class Meta:
        model = PromoCode
        fields = [
            "id",
            "code",
            "type",
            "value",
            "min_sum",
            "expires_at",
            "is_active",
            "created_at",
            "updated_at",
        ]

    def validate_code(self, value: str) -> str:
        value = value.upper()
        if PromoCode.objects.filter(code=value).exclude(id=self.instance.id if self.instance else None).exists():
            raise serializers.ValidationError("Promo code already exists")
        return value

    def validate_value(self, value):
        if value < 0:
            raise serializers.ValidationError("Value must be positive")
        return value


class DeliverySettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = DeliverySettings
        fields = ["delivery_fee", "min_order_sum", "working_hours", "accept_orders", "updated_at"]

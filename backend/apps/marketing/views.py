from rest_framework import viewsets, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.catalog.admin_views import IsManagerOrAdmin
from apps.marketing.models import PromoCode, DeliverySettings
from apps.marketing.serializers import PromoCodeSerializer, DeliverySettingsSerializer


class PromoCodeViewSet(viewsets.ModelViewSet):
    queryset = PromoCode.objects.all()
    serializer_class = PromoCodeSerializer
    permission_classes = [IsManagerOrAdmin]


class DeliverySettingsView(APIView):
    permission_classes = [IsManagerOrAdmin]

    def get(self, request):
        settings_obj, _ = DeliverySettings.objects.get_or_create(id=1)
        return Response(DeliverySettingsSerializer(settings_obj).data)

    def patch(self, request):
        settings_obj, _ = DeliverySettings.objects.get_or_create(id=1)
        serializer = DeliverySettingsSerializer(settings_obj, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

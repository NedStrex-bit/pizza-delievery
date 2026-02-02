from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("orders", "0004_add_changed_by"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.AddField(
            model_name="order",
            name="courier",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=models.SET_NULL,
                related_name="assigned_orders",
                to=settings.AUTH_USER_MODEL,
            ),
        ),
        migrations.AddField(
            model_name="order",
            name="payment_method",
            field=models.CharField(
                choices=[("ONLINE_CARD", "Online card"), ("CARD_ON_DELIVERY", "Card on delivery")],
                default="ONLINE_CARD",
                max_length=20,
            ),
        ),
        migrations.AlterField(
            model_name="order",
            name="status",
            field=models.CharField(
                choices=[
                    ("NEW", "New"),
                    ("CONFIRMED", "Confirmed"),
                    ("COOKING", "Cooking"),
                    ("AVAILABLE_FOR_COURIER", "Available for courier"),
                    ("ASSIGNED", "Assigned"),
                    ("PICKED_UP", "Picked up"),
                    ("ON_THE_WAY", "On the way"),
                    ("DELIVERED", "Delivered"),
                    ("CANCELED", "Canceled"),
                    ("FAILED", "Failed"),
                ],
                default="NEW",
                max_length=20,
            ),
        ),
    ]

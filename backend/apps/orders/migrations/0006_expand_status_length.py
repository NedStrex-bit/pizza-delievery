from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("orders", "0005_add_courier_fields"),
    ]

    operations = [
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
                max_length=32,
            ),
        ),
        migrations.AlterField(
            model_name="orderstatushistory",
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
                max_length=32,
            ),
        ),
    ]

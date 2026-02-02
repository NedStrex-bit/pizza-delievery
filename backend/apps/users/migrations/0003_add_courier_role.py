from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("users", "0002_add_manager_role"),
    ]

    operations = [
        migrations.AlterField(
            model_name="user",
            name="role",
            field=models.CharField(
                choices=[
                    ("client", "Client"),
                    ("operator", "Operator"),
                    ("manager", "Manager"),
                    ("courier", "Courier"),
                    ("admin", "Admin"),
                ],
                default="client",
                max_length=20,
            ),
        ),
    ]

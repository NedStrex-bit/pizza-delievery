from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    initial = True

    dependencies = []

    operations = [
        migrations.CreateModel(
            name="Category",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("name", models.CharField(max_length=120)),
                ("slug", models.SlugField(max_length=120, unique=True)),
                ("sort_order", models.PositiveIntegerField(default=0)),
                ("is_active", models.BooleanField(default=True)),
            ],
            options={"ordering": ["sort_order", "name"]},
        ),
        migrations.CreateModel(
            name="Product",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("name", models.CharField(max_length=150)),
                ("slug", models.SlugField(max_length=150, unique=True)),
                ("description", models.TextField(blank=True)),
                ("image", models.ImageField(blank=True, upload_to="products")),
                ("is_active", models.BooleanField(default=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                (
                    "category",
                    models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="products", to="catalog.category"),
                ),
            ],
            options={"ordering": ["name"]},
        ),
        migrations.CreateModel(
            name="Topping",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("name", models.CharField(max_length=120)),
                ("slug", models.SlugField(max_length=120, unique=True)),
                ("price", models.DecimalField(decimal_places=2, max_digits=7)),
                ("is_active", models.BooleanField(default=True)),
            ],
            options={"ordering": ["name"]},
        ),
        migrations.CreateModel(
            name="ProductVariant",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("name", models.CharField(max_length=120)),
                (
                    "size",
                    models.CharField(choices=[("S", "Small"), ("M", "Medium"), ("L", "Large")], max_length=1),
                ),
                (
                    "dough",
                    models.CharField(choices=[("thin", "Thin"), ("traditional", "Traditional")], max_length=20),
                ),
                ("sku", models.CharField(max_length=60, unique=True)),
                ("base_price", models.DecimalField(decimal_places=2, max_digits=8)),
                ("weight", models.PositiveIntegerField(help_text="grams")),
                ("calories", models.PositiveIntegerField(help_text="kcal")),
                ("is_active", models.BooleanField(default=True)),
                (
                    "product",
                    models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="variants", to="catalog.product"),
                ),
            ],
            options={"ordering": ["product", "size", "dough"]},
        ),
        migrations.CreateModel(
            name="ProductToppingRule",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("is_allowed", models.BooleanField(default=True)),
                (
                    "product",
                    models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="topping_rules", to="catalog.product"),
                ),
                (
                    "topping",
                    models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="product_rules", to="catalog.topping"),
                ),
            ],
            options={"unique_together": {("product", "topping")}},
        ),
    ]

from django.db import models


class Category(models.Model):
    name = models.CharField(max_length=120)
    slug = models.SlugField(max_length=120, unique=True)
    sort_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["sort_order", "name"]

    def __str__(self) -> str:
        return self.name


class Product(models.Model):
    category = models.ForeignKey(Category, on_delete=models.CASCADE, related_name="products")
    name = models.CharField(max_length=150)
    slug = models.SlugField(max_length=150, unique=True)
    description = models.TextField(blank=True)
    image = models.ImageField(upload_to="products", blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

    def __str__(self) -> str:
        return self.name


class ProductVariant(models.Model):
    class Size(models.TextChoices):
        SMALL = "S", "Small"
        MEDIUM = "M", "Medium"
        LARGE = "L", "Large"

    class Dough(models.TextChoices):
        THIN = "thin", "Thin"
        TRADITIONAL = "traditional", "Traditional"

    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="variants")
    name = models.CharField(max_length=120)
    size = models.CharField(max_length=1, choices=Size.choices)
    dough = models.CharField(max_length=20, choices=Dough.choices)
    sku = models.CharField(max_length=60, unique=True)
    base_price = models.DecimalField(max_digits=8, decimal_places=2)
    weight = models.PositiveIntegerField(help_text="grams")
    calories = models.PositiveIntegerField(help_text="kcal")
    is_active = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["product", "size", "dough"]

    def __str__(self) -> str:
        return f"{self.product} - {self.name}"


class Topping(models.Model):
    name = models.CharField(max_length=120)
    slug = models.SlugField(max_length=120, unique=True)
    price = models.DecimalField(max_digits=7, decimal_places=2)
    is_active = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

    def __str__(self) -> str:
        return self.name


class ProductToppingRule(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="topping_rules")
    topping = models.ForeignKey(Topping, on_delete=models.CASCADE, related_name="product_rules")
    is_allowed = models.BooleanField(default=True)

    class Meta:
        unique_together = ("product", "topping")

    def __str__(self) -> str:
        return f"{self.product} - {self.topping}"

from django.core.management.base import BaseCommand
from django.utils.text import slugify
from apps.catalog.models import Category, Product, ProductVariant, Topping, ProductToppingRule


class Command(BaseCommand):
    help = "Seed demo catalog data"

    def handle(self, *args, **options):
        pizzas, _ = Category.objects.get_or_create(
            slug="pizzas",
            defaults={"name": "Пиццы", "sort_order": 1},
        )
        drinks, _ = Category.objects.get_or_create(
            slug="drinks",
            defaults={"name": "Напитки", "sort_order": 2},
        )

        pepperoni, _ = Product.objects.get_or_create(
            slug="pepperoni",
            defaults={
                "category": pizzas,
                "name": "Пепперони",
                "description": "Острая колбаска, сыр и томатный соус.",
            },
        )
        margherita, _ = Product.objects.get_or_create(
            slug="margherita",
            defaults={
                "category": pizzas,
                "name": "Маргарита",
                "description": "Сыр моцарелла и базилик.",
            },
        )
        cola, _ = Product.objects.get_or_create(
            slug="cola",
            defaults={
                "category": drinks,
                "name": "Кола",
                "description": "0.5L бутылка",
            },
        )

        for product in [pepperoni, margherita]:
            ProductVariant.objects.get_or_create(
                sku=f"{product.slug}-s-thin",
                defaults={
                    "product": product,
                    "name": "Маленькая",
                    "size": ProductVariant.Size.SMALL,
                    "dough": ProductVariant.Dough.THIN,
                    "base_price": 350,
                    "weight": 380,
                    "calories": 880,
                },
            )
            ProductVariant.objects.get_or_create(
                sku=f"{product.slug}-m-trad",
                defaults={
                    "product": product,
                    "name": "Средняя",
                    "size": ProductVariant.Size.MEDIUM,
                    "dough": ProductVariant.Dough.TRADITIONAL,
                    "base_price": 450,
                    "weight": 520,
                    "calories": 1180,
                },
            )

        ProductVariant.objects.get_or_create(
            sku="cola-05",
            defaults={
                "product": cola,
                "name": "0.5L",
                "size": ProductVariant.Size.SMALL,
                "dough": ProductVariant.Dough.TRADITIONAL,
                "base_price": 120,
                "weight": 500,
                "calories": 210,
            },
        )

        mushrooms, _ = Topping.objects.get_or_create(
            slug="mushrooms",
            defaults={"name": "Грибы", "price": 50},
        )
        extra_cheese, _ = Topping.objects.get_or_create(
            slug="extra-cheese",
            defaults={"name": "Доп. сыр", "price": 70},
        )

        for topping in [mushrooms, extra_cheese]:
            ProductToppingRule.objects.get_or_create(product=pepperoni, topping=topping, defaults={"is_allowed": True})
            ProductToppingRule.objects.get_or_create(product=margherita, topping=topping, defaults={"is_allowed": True})

        self.stdout.write(self.style.SUCCESS("Demo catalog seeded"))

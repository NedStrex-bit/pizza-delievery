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
        combo, _ = Category.objects.get_or_create(
            slug="combo",
            defaults={"name": "Комбо", "sort_order": 3},
        )
        snacks, _ = Category.objects.get_or_create(
            slug="snacks",
            defaults={"name": "Закуски", "sort_order": 4},
        )
        coffee, _ = Category.objects.get_or_create(
            slug="coffee",
            defaults={"name": "Кофе", "sort_order": 5},
        )
        desserts, _ = Category.objects.get_or_create(
            slug="desserts",
            defaults={"name": "Десерты", "sort_order": 6},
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
        two_drinks, _ = Product.objects.get_or_create(
            slug="two-drinks",
            defaults={
                "category": drinks,
                "name": "2 напитка",
                "description": "Набор из двух напитков 0.5 л.",
            },
        )
        combo_family, _ = Product.objects.get_or_create(
            slug="family-combo",
            defaults={
                "category": combo,
                "name": "Семейное комбо",
                "description": "2 пиццы 30 см и напиток 1 л.",
            },
        )
        combo_party, _ = Product.objects.get_or_create(
            slug="party-combo",
            defaults={
                "category": combo,
                "name": "Комбо для компании",
                "description": "3 пиццы 30 см и 2 соуса.",
            },
        )
        combo_three_medium, _ = Product.objects.get_or_create(
            slug="combo-3-medium",
            defaults={
                "category": combo,
                "name": "Комбо 3 средних пиццы",
                "description": "Три пиццы среднего размера.",
            },
        )
        nuggets, _ = Product.objects.get_or_create(
            slug="chicken-nuggets",
            defaults={
                "category": snacks,
                "name": "Наггетсы",
                "description": "Хрустящие куриные наггетсы.",
            },
        )
        fries, _ = Product.objects.get_or_create(
            slug="fries",
            defaults={
                "category": snacks,
                "name": "Картофель фри",
                "description": "Классический картофель фри.",
            },
        )
        americano, _ = Product.objects.get_or_create(
            slug="americano",
            defaults={
                "category": coffee,
                "name": "Американо",
                "description": "Классический черный кофе.",
            },
        )
        cappuccino, _ = Product.objects.get_or_create(
            slug="cappuccino",
            defaults={
                "category": coffee,
                "name": "Капучино",
                "description": "Кофе с молочной пеной.",
            },
        )
        brownie, _ = Product.objects.get_or_create(
            slug="brownie",
            defaults={
                "category": desserts,
                "name": "Брауни",
                "description": "Шоколадный десерт.",
            },
        )
        cheesecake, _ = Product.objects.get_or_create(
            slug="cheesecake",
            defaults={
                "category": desserts,
                "name": "Чизкейк",
                "description": "Нежный сливочный десерт.",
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
        ProductVariant.objects.get_or_create(
            sku="two-drinks-05",
            defaults={
                "product": two_drinks,
                "name": "2 x 0.5L",
                "size": ProductVariant.Size.MEDIUM,
                "dough": ProductVariant.Dough.TRADITIONAL,
                "base_price": 149,
                "weight": 1000,
                "calories": 420,
            },
        )

        for product, price in [
            (combo_family, 1290),
            (combo_party, 1690),
            (combo_three_medium, 1390),
            (nuggets, 219),
            (fries, 159),
            (americano, 149),
            (cappuccino, 189),
            (brownie, 179),
            (cheesecake, 199),
        ]:
            ProductVariant.objects.get_or_create(
                sku=f"{product.slug}-std",
                defaults={
                    "product": product,
                    "name": "Стандарт",
                    "size": ProductVariant.Size.MEDIUM,
                    "dough": ProductVariant.Dough.TRADITIONAL,
                    "base_price": price,
                    "weight": 300,
                    "calories": 400,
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

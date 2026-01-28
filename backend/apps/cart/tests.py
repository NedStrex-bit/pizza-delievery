from decimal import Decimal
from django.urls import reverse
from rest_framework.test import APITestCase
from rest_framework import status

from apps.catalog.models import Category, Product, ProductVariant, Topping
from apps.users.models import User
from apps.cart.models import Cart


class CartTests(APITestCase):
    def setUp(self):
        category = Category.objects.create(name="Пиццы", slug="pizzas")
        product = Product.objects.create(category=category, name="Маргарита", slug="margherita")
        self.variant = ProductVariant.objects.create(
            product=product,
            name="Средняя",
            size=ProductVariant.Size.MEDIUM,
            dough=ProductVariant.Dough.TRADITIONAL,
            sku="marg-m-trad",
            base_price=Decimal("400.00"),
            weight=500,
            calories=1000,
        )
        self.topping = Topping.objects.create(name="Сыр", slug="cheese", price=Decimal("50.00"))

    def test_guest_cart_created(self):
        response = self.client.get("/api/cart")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("cart_token", response.cookies)

    def test_add_item_and_totals(self):
        response = self.client.post(
            "/api/cart/items",
            {"variant_id": self.variant.id, "qty": 2, "toppings": [self.topping.id]},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["subtotal"], "800.00")
        self.assertEqual(response.data["toppings_total"], "100.00")
        self.assertEqual(response.data["total"], "900.00")

    def test_merge_on_login(self):
        guest_response = self.client.post(
            "/api/cart/items",
            {"variant_id": self.variant.id, "qty": 1, "toppings": []},
            format="json",
        )
        cart_token = guest_response.cookies.get("cart_token").value

        user = User.objects.create_user(email="user@example.com", password="secret123")

        self.client.cookies["cart_token"] = cart_token
        login_response = self.client.post(
            "/api/auth/login",
            {"email": "user@example.com", "password": "secret123"},
            format="json",
        )
        self.assertEqual(login_response.status_code, status.HTTP_200_OK)

        cart = Cart.objects.get(user=user)
        self.assertEqual(cart.items.count(), 1)
        self.assertFalse(Cart.objects.filter(token=cart_token).exists())

from decimal import Decimal
from rest_framework import status
from rest_framework.test import APITestCase

from apps.cart.models import Cart
from apps.catalog.models import Category, Product, ProductVariant, Topping
from apps.orders.models import Order
from apps.users.models import User


class OrderFlowTests(APITestCase):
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

    def test_order_creation_clears_cart_and_snapshots(self):
        add_response = self.client.post(
            "/api/cart/items",
            {"variant_id": self.variant.id, "qty": 2, "toppings": [self.topping.id]},
            format="json",
        )
        self.assertEqual(add_response.status_code, status.HTTP_201_CREATED)
        cart_token = add_response.cookies.get("cart_token").value
        self.client.cookies["cart_token"] = cart_token

        payload = {
            "contact_name": "Иван",
            "contact_phone": "+7 999 123-45-67",
            "delivery_type": "delivery",
            "address_snapshot": {"city": "Москва", "street": "Тверская", "house": "1"},
            "comment": "Позвонить за 5 мин",
        }
        response = self.client.post("/api/orders", payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        order = Order.objects.get(id=response.data["id"])
        self.assertEqual(order.items.count(), 1)
        item = order.items.first()
        self.assertEqual(item.product_name_snapshot, "Маргарита")
        self.assertEqual(item.base_price_snapshot, Decimal("400.00"))
        self.assertEqual(item.toppings_snapshot[0]["name"], "Сыр")

        cart = Cart.objects.get(token=cart_token)
        self.assertEqual(cart.items.count(), 0)

    def test_operator_can_update_status(self):
        order = Order.objects.create(
            contact_name="Test",
            delivery_type="delivery",
            subtotal=Decimal("0.00"),
            total=Decimal("0.00"),
            discount=Decimal("0.00"),
            delivery_fee=Decimal("0.00"),
        )
        operator = User.objects.create_user(email="operator@example.com", password="secret123", role="operator")

        self.client.force_authenticate(user=operator)
        response = self.client.patch(
            f"/api/admin/orders/{order.id}/status",
            {"status": "CONFIRMED", "comment": "ok"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        order.refresh_from_db()
        self.assertEqual(order.status, "CONFIRMED")
        self.assertEqual(order.status_history.count(), 1)

    def test_client_cannot_update_status(self):
        order = Order.objects.create(
            contact_name="Test",
            delivery_type="delivery",
            subtotal=Decimal("0.00"),
            total=Decimal("0.00"),
            discount=Decimal("0.00"),
            delivery_fee=Decimal("0.00"),
        )
        user = User.objects.create_user(email="user@example.com", password="secret123")
        self.client.force_authenticate(user=user)
        response = self.client.patch(
            f"/api/admin/orders/{order.id}/status",
            {"status": "CONFIRMED"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

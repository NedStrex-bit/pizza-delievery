from django.urls import reverse
from rest_framework.test import APITestCase
from rest_framework import status


class AuthFlowTests(APITestCase):
    def test_register_and_login(self):
        register_url = reverse("auth-register")
        payload = {"email": "user@example.com", "password": "secret123"}
        response = self.client.post(register_url, payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        login_url = reverse("auth-login")
        response = self.client.post(login_url, payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)

    def test_me_requires_token(self):
        me_url = reverse("me")
        response = self.client.get(me_url)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

        register_url = reverse("auth-register")
        payload = {"email": "user2@example.com", "password": "secret123"}
        self.client.post(register_url, payload, format="json")

        login_url = reverse("auth-login")
        login_response = self.client.post(login_url, payload, format="json")
        access = login_response.data["access"]

        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
        response = self.client.get(me_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["email"], payload["email"])

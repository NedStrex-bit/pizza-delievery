from django.contrib import admin
from django.http import HttpResponse
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from apps.menu.views import MenuItemViewSet
from apps.orders.views import (
    OrderCreateView,
    OrderDetailView,
    MeOrdersView,
    OperatorOrdersListView,
    OperatorOrderDetailView,
    OperatorOrderStatusUpdateView,
    OperatorOrdersStreamView,
    CourierOrdersAvailableView,
    CourierOrdersMineView,
    CourierOrderDetailView,
    CourierOrderClaimView,
    CourierOrderStatusUpdateView,
)
from apps.users import views as user_views
from apps.catalog.views import CategoryViewSet, ProductViewSet
from apps.catalog.admin_views import (
    CategoryAdminViewSet,
    ProductAdminViewSet,
    VariantAdminViewSet,
    ToppingAdminViewSet,
)
from apps.marketing.views import PromoCodeViewSet, DeliverySettingsView
from apps.cart.views import CartView, CartItemCreateView, CartItemUpdateDeleteView, ApplyPromocodeView

router = DefaultRouter()
router.register(r"menu-items", MenuItemViewSet, basename="menu-item")
router.register(r"categories", CategoryViewSet, basename="category")
router.register(r"products", ProductViewSet, basename="product")

admin_router = DefaultRouter()
admin_router.register(r"admin/categories", CategoryAdminViewSet, basename="admin-category")
admin_router.register(r"admin/products", ProductAdminViewSet, basename="admin-product")
admin_router.register(r"admin/variants", VariantAdminViewSet, basename="admin-variant")
admin_router.register(r"admin/toppings", ToppingAdminViewSet, basename="admin-topping")
admin_router.register(r"admin/promocodes", PromoCodeViewSet, basename="admin-promocode")

urlpatterns = [
    path("django-admin/", admin.site.urls),
    path("api/health/", lambda request: HttpResponse("ok")),
    path("api/auth/register", user_views.RegisterView.as_view(), name="auth-register"),
    path("api/auth/login", user_views.LoginView.as_view(), name="auth-login"),
    path("api/auth/refresh", user_views.RefreshView.as_view(), name="auth-refresh"),
    path("api/admin/auth/login", user_views.AdminLoginView.as_view(), name="admin-auth-login"),
    path("api/admin/auth/refresh", user_views.AdminRefreshView.as_view(), name="admin-auth-refresh"),
    path("api/courier/auth/login", user_views.CourierLoginView.as_view(), name="courier-auth-login"),
    path("api/courier/auth/refresh", user_views.CourierRefreshView.as_view(), name="courier-auth-refresh"),
    path("api/admin/staff", user_views.StaffListCreateView.as_view(), name="admin-staff"),
    path("api/admin/staff/<int:pk>", user_views.StaffDetailView.as_view(), name="admin-staff-detail"),
    path("api/me", user_views.MeView.as_view(), name="me"),
    path("api/me/addresses", user_views.AddressListCreateView.as_view(), name="address-list"),
    path("api/me/addresses/<int:pk>", user_views.AddressDetailView.as_view(), name="address-detail"),
    path("api/orders", OrderCreateView.as_view(), name="order-create"),
    path("api/orders/<int:pk>", OrderDetailView.as_view(), name="order-detail"),
    path("api/me/orders", MeOrdersView.as_view(), name="me-orders"),
    path("api/admin/orders", OperatorOrdersListView.as_view(), name="admin-orders"),
    path("api/admin/orders/<int:pk>", OperatorOrderDetailView.as_view(), name="admin-order-detail"),
    path("api/admin/orders/<int:pk>/status", OperatorOrderStatusUpdateView.as_view(), name="admin-order-status"),
    path("api/admin/orders/stream", OperatorOrdersStreamView.as_view(), name="admin-orders-stream"),
    path("api/courier/orders", CourierOrdersAvailableView.as_view(), name="courier-orders"),
    path("api/courier/orders/mine", CourierOrdersMineView.as_view(), name="courier-orders-mine"),
    path("api/courier/orders/<int:pk>", CourierOrderDetailView.as_view(), name="courier-order-detail"),
    path("api/courier/orders/<int:pk>/claim", CourierOrderClaimView.as_view(), name="courier-order-claim"),
    path("api/courier/orders/<int:pk>/status", CourierOrderStatusUpdateView.as_view(), name="courier-order-status"),
    path("api/admin/settings/delivery", DeliverySettingsView.as_view(), name="admin-delivery-settings"),
    path("api/cart", CartView.as_view(), name="cart"),
    path("api/cart/items", CartItemCreateView.as_view(), name="cart-item-create"),
    path("api/cart/items/<int:pk>", CartItemUpdateDeleteView.as_view(), name="cart-item-detail"),
    path("api/cart/apply-promocode", ApplyPromocodeView.as_view(), name="cart-apply-promocode"),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/", include(router.urls)),
    path("api/", include(admin_router.urls)),
]

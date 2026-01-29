import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AdminLayout } from "../layout/AdminLayout";
import { ProtectedRoute } from "../auth/ProtectedRoute";
import { LoginPage } from "../pages/LoginPage";
import { DashboardPage } from "../pages/DashboardPage";
import { OrdersListPage } from "../features/orders/OrdersListPage";
import { OrdersDetailPage } from "../features/orders/OrdersDetailPage";
import { OrdersBoardPage } from "../features/orders/OrdersBoardPage";
import { CategoriesPage } from "../features/catalog/CategoriesPage";
import { ProductsListPage } from "../features/catalog/ProductsListPage";
import { ProductDetailPage } from "../features/catalog/ProductDetailPage";
import { PromosPage } from "../features/promos/PromosPage";
import { DeliverySettingsPage } from "../features/settings/DeliverySettingsPage";
import { StaffPage } from "../features/staff/StaffPage";
import { ForbiddenPage } from "../pages/ForbiddenPage";
import { NotFoundPage } from "../pages/NotFoundPage";

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forbidden" element={<ForbiddenPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute roles={["operator", "manager", "admin"]}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route
          path="dashboard"
          element={
            <ProtectedRoute roles={["operator", "manager", "admin"]}>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="orders"
          element={
            <ProtectedRoute roles={["operator", "admin"]}>
              <OrdersListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="orders/board"
          element={
            <ProtectedRoute roles={["operator", "admin"]}>
              <OrdersBoardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="orders/:id"
          element={
            <ProtectedRoute roles={["operator", "admin"]}>
              <OrdersDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="catalog"
          element={<Navigate to="/catalog/products" replace />}
        />
        <Route
          path="catalog/categories"
          element={
            <ProtectedRoute roles={["manager", "admin"]}>
              <CategoriesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="catalog/products"
          element={
            <ProtectedRoute roles={["manager", "admin"]}>
              <ProductsListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="catalog/products/:id"
          element={
            <ProtectedRoute roles={["manager", "admin"]}>
              <ProductDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="promos"
          element={
            <ProtectedRoute roles={["manager", "admin"]}>
              <PromosPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="settings"
          element={
            <ProtectedRoute roles={["manager", "admin"]}>
              <DeliverySettingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="staff"
          element={
            <ProtectedRoute roles={["admin"]}>
              <StaffPage />
            </ProtectedRoute>
          }
        />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

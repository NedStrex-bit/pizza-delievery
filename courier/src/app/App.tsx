import React from "react";
import { Navigate, Route, Routes, Link } from "react-router-dom";
import { Box, Button, Container, Stack, Typography } from "@mui/material";
import { LoginPage } from "../pages/LoginPage";
import { OrdersPage } from "../pages/OrdersPage";
import { OrderDetailPage } from "../pages/OrderDetailPage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { ProtectedRoute } from "../auth/ProtectedRoute";
import { useAuth } from "../auth/AuthProvider";

function Shell({ children }: { children: React.ReactNode }) {
  const { logout, user } = useAuth();
  return (
    <Container sx={{ py: 3 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h5">Courier Panel</Typography>
          <Typography variant="body2" color="text.secondary">
            {user?.email}
          </Typography>
        </Box>
        <Stack direction="row" spacing={2}>
          <Button component={Link} to="/orders" variant="outlined">Заказы</Button>
          <Button onClick={logout} color="error" variant="contained">Выйти</Button>
        </Stack>
      </Stack>
      {children}
    </Container>
  );
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Shell>
              <Navigate to="/orders" replace />
            </Shell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/orders"
        element={
          <ProtectedRoute>
            <Shell>
              <OrdersPage />
            </Shell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/orders/:id"
        element={
          <ProtectedRoute>
            <Shell>
              <OrderDetailPage />
            </Shell>
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

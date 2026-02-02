import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Box, Button, Chip, Divider, Stack, Tab, Tabs, Typography } from "@mui/material";
import { useAvailableOrders, useClaimOrder, useMyOrders } from "../features/orders/hooks";

export function OrdersPage() {
  const [tab, setTab] = useState(0);
  const available = useAvailableOrders();
  const mine = useMyOrders();
  const claimMutation = useClaimOrder();

  const orders = tab === 0 ? available.data || [] : mine.data || [];

  return (
    <Box>
      <Typography variant="h6" sx={{ mb: 2 }}>
        Заказы
      </Typography>
      <Tabs value={tab} onChange={(_, value) => setTab(value)}>
        <Tab label={`Доступные (${available.data?.length || 0})`} />
        <Tab label={`Мои (${mine.data?.length || 0})`} />
      </Tabs>
      <Divider sx={{ mb: 2 }} />

      <Stack spacing={2}>
        {orders.map((order) => (
          <Box key={order.id} sx={{ p: 2, borderRadius: 2, background: "#fff", boxShadow: 2 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="subtitle1">Заказ #{order.id}</Typography>
              <Chip label={order.status} color="primary" size="small" />
            </Stack>
            <Typography variant="body2" color="text.secondary">
              {new Date(order.created_at).toLocaleString()} · {order.address_short || "—"}
            </Typography>
            <Typography variant="body2">Контакт: {order.contact_name} · {order.contact_phone}</Typography>
            <Typography variant="body2">Оплата: {order.payment_method}</Typography>
            <Typography variant="subtitle2">Сумма: {order.total} ₽</Typography>
            <Stack direction="row" spacing={2} sx={{ mt: 1 }}>
              <Button component={Link} to={`/orders/${order.id}`} variant="outlined">
                Открыть
              </Button>
              {tab === 0 && (
                <Button
                  variant="contained"
                  onClick={() => claimMutation.mutate(order.id)}
                  disabled={claimMutation.isPending}
                >
                  Взять
                </Button>
              )}
            </Stack>
          </Box>
        ))}
        {orders.length === 0 && <Typography>Нет заказов</Typography>}
      </Stack>
    </Box>
  );
}

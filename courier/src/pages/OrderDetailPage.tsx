import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Box, Button, Divider, Stack, TextField, Typography } from "@mui/material";
import { useOrderDetail, useUpdateOrderStatus } from "../features/orders/hooks";
import type { OrderStatus } from "../features/orders/types";

const transitions: Record<OrderStatus, OrderStatus[]> = {
  AVAILABLE_FOR_COURIER: [],
  ASSIGNED: ["PICKED_UP", "FAILED"],
  PICKED_UP: ["ON_THE_WAY", "FAILED"],
  ON_THE_WAY: ["DELIVERED", "FAILED"],
  DELIVERED: [],
  FAILED: []
};

export function OrderDetailPage() {
  const { id } = useParams();
  const orderId = Number(id);
  const navigate = useNavigate();
  const { data, isLoading, error } = useOrderDetail(orderId);
  const mutation = useUpdateOrderStatus();
  const [failComment, setFailComment] = useState("");

  if (isLoading) {
    return <Typography>Загрузка...</Typography>;
  }
  if (error || !data) {
    return <Typography>Не удалось загрузить заказ.</Typography>;
  }

  const actions = transitions[data.status] || [];

  const handleStatus = (status: OrderStatus) => {
    if (status === "FAILED" && !failComment) return;
    mutation.mutate({ id: data.id, status, comment: status === "FAILED" ? failComment : undefined });
  };

  return (
    <Box>
      <Button variant="outlined" onClick={() => navigate("/orders")} sx={{ mb: 2 }}>
        Назад
      </Button>
      <Typography variant="h5">Заказ #{data.id}</Typography>
      <Typography variant="body2" color="text.secondary">
        {new Date(data.created_at).toLocaleString()}
      </Typography>

      <Stack spacing={2} sx={{ mt: 2 }}>
        <Box sx={{ p: 2, background: "#fff", borderRadius: 2 }}>
          <Typography variant="subtitle1">Контакт</Typography>
          <Typography>{data.contact_name}</Typography>
          <Typography>{data.contact_phone}</Typography>
        </Box>
        <Box sx={{ p: 2, background: "#fff", borderRadius: 2 }}>
          <Typography variant="subtitle1">Адрес</Typography>
          <Typography>{data.address_full || "—"}</Typography>
        </Box>
        <Box sx={{ p: 2, background: "#fff", borderRadius: 2 }}>
          <Typography variant="subtitle1">Позиции</Typography>
          <Divider sx={{ my: 1 }} />
          {data.items.map((item) => (
            <Box key={item.id} sx={{ mb: 1 }}>
              <Typography>{item.name}</Typography>
              <Typography variant="body2" color="text.secondary">
                {item.variant_label} · {item.qty} × {item.base_price} ₽ = {item.line_total} ₽
              </Typography>
              {item.toppings?.length ? (
                <Typography variant="body2" color="text.secondary">
                  Добавки: {item.toppings.map((t) => `${t.name} (${t.price} ₽)`).join(", ")}
                </Typography>
              ) : null}
            </Box>
          ))}
          <Typography variant="subtitle2">Итого: {data.total} ₽</Typography>
        </Box>
      </Stack>

      <Box sx={{ mt: 3, p: 2, background: "#fff", borderRadius: 2 }}>
        <Typography variant="subtitle1">Статусы</Typography>
        <Stack direction="row" spacing={2} sx={{ mt: 1, flexWrap: "wrap" }}>
          {actions.map((status) => (
            <Button key={status} variant="contained" onClick={() => handleStatus(status)} disabled={mutation.isPending}>
              {status}
            </Button>
          ))}
        </Stack>
        {actions.includes("FAILED") && (
          <Stack sx={{ mt: 2 }}>
            <TextField
              label="Причина (обязательно для FAILED)"
              value={failComment}
              onChange={(event) => setFailComment(event.target.value)}
            />
          </Stack>
        )}
      </Box>
    </Box>
  );
}

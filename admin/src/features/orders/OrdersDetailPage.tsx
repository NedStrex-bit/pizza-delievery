import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Skeleton,
  Stack,
  TextField,
  Typography
} from "@mui/material";
import { useSnackbar } from "notistack";
import { useOrderDetail, useSetOrderStatus } from "./hooks";
import type { OrderStatus } from "./types";
import "./orders.css";

const statusColor: Record<OrderStatus, "default" | "primary" | "success" | "warning" | "error" | "info"> = {
  NEW: "info",
  CONFIRMED: "primary",
  COOKING: "warning",
  ON_THE_WAY: "info",
  DELIVERED: "success",
  CANCELED: "error"
};

function getAvailableActions(status: OrderStatus) {
  switch (status) {
    case "NEW":
      return ["CONFIRMED", "CANCELED"] as OrderStatus[];
    case "CONFIRMED":
      return ["COOKING", "CANCELED"] as OrderStatus[];
    case "COOKING":
      return ["ON_THE_WAY", "CANCELED"] as OrderStatus[];
    case "ON_THE_WAY":
      return ["DELIVERED", "CANCELED"] as OrderStatus[];
    default:
      return [] as OrderStatus[];
  }
}

export function OrdersDetailPage() {
  const { id } = useParams();
  const orderId = Number(id);
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const { data, isLoading, isError, error } = useOrderDetail(orderId);

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelComment, setCancelComment] = useState("");

  const mutation = useSetOrderStatus();

  const actions = useMemo(() => {
    if (!data) return [];
    if (data.next_statuses?.length) return data.next_statuses;
    return getAvailableActions(data.status);
  }, [data]);

  const handleStatus = useCallback(
    (status: OrderStatus) => {
      if (!data) return;
      mutation.mutate(
        { id: data.id, status },
        {
          onError: () => enqueueSnackbar("Не удалось обновить статус", { variant: "error" }),
          onSuccess: () => enqueueSnackbar("Status updated", { variant: "success" })
        }
      );
    },
    [data, enqueueSnackbar, mutation]
  );

  const handleCancel = () => {
    if (!data) return;
    mutation.mutate(
      { id: data.id, status: "CANCELED", comment: cancelComment },
      {
        onError: () => enqueueSnackbar("Не удалось обновить статус", { variant: "error" }),
        onSuccess: () => enqueueSnackbar("Status updated", { variant: "success" })
      }
    );
    setCancelOpen(false);
    setCancelComment("");
  };

  const handlePrint = () => {
    window.print();
  };

  useEffect(() => {
    if (!data) return;
    const handler = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        return;
      }
      const map: Record<string, OrderStatus> = {
        "1": "CONFIRMED",
        "2": "COOKING",
        "3": "ON_THE_WAY",
        "4": "DELIVERED",
        "5": "CANCELED"
      };
      const next = map[event.key];
      if (!next) return;
      const available = actions.includes(next);
      if (!available) return;
      event.preventDefault();
      if (next === "CANCELED") {
        setCancelOpen(true);
      } else {
        handleStatus(next);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [actions, data, handleStatus]);

  if (isError) {
    throw error;
  }

  if (isLoading) {
    return (
      <Box>
        <Stack direction="row" spacing={2} justifyContent="space-between" alignItems="center">
          <Skeleton variant="text" width={240} height={48} />
          <Stack direction="row" spacing={1}>
            <Skeleton variant="rectangular" width={120} height={36} />
            <Skeleton variant="rectangular" width={90} height={36} />
          </Stack>
        </Stack>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2} sx={{ mt: 3 }}>
          {Array.from({ length: 4 }).map((_, index) => (
            <Box key={index} className="card">
              <Skeleton variant="text" width={160} />
              <Skeleton variant="text" width="80%" />
              <Skeleton variant="text" width="60%" />
            </Box>
          ))}
        </Stack>
      </Box>
    );
  }

  if (!data) {
    return <Typography>Заказ не найден</Typography>;
  }

  return (
    <Box className="order-detail">
      <Stack direction={{ xs: "column", md: "row" }} spacing={2} justifyContent="space-between" alignItems="flex-start">
        <Box>
          <Typography variant="h4">Заказ №{data.number}</Typography>
          <Stack direction="row" spacing={1} sx={{ mt: 1 }} alignItems="center">
            <Chip label={data.status} color={statusColor[data.status]} />
            <Typography variant="body2">{new Date(data.created_at).toLocaleString()}</Typography>
          </Stack>
        </Box>
        <Stack direction="row" spacing={1} className="no-print">
          <Button variant="outlined" onClick={() => navigate("/orders")}>Back to orders</Button>
          <Button variant="contained" onClick={handlePrint}>Print</Button>
        </Stack>
      </Stack>

      <Stack direction={{ xs: "column", md: "row" }} spacing={2} sx={{ mt: 3 }}>
        <Box className="card">
          <Typography variant="subtitle1">Контакт</Typography>
          <Typography>{data.contact_name}</Typography>
          <Typography>{data.contact_phone}</Typography>
        </Box>
        <Box className="card">
          <Typography variant="subtitle1">Доставка</Typography>
          <Typography>{data.delivery_type === "delivery" ? "Доставка" : "Самовывоз"}</Typography>
          <Typography>{data.address_full || "—"}</Typography>
        </Box>
        <Box className="card">
          <Typography variant="subtitle1">Комментарий</Typography>
          <Typography>{data.comment || "—"}</Typography>
        </Box>
        <Box className="card">
          <Typography variant="subtitle1">Суммы</Typography>
          <Typography>Подытог: {data.subtotal} ₽</Typography>
          <Typography>Скидка: {data.discount} ₽</Typography>
          <Typography>Доставка: {data.delivery_fee} ₽</Typography>
          <Typography variant="h6">Итого: {data.total} ₽</Typography>
        </Box>
      </Stack>

      <Box className="card" sx={{ mt: 3 }}>
        <Typography variant="h6">Позиции</Typography>
        <Divider sx={{ my: 2 }} />
          {data.items.map((item) => (
            <Box key={item.id} sx={{ mb: 2 }}>
            <Typography variant="subtitle1">{item.name}</Typography>
            <Typography variant="body2" color="text.secondary">{item.variant_label}</Typography>
            <Typography variant="body2">{item.qty} × {item.base_price} ₽ = {item.line_total} ₽</Typography>
            {item.toppings?.length ? (
              <Typography variant="body2" color="text.secondary">
                Добавки: {item.toppings.map((t) => `${t.name} (${t.price} ₽)`).join(", ")}
              </Typography>
            ) : null}
            </Box>
          ))}
      </Box>

      <Box className="card" sx={{ mt: 3 }}>
        <Typography variant="h6">История статусов</Typography>
        <Divider sx={{ my: 2 }} />
        <Stack spacing={1}>
          {data.status_history.length === 0 ? (
            <Typography variant="body2" color="text.secondary">Нет истории статусов</Typography>
          ) : (
            data.status_history.map((history) => (
              <Box key={history.id}>
                <Typography variant="body2">
                  {history.status} · {new Date(history.created_at).toLocaleString()}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {history.actor?.email ? `Оператор ${history.actor.email}` : "Система"}
                </Typography>
                {history.comment && <Typography variant="caption" display="block">{history.comment}</Typography>}
              </Box>
            ))
          )}
        </Stack>
      </Box>

      <Box className="card no-print" sx={{ mt: 3 }}>
        <Typography variant="h6">Действия</Typography>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2} sx={{ mt: 2 }}>
          {actions.map((status) => (
            <Button
              key={status}
              variant={status === "CANCELED" ? "outlined" : "contained"}
              color={status === "CANCELED" ? "error" : "primary"}
              onClick={() => (status === "CANCELED" ? setCancelOpen(true) : handleStatus(status))}
              disabled={mutation.isPending}
            >
              {status}
            </Button>
          ))}
        </Stack>
        <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: "block" }}>
          Быстрые клавиши: 1 Confirm · 2 Cooking · 3 On the way · 4 Delivered · 5 Cancel
        </Typography>
      </Box>

      <Dialog open={cancelOpen} onClose={() => setCancelOpen(false)}>
        <DialogTitle>Отмена заказа</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            label="Комментарий"
            fullWidth
            required
            value={cancelComment}
            onChange={(event) => setCancelComment(event.target.value)}
            margin="dense"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCancelOpen(false)}>Назад</Button>
          <Button
            color="error"
            variant="contained"
            onClick={handleCancel}
            disabled={!cancelComment || mutation.isPending}
          >
            Отменить заказ
          </Button>
        </DialogActions>
      </Dialog>

      <div className="printable">
        <h2>Заказ №{data.number}</h2>
        <p>Статус: {data.status}</p>
        <p>Контакт: {data.contact_name} · {data.contact_phone}</p>
        <p>Адрес: {data.address_full}</p>
        <ul>
          {data.items.map((item) => (
            <li key={item.id}>
              {item.name} — {item.qty} × {item.base_price} ₽ = {item.line_total} ₽
            </li>
          ))}
        </ul>
        <p>Итого: {data.total} ₽</p>
      </div>
    </Box>
  );
}

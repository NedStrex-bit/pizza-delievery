import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DndContext, DragEndEvent, useDroppable } from "@dnd-kit/core";
import { SortableContext, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Badge, Box, Card, CardContent, Chip, Skeleton, Stack, Typography } from "@mui/material";
import { useSnackbar } from "notistack";
import { useQueryClient } from "@tanstack/react-query";
import { useOrdersList, useSetOrderStatus } from "./hooks";
import type { Order, OrderStatus } from "./types";
import { setupOrdersRealtime, triggerNewOrderSound } from "./realtime";

const columns: OrderStatus[] = ["NEW", "CONFIRMED", "COOKING", "ON_THE_WAY"];
const urgentMinutes = 25;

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

function isValidTransition(from: OrderStatus, to: OrderStatus) {
  if (from === to) return true;
  return getAvailableActions(from).includes(to);
}

function OrderCard({ order }: { order: Order }) {
  const navigate = useNavigate();
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: order.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition
  };

  const created = new Date(order.created_at);
  const ageMinutes = (Date.now() - created.getTime()) / 60000;
  const urgent = ageMinutes > urgentMinutes;

  return (
    <Card
      ref={setNodeRef}
      style={style}
      sx={{ mb: 1.5, cursor: "grab" }}
      onClick={() => navigate(`/orders/${order.id}`)}
      {...attributes}
      {...listeners}
    >
      <CardContent sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography variant="subtitle1">#{order.number}</Typography>
          {urgent && <Chip label="Срочно" color="error" size="small" />}
        </Stack>
        <Typography variant="caption" color="text.secondary">
          {created.toLocaleTimeString()} · {order.delivery_type === "delivery" ? "Доставка" : "Самовывоз"}
        </Typography>
        <Typography variant="body2">{order.address_short || "—"}</Typography>
        <Typography variant="body2" color="text.secondary">
          {order.contact_phone} · {order.contact_name}
        </Typography>
        <Typography variant="subtitle2">{order.total} ₽</Typography>
      </CardContent>
    </Card>
  );
}

function Column({ id, orders }: { id: OrderStatus; orders: Order[] }) {
  const { setNodeRef } = useDroppable({ id });
  return (
    <Box ref={setNodeRef} sx={{ background: "#f7f7f7", borderRadius: 2, p: 2, minHeight: 420 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
        <Typography variant="subtitle2">{id}</Typography>
        <Badge color="primary" badgeContent={orders.length} />
      </Stack>
      <SortableContext items={orders.map((order) => order.id)}>
        {orders.map((order) => (
          <OrderCard key={order.id} order={order} />
        ))}
      </SortableContext>
    </Box>
  );
}

export function OrdersBoardPage() {
  const { enqueueSnackbar } = useSnackbar();
  const queryClient = useQueryClient();
  const [board, setBoard] = useState<Record<OrderStatus, Order[]>>({
    NEW: [],
    CONFIRMED: [],
    COOKING: [],
    ON_THE_WAY: [],
    DELIVERED: [],
    CANCELED: []
  });

  const draggingRef = useRef(false);

  const { data, isLoading, isError, error } = useOrdersList({ page_size: 200, refetchInterval: false });
  const mutation = useSetOrderStatus();

  const orders = Array.isArray(data) ? data : data?.results || [];

  if (isError) {
    throw error;
  }
  useEffect(() => {
    if (draggingRef.current) return;
    const next: Record<OrderStatus, Order[]> = {
      NEW: [],
      CONFIRMED: [],
      COOKING: [],
      ON_THE_WAY: [],
      DELIVERED: [],
      CANCELED: []
    };
    orders.forEach((order) => {
      if (next[order.status]) {
        next[order.status].push(order);
      }
    });
    setBoard(next);
  }, [orders]);

  useEffect(() => {
    return setupOrdersRealtime(queryClient, () => {
      enqueueSnackbar("Новый заказ", { variant: "info" });
      triggerNewOrderSound();
    });
  }, [enqueueSnackbar, queryClient]);

  const handleDragEnd = (event: DragEndEvent) => {
    draggingRef.current = false;
    const { active, over } = event;
    if (!over) return;

    const movedOrder = orders.find((item) => item.id === active.id);
    if (!movedOrder) return;

    const targetStatus = over.id as OrderStatus;
    if (!isValidTransition(movedOrder.status, targetStatus)) {
      enqueueSnackbar("Невалидный переход статуса", { variant: "warning" });
      return;
    }

    if (movedOrder.status !== targetStatus) {
      setBoard((current) => {
        const next = { ...current };
        next[movedOrder.status] = next[movedOrder.status].filter((item) => item.id !== movedOrder.id);
        next[targetStatus] = [{ ...movedOrder, status: targetStatus }, ...next[targetStatus]];
        return next;
      });
      mutation.mutate(
        { id: movedOrder.id, status: targetStatus },
        {
          onSuccess: () => enqueueSnackbar("Status updated", { variant: "success" })
        }
      );
    }
  };

  const handleDragStart = () => {
    draggingRef.current = true;
  };

  const visibleBoard = useMemo(() => {
    const view: Record<OrderStatus, Order[]> = {
      NEW: board.NEW,
      CONFIRMED: board.CONFIRMED,
      COOKING: board.COOKING,
      ON_THE_WAY: board.ON_THE_WAY,
      DELIVERED: [],
      CANCELED: []
    };
    return view;
  }, [board]);

  return (
    <Box>
      <Typography variant="h5" sx={{ mb: 2 }}>
        Orders Board
      </Typography>
      {isLoading ? (
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 2 }}>
          {columns.map((column) => (
            <Box key={column} sx={{ background: "#f7f7f7", borderRadius: 2, p: 2 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                <Typography variant="subtitle2">{column}</Typography>
                <Badge color="primary" badgeContent={0} />
              </Stack>
              <Stack spacing={1.5}>
                {Array.from({ length: 4 }).map((_, index) => (
                  <Skeleton key={index} variant="rectangular" height={92} />
                ))}
              </Stack>
            </Box>
          ))}
        </Box>
      ) : orders.length === 0 ? (
        <Box sx={{ background: "white", borderRadius: 2, p: 4 }}>
          <Typography variant="subtitle1">Нет активных заказов</Typography>
          <Typography variant="body2" color="text.secondary">Как только появится новый заказ, он отобразится здесь.</Typography>
        </Box>
      ) : (
      <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 2 }}>
          {columns.map((column) => (
            <Column key={column} id={column} orders={visibleBoard[column]} />
          ))}
        </Box>
      </DndContext>
      )}
    </Box>
  );
}

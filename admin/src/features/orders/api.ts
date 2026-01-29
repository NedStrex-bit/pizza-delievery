import { api } from "../../api/client";
import type { Order, OrderDetail, OrdersListResponse, OrderStatus } from "./types";

export async function fetchOrders(params: { status?: string; q?: string; page?: number; page_size?: number }) {
  const response = await api.get<OrdersListResponse | Order[]>("/admin/orders", { params });
  return response.data;
}

export async function fetchOrderById(id: number) {
  const response = await api.get<OrderDetail>(`/admin/orders/${id}`);
  return response.data;
}

export async function setOrderStatus(payload: { id: number; status: OrderStatus; comment?: string }) {
  const response = await api.patch<OrderDetail>(`/admin/orders/${payload.id}/status`, {
    status: payload.status,
    comment: payload.comment
  });
  return response.data;
}

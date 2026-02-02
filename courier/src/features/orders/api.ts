import { api } from "../../api/client";
import type { OrderDetail, OrderListItem, OrderStatus } from "./types";

export async function fetchAvailableOrders(): Promise<OrderListItem[]> {
  const response = await api.get<OrderListItem[]>("/courier/orders");
  return response.data;
}

export async function fetchMyOrders(): Promise<OrderListItem[]> {
  const response = await api.get<OrderListItem[]>("/courier/orders/mine");
  return response.data;
}

export async function fetchOrderById(id: number): Promise<OrderDetail> {
  const response = await api.get<OrderDetail>(`/courier/orders/${id}`);
  return response.data;
}

export async function claimOrder(id: number): Promise<OrderDetail> {
  const response = await api.post<OrderDetail>(`/courier/orders/${id}/claim`);
  return response.data;
}

export async function updateOrderStatus(payload: { id: number; status: OrderStatus; comment?: string }): Promise<OrderDetail> {
  const response = await api.patch<OrderDetail>(`/courier/orders/${payload.id}/status`, {
    status: payload.status,
    comment: payload.comment
  });
  return response.data;
}

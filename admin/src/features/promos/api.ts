import { api } from "../../api/client";
import type { PromoCode } from "./types";

export async function fetchPromocodes(): Promise<PromoCode[]> {
  const response = await api.get<PromoCode[]>("/admin/promocodes/");
  return response.data;
}

export async function createPromocode(payload: Partial<PromoCode>): Promise<PromoCode> {
  const response = await api.post<PromoCode>("/admin/promocodes/", payload);
  return response.data;
}

export async function updatePromocode(id: number, payload: Partial<PromoCode>): Promise<PromoCode> {
  const response = await api.patch<PromoCode>(`/admin/promocodes/${id}/`, payload);
  return response.data;
}

export async function deletePromocode(id: number): Promise<void> {
  await api.delete(`/admin/promocodes/${id}/`);
}

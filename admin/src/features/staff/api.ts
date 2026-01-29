import { api } from "../../api/client";
import type { StaffUser } from "./types";

export async function fetchStaff(): Promise<StaffUser[]> {
  const response = await api.get<StaffUser[]>("/admin/staff");
  return response.data;
}

export async function createStaff(payload: {
  email: string;
  role: string;
  is_active: boolean;
  password?: string;
}): Promise<StaffUser> {
  const response = await api.post<StaffUser>("/admin/staff", payload);
  return response.data;
}

export async function updateStaff(
  id: number,
  payload: Partial<Pick<StaffUser, "role" | "is_active">>
): Promise<StaffUser> {
  const response = await api.patch<StaffUser>(`/admin/staff/${id}`, payload);
  return response.data;
}

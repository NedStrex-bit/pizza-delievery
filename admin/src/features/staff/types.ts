export type StaffRole = "operator" | "manager" | "courier" | "admin";

export type StaffUser = {
  id: number;
  email: string;
  role: StaffRole;
  is_active: boolean;
  created_at: string;
  temp_password?: string;
};

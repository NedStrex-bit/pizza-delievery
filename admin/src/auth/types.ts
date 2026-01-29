export type Role = "operator" | "manager" | "admin";

export interface UserProfile {
  id: number;
  email: string;
  role: Role;
}

export interface AuthResponse {
  access: string;
  refresh: string;
  user: UserProfile;
}

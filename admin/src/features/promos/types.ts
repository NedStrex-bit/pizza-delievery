export type PromoType = "percent" | "fixed" | "free_delivery";

export interface PromoCode {
  id: number;
  code: string;
  type: PromoType;
  value: string;
  min_sum: string;
  expires_at: string | null;
  is_active: boolean;
  updated_at: string;
}

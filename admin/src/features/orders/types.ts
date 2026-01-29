export type OrderStatus = "NEW" | "CONFIRMED" | "COOKING" | "ON_THE_WAY" | "DELIVERED" | "CANCELED";

export interface Order {
  id: number;
  number: string;
  status: OrderStatus;
  created_at: string;
  total: string;
  delivery_type: "delivery" | "pickup";
  contact_name: string;
  contact_phone: string;
  address_short: string;
}

export interface OrderDetail extends Order {
  comment: string;
  address_full?: string;
  subtotal: string;
  discount: string;
  delivery_fee: string;
  items: Array<{
    id: number;
    name: string;
    variant_label: string;
    base_price: string;
    toppings: Array<{ name: string; price: string }>;
    qty: number;
    line_total: string;
  }>;
  status_history: Array<{
    id: number;
    status: OrderStatus;
    comment: string;
    created_at: string;
    actor?: { id: number; email: string; role?: string | null } | null;
  }>;
  next_statuses?: OrderStatus[];
}

export interface OrdersListResponse {
  results?: Order[];
  count?: number;
}

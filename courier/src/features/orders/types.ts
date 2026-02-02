export type OrderStatus =
  | "AVAILABLE_FOR_COURIER"
  | "ASSIGNED"
  | "PICKED_UP"
  | "ON_THE_WAY"
  | "DELIVERED"
  | "FAILED";

export type PaymentMethod = "ONLINE_CARD" | "CARD_ON_DELIVERY";

export type OrderListItem = {
  id: number;
  status: OrderStatus;
  created_at: string;
  total: string;
  delivery_type: "delivery" | "pickup";
  payment_method: PaymentMethod;
  contact_name: string;
  contact_phone: string;
  address_short: string;
};

export type OrderDetail = {
  id: number;
  status: OrderStatus;
  created_at: string;
  total: string;
  subtotal: string;
  discount: string;
  delivery_fee: string;
  delivery_type: "delivery" | "pickup";
  payment_method: PaymentMethod;
  contact_name: string;
  contact_phone: string;
  comment: string;
  address_full: string;
  items: Array<{
    id: number;
    name: string;
    variant_label: string;
    qty: number;
    base_price: string;
    toppings: Array<{ name: string; price: string }>;
    line_total: string;
  }>;
};

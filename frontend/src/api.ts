export interface MenuItem {
  id: number;
  name: string;
  description: string;
  price: string;
  is_available: boolean;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  sort_order: number;
}

export interface ProductVariant {
  id: number;
  name: string;
  size: "S" | "M" | "L";
  dough: "thin" | "traditional";
  sku: string;
  base_price: string;
  weight: number;
  calories: number;
}

export interface Topping {
  id: number;
  name: string;
  slug: string;
  price: string;
}

export interface ProductSummary {
  id: number;
  category: string;
  name: string;
  slug: string;
  description: string;
  image: string | null;
}

export interface ProductDetail extends ProductSummary {
  variants: ProductVariant[];
  toppings: Topping[];
}

export interface CartItem {
  id: number;
  variant: number;
  variant_name: string;
  quantity: number;
  toppings: number[];
  toppings_detail: Array<{ id: number; name: string; price: string }>;
  base_price: string;
  item_price_snapshot: string | null;
}

export interface CartResponse {
  id: number;
  items: CartItem[];
  subtotal: string;
  toppings_total: string;
  discount: string;
  total: string;
  message?: string;
}

export interface Address {
  id: number;
  city: string;
  street: string;
  house: string;
  apartment: string;
  entrance: string;
  floor: string;
  comment: string;
  created_at: string;
}

export interface OrderItemSnapshot {
  id: number;
  product_name_snapshot: string;
  variant_label_snapshot: string;
  base_price_snapshot: string;
  toppings_snapshot: Array<{ name: string; price: string }>;
  quantity: number;
  line_total: string;
}

export interface OrderStatusHistory {
  id: number;
  status: string;
  comment: string;
  created_at: string;
}

export interface OrderResponse {
  id: number;
  contact_name: string;
  contact_phone: string;
  contact_email: string;
  delivery_type: string;
  address_snapshot: Record<string, string>;
  comment: string;
  subtotal: string;
  discount: string;
  delivery_fee: string;
  total: string;
  status: string;
  created_at: string;
  items: OrderItemSnapshot[];
  status_history: OrderStatusHistory[];
}

export interface AuthTokens {
  access: string;
  refresh: string;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";

function getAuthHeaders() {
  const token = localStorage.getItem("access_token");
  const headers: HeadersInit = {};
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

export async function fetchCategories(): Promise<Category[]> {
  const response = await fetch(`${API_BASE}/categories/`);
  if (!response.ok) {
    throw new Error("Не удалось загрузить категории");
  }
  return response.json();
}

export async function fetchProducts(category?: string): Promise<ProductSummary[]> {
  const query = category ? `?category=${encodeURIComponent(category)}` : "";
  const response = await fetch(`${API_BASE}/products/${query}`);
  if (!response.ok) {
    throw new Error("Не удалось загрузить товары");
  }
  return response.json();
}

export async function fetchProduct(id: string): Promise<ProductDetail> {
  const response = await fetch(`${API_BASE}/products/${id}/`);
  if (!response.ok) {
    throw new Error("Не удалось загрузить товар");
  }
  return response.json();
}

export async function fetchCart(): Promise<CartResponse> {
  const response = await fetch(`${API_BASE}/cart`, {
    credentials: "include",
    headers: { ...getAuthHeaders() }
  });
  if (!response.ok) {
    throw new Error("Не удалось загрузить корзину");
  }
  return response.json();
}

export async function addCartItem(payload: { variant_id: number; qty: number; toppings: number[] }): Promise<CartResponse> {
  const response = await fetch(`${API_BASE}/cart/items`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const detail = errorData?.detail || "Не удалось добавить в корзину";
    throw new Error(detail);
  }
  return response.json();
}

export async function updateCartItem(id: number, qty: number): Promise<CartResponse> {
  const response = await fetch(`${API_BASE}/cart/items/${id}`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({ qty })
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const detail = errorData?.detail || "Не удалось обновить корзину";
    throw new Error(detail);
  }
  return response.json();
}

export async function deleteCartItem(id: number): Promise<CartResponse> {
  const response = await fetch(`${API_BASE}/cart/items/${id}`, {
    method: "DELETE",
    credentials: "include",
    headers: { ...getAuthHeaders() }
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const detail = errorData?.detail || "Не удалось удалить позицию";
    throw new Error(detail);
  }
  return response.json();
}

export async function applyPromocode(code: string): Promise<CartResponse> {
  const response = await fetch(`${API_BASE}/cart/apply-promocode`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({ code })
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const detail = errorData?.detail || "Не удалось применить промокод";
    throw new Error(detail);
  }
  return response.json();
}

export async function fetchMeAddresses(): Promise<Address[]> {
  const response = await fetch(`${API_BASE}/me/addresses`, {
    headers: { ...getAuthHeaders() }
  });
  if (!response.ok) {
    throw new Error("Не удалось загрузить адреса");
  }
  return response.json();
}

export async function createAddress(payload: Omit<Address, "id" | "created_at">): Promise<Address> {
  const response = await fetch(`${API_BASE}/me/addresses`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const detail = errorData?.detail || "Не удалось сохранить адрес";
    throw new Error(detail);
  }
  return response.json();
}

export async function createOrder(payload: {
  contact_name: string;
  contact_phone?: string;
  contact_email?: string;
  delivery_type: "delivery" | "pickup";
  address_snapshot?: Record<string, string>;
  comment?: string;
}): Promise<OrderResponse> {
  const response = await fetch(`${API_BASE}/orders`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const detail = errorData?.detail || "Не удалось оформить заказ";
    throw new Error(detail);
  }
  return response.json();
}

export async function fetchOrder(id: string): Promise<OrderResponse> {
  const response = await fetch(`${API_BASE}/orders/${id}`, {
    headers: { ...getAuthHeaders() }
  });
  if (!response.ok) {
    throw new Error("Не удалось загрузить заказ");
  }
  return response.json();
}

export async function fetchMyOrders(): Promise<OrderResponse[]> {
  const response = await fetch(`${API_BASE}/me/orders`, {
    headers: { ...getAuthHeaders() }
  });
  if (!response.ok) {
    throw new Error("Не удалось загрузить заказы");
  }
  return response.json();
}

export async function registerUser(payload: { email: string; password: string; phone?: string }): Promise<void> {
  const response = await fetch(`${API_BASE}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const detail = errorData?.detail || "Не удалось зарегистрироваться";
    throw new Error(detail);
  }
}

export async function loginUser(payload: { email: string; password: string }): Promise<AuthTokens> {
  const response = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const detail = errorData?.detail || "Не удалось войти";
    throw new Error(detail);
  }
  return response.json();
}

export async function fetchMenuItems(): Promise<MenuItem[]> {
  const response = await fetch(`${API_BASE}/menu-items/`);
  if (!response.ok) {
    throw new Error("Не удалось загрузить меню");
  }
  return response.json();
}

// Legacy createOrder removed (orders are created via cart checkout now)

export interface Category {
  id: number;
  name: string;
  slug: string;
  sort_order: number;
  is_active: boolean;
  updated_at: string;
}

export interface Topping {
  id: number;
  name: string;
  slug: string;
  price: string;
  is_active: boolean;
  updated_at: string;
}

export interface ProductVariant {
  id: number;
  product: number;
  name: string;
  size: string;
  dough: string;
  sku: string;
  base_price: string;
  weight: number;
  calories: number;
  is_active: boolean;
  updated_at: string;
}

export interface ProductListItem {
  id: number;
  name: string;
  slug: string;
  category: number;
  category_name: string;
  is_active: boolean;
  price_from: string;
  updated_at: string;
}

export interface ProductDetail {
  id: number;
  name: string;
  slug: string;
  description: string;
  category: number;
  is_active: boolean;
  image: string | null;
  updated_at: string;
  variants: ProductVariant[];
  allowed_toppings: Array<{ id: number; name: string; price: string }>;
}

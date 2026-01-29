import { api } from "../../api/client";
import type { Category, ProductDetail, ProductListItem, ProductVariant, Topping } from "./types";

export async function fetchCategories(): Promise<Category[]> {
  const response = await api.get<Category[]>("/admin/categories");
  return response.data;
}

export async function createCategory(payload: Partial<Category>): Promise<Category> {
  const response = await api.post<Category>("/admin/categories/", payload);
  return response.data;
}

export async function updateCategory(id: number, payload: Partial<Category>): Promise<Category> {
  const response = await api.patch<Category>(`/admin/categories/${id}/`, payload);
  return response.data;
}

export async function deleteCategory(id: number): Promise<void> {
  await api.delete(`/admin/categories/${id}/`);
}

export async function fetchProducts(): Promise<ProductListItem[]> {
  const response = await api.get<ProductListItem[]>("/admin/products/");
  return response.data;
}

export async function fetchProduct(id: number): Promise<ProductDetail> {
  const response = await api.get<ProductDetail>(`/admin/products/${id}/`);
  return response.data;
}

export async function createProduct(payload: Partial<ProductDetail>): Promise<ProductDetail> {
  const response = await api.post<ProductDetail>("/admin/products/", payload);
  return response.data;
}

export async function updateProduct(id: number, payload: Partial<ProductDetail>): Promise<ProductDetail> {
  const response = await api.patch<ProductDetail>(`/admin/products/${id}/`, payload);
  return response.data;
}

export async function uploadProductImage(id: number, file: File): Promise<{ image: string | null }> {
  const form = new FormData();
  form.append("image", file);
  const response = await api.post<{ image: string | null }>(`/admin/products/${id}/image/`, form, {
    headers: { "Content-Type": "multipart/form-data" }
  });
  return response.data;
}

export async function updateProductToppings(id: number, toppingIds: number[]): Promise<{ topping_ids: number[] }> {
  const response = await api.put<{ topping_ids: number[] }>(`/admin/products/${id}/toppings/`, {
    topping_ids: toppingIds
  });
  return response.data;
}

export async function fetchVariants(): Promise<ProductVariant[]> {
  const response = await api.get<ProductVariant[]>("/admin/variants/");
  return response.data;
}

export async function createVariant(payload: Partial<ProductVariant>): Promise<ProductVariant> {
  const response = await api.post<ProductVariant>("/admin/variants/", payload);
  return response.data;
}

export async function updateVariant(id: number, payload: Partial<ProductVariant>): Promise<ProductVariant> {
  const response = await api.patch<ProductVariant>(`/admin/variants/${id}/`, payload);
  return response.data;
}

export async function deleteVariant(id: number): Promise<void> {
  await api.delete(`/admin/variants/${id}/`);
}

export async function fetchToppings(): Promise<Topping[]> {
  const response = await api.get<Topping[]>("/admin/toppings/");
  return response.data;
}

export async function createTopping(payload: Partial<Topping>): Promise<Topping> {
  const response = await api.post<Topping>("/admin/toppings/", payload);
  return response.data;
}

export async function updateTopping(id: number, payload: Partial<Topping>): Promise<Topping> {
  const response = await api.patch<Topping>(`/admin/toppings/${id}/`, payload);
  return response.data;
}

export async function deleteTopping(id: number): Promise<void> {
  await api.delete(`/admin/toppings/${id}/`);
}

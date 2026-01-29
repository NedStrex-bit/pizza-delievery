import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createCategory,
  createProduct,
  createTopping,
  createVariant,
  deleteCategory,
  deleteTopping,
  deleteVariant,
  fetchCategories,
  fetchProduct,
  fetchProducts,
  fetchToppings,
  fetchVariants,
  updateCategory,
  updateProduct,
  updateProductToppings,
  updateTopping,
  updateVariant,
  uploadProductImage
} from "./api";

export function useCategories() {
  return useQuery({ queryKey: ["admin-categories"], queryFn: fetchCategories });
}

export function useProducts() {
  return useQuery({ queryKey: ["admin-products"], queryFn: fetchProducts });
}

export function useProduct(id: number) {
  return useQuery({ queryKey: ["admin-product", id], queryFn: () => fetchProduct(id), enabled: Number.isFinite(id) });
}

export function useToppings() {
  return useQuery({ queryKey: ["admin-toppings"], queryFn: fetchToppings });
}

export function useVariants() {
  return useQuery({ queryKey: ["admin-variants"], queryFn: fetchVariants });
}

export function useCategoryMutations() {
  const queryClient = useQueryClient();
  return {
    create: useMutation({
      mutationFn: createCategory,
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-categories"] })
    }),
    update: useMutation({
      mutationFn: ({ id, payload }: { id: number; payload: any }) => updateCategory(id, payload),
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-categories"] })
    }),
    remove: useMutation({
      mutationFn: deleteCategory,
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-categories"] })
    })
  };
}

export function useProductMutations() {
  const queryClient = useQueryClient();
  return {
    create: useMutation({
      mutationFn: createProduct,
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-products"] })
    }),
    update: useMutation({
      mutationFn: ({ id, payload }: { id: number; payload: any }) => updateProduct(id, payload),
      onSuccess: (_data, variables) => {
        queryClient.invalidateQueries({ queryKey: ["admin-product", variables.id] });
        queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      }
    }),
    uploadImage: useMutation({
      mutationFn: ({ id, file }: { id: number; file: File }) => uploadProductImage(id, file),
      onSuccess: (_data, variables) => queryClient.invalidateQueries({ queryKey: ["admin-product", variables.id] })
    }),
    updateToppings: useMutation({
      mutationFn: ({ id, toppingIds }: { id: number; toppingIds: number[] }) => updateProductToppings(id, toppingIds),
      onSuccess: (_data, variables) => queryClient.invalidateQueries({ queryKey: ["admin-product", variables.id] })
    })
  };
}

export function useVariantMutations() {
  const queryClient = useQueryClient();
  return {
    create: useMutation({
      mutationFn: createVariant,
      onSuccess: (_data, variables) => {
        queryClient.invalidateQueries({ queryKey: ["admin-product", variables.product] });
        queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      }
    }),
    update: useMutation({
      mutationFn: ({ id, payload }: { id: number; payload: any }) => updateVariant(id, payload),
      onSuccess: (_data, variables) => queryClient.invalidateQueries({ queryKey: ["admin-product", variables.payload.product] })
    }),
    remove: useMutation({
      mutationFn: deleteVariant,
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-products"] })
    })
  };
}

export function useToppingMutations() {
  const queryClient = useQueryClient();
  return {
    create: useMutation({
      mutationFn: createTopping,
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-toppings"] })
    }),
    update: useMutation({
      mutationFn: ({ id, payload }: { id: number; payload: any }) => updateTopping(id, payload),
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-toppings"] })
    }),
    remove: useMutation({
      mutationFn: deleteTopping,
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-toppings"] })
    })
  };
}

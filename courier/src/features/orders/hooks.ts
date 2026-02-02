import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { claimOrder, fetchAvailableOrders, fetchMyOrders, fetchOrderById, updateOrderStatus } from "./api";

export function useAvailableOrders() {
  return useQuery({ queryKey: ["courier-orders", "available"], queryFn: fetchAvailableOrders });
}

export function useMyOrders() {
  return useQuery({ queryKey: ["courier-orders", "mine"], queryFn: fetchMyOrders });
}

export function useOrderDetail(id: number) {
  return useQuery({ queryKey: ["courier-order", id], queryFn: () => fetchOrderById(id), enabled: Number.isFinite(id) });
}

export function useClaimOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: claimOrder,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["courier-orders"] });
    }
  });
}

export function useUpdateOrderStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateOrderStatus,
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["courier-order", variables.id] });
      queryClient.invalidateQueries({ queryKey: ["courier-orders"] });
    }
  });
}

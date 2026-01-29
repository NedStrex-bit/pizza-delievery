import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchOrderById, fetchOrders, setOrderStatus } from "./api";
import type { Order, OrderDetail, OrderStatus } from "./types";

export function useOrdersList(params: { status?: string; q?: string; page?: number; page_size?: number; refetchInterval?: number | false }) {
  const { refetchInterval, ...queryParams } = params;
  return useQuery({
    queryKey: ["admin-orders", queryParams],
    queryFn: () => fetchOrders(queryParams),
    refetchInterval,
    placeholderData: (previous) => previous
  });
}

export function useOrderDetail(id: number) {
  return useQuery({
    queryKey: ["admin-order", id],
    queryFn: () => fetchOrderById(id),
    enabled: Number.isFinite(id)
  });
}

export function useSetOrderStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: setOrderStatus,
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({ queryKey: ["admin-orders"] });
      const previousOrders = queryClient.getQueriesData({ queryKey: ["admin-orders"] });
      queryClient.setQueriesData({ queryKey: ["admin-orders"] }, (data: any) => {
        if (Array.isArray(data)) {
          return data.map((order) => (order.id === id ? { ...order, status } : order));
        }
        if (data?.results) {
          return {
            ...data,
            results: data.results.map((order: Order) => (order.id === id ? { ...order, status } : order))
          };
        }
        return data;
      });
      const previousDetail = queryClient.getQueryData(["admin-order", id]);
      queryClient.setQueryData(["admin-order", id], (current: any) => {
        if (!current) return current;
        return { ...current, status };
      });
      return { previousOrders, previousDetail };
    },
    onError: (_error, variables, context) => {
      if (context?.previousOrders) {
        context.previousOrders.forEach(([key, value]) => {
          queryClient.setQueryData(key, value as any);
        });
      }
      if (context?.previousDetail) {
        queryClient.setQueryData(["admin-order", variables.id], context.previousDetail as any);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      queryClient.invalidateQueries({ queryKey: ["admin-order"] });
    }
  });
}

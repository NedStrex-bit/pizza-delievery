import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Box, Chip, IconButton, MenuItem, Select, Skeleton, Stack, TextField, Typography } from "@mui/material";
import { DataGrid, GridColDef, GridOverlay } from "@mui/x-data-grid";
import { useSnackbar } from "notistack";
import { useOrdersList, useSetOrderStatus } from "./hooks";
import { useQueryClient } from "@tanstack/react-query";
import { setupOrdersRealtime, triggerNewOrderSound } from "./realtime";
import type { Order, OrderStatus } from "./types";

const statusOptions: Array<OrderStatus | "ALL"> = [
  "ALL",
  "NEW",
  "CONFIRMED",
  "COOKING",
  "ON_THE_WAY",
  "DELIVERED",
  "CANCELED"
];

const statusColor: Record<OrderStatus, "default" | "primary" | "success" | "warning" | "error" | "info"> = {
  NEW: "info",
  CONFIRMED: "primary",
  COOKING: "warning",
  ON_THE_WAY: "info",
  DELIVERED: "success",
  CANCELED: "error"
};

function getAvailableActions(status: OrderStatus) {
  switch (status) {
    case "NEW":
      return ["CONFIRMED", "CANCELED"] as OrderStatus[];
    case "CONFIRMED":
      return ["COOKING", "CANCELED"] as OrderStatus[];
    case "COOKING":
      return ["ON_THE_WAY", "CANCELED"] as OrderStatus[];
    case "ON_THE_WAY":
      return ["DELIVERED", "CANCELED"] as OrderStatus[];
    default:
      return [] as OrderStatus[];
  }
}

export function OrdersListPage() {
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<OrderStatus | "ALL">("ALL");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);

  const { data, isLoading, isError, error } = useOrdersList({
    status: status === "ALL" ? undefined : status,
    q: query || undefined,
    page: page + 1,
    refetchInterval: false
  });

  const mutation = useSetOrderStatus();

  useEffect(() => {
    return setupOrdersRealtime(queryClient, () => {
      enqueueSnackbar("Новый заказ", { variant: "info" });
      triggerNewOrderSound();
    });
  }, [enqueueSnackbar, queryClient]);

  if (isError) {
    throw error;
  }

  const rows = Array.isArray(data) ? data : data?.results || [];
  const rowCount = Array.isArray(data) ? data.length : data?.count || rows.length;

  const columns = useMemo<GridColDef<Order>[]>(
    () => [
      { field: "number", headerName: "№", width: 100 },
      {
        field: "status",
        headerName: "Статус",
        width: 150,
        renderCell: (params) => (
          <Chip label={params.row.status} color={statusColor[params.row.status]} size="small" />
        )
      },
      {
        field: "created_at",
        headerName: "Время",
        width: 180,
        valueGetter: (_, row) => new Date(row.created_at).toLocaleString()
      },
      { field: "total", headerName: "Сумма", width: 120 },
      {
        field: "delivery_type",
        headerName: "Тип",
        width: 120,
        valueGetter: (_, row) => (row.delivery_type === "delivery" ? "Доставка" : "Самовывоз")
      },
      { field: "contact_name", headerName: "Контакт", flex: 1 },
      { field: "contact_phone", headerName: "Телефон", flex: 1 },
      { field: "address_short", headerName: "Адрес", flex: 1.2 },
      {
        field: "actions",
        headerName: "Действия",
        width: 260,
        sortable: false,
        renderCell: (params) => {
          const actions = getAvailableActions(params.row.status);
          return (
            <Stack direction="row" spacing={1}>
              {actions.map((action) => (
                <IconButton
                  key={action}
                  size="small"
                  onClick={(event) => {
                    event.stopPropagation();
                    mutation.mutate(
                      { id: params.row.id, status: action },
                      {
                        onSuccess: () => enqueueSnackbar("Status updated", { variant: "success" })
                      }
                    );
                  }}
                >
                  <Typography variant="caption">{action}</Typography>
                </IconButton>
              ))}
            </Stack>
          );
        }
      }
    ],
    [enqueueSnackbar, mutation]
  );

  return (
    <Box>
      <Typography variant="h5" sx={{ mb: 2 }}>
        Orders
      </Typography>

      <Stack direction={{ xs: "column", md: "row" }} spacing={2} sx={{ mb: 2 }}>
        <Select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as OrderStatus | "ALL");
            setPage(0);
          }}
          size="small"
        >
          {statusOptions.map((option) => (
            <MenuItem key={option} value={option}>
              {option}
            </MenuItem>
          ))}
        </Select>
        <TextField
          size="small"
          placeholder="Поиск по телефону или номеру"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(0);
          }}
        />
      </Stack>

      <Box sx={{ height: 560, background: "white", borderRadius: 2 }}>
        <DataGrid
          rows={rows}
          columns={columns}
          getRowId={(row) => row.id}
          loading={isLoading}
          rowCount={rowCount}
          paginationMode="server"
          paginationModel={{ page, pageSize: 10 }}
          onPaginationModelChange={(model) => setPage(model.page)}
          onRowClick={(params) => navigate(`/orders/${params.row.id}`)}
          disableRowSelectionOnClick
          localeText={{
            noRowsLabel: "Нет заказов",
            noResultsOverlayLabel: "Нет данных"
          }}
          slots={{
            noRowsOverlay: EmptyState,
            loadingOverlay: LoadingState
          }}
        />
      </Box>
    </Box>
  );
}

function EmptyState() {
  return (
    <GridOverlay>
      <Stack spacing={1} alignItems="center" sx={{ mt: 2 }}>
        <Typography variant="subtitle1">Заказов нет</Typography>
        <Typography variant="body2" color="text.secondary">Попробуйте изменить фильтр</Typography>
      </Stack>
    </GridOverlay>
  );
}

function LoadingState() {
  return (
    <GridOverlay>
      <Stack spacing={1} sx={{ width: "100%", px: 4 }}>
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} variant="rectangular" height={36} />
        ))}
      </Stack>
    </GridOverlay>
  );
}

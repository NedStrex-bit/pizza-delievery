import React from "react";
import { useNavigate } from "react-router-dom";
import { Box, Button, Stack, Typography } from "@mui/material";
import { DataGrid, GridColDef } from "@mui/x-data-grid";
import { useSnackbar } from "notistack";
import { useProducts } from "./hooks";
import type { ProductListItem } from "./types";

export function ProductsListPage() {
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const { data = [], isLoading, isError, error } = useProducts();

  if (isError) {
    throw error;
  }

  const columns: GridColDef<ProductListItem>[] = [
    { field: "name", headerName: "Name", flex: 1 },
    { field: "category_name", headerName: "Category", flex: 1 },
    { field: "is_active", headerName: "Active", width: 120 },
    { field: "price_from", headerName: "Price from", width: 120 },
    {
      field: "updated_at",
      headerName: "Updated",
      width: 180,
      valueGetter: (_, row) => new Date(row.updated_at).toLocaleString()
    },
    {
      field: "actions",
      headerName: "Actions",
      width: 160,
      renderCell: (params) => (
        <Button size="small" onClick={() => navigate(`/catalog/products/${params.row.id}`)}>
          Edit
        </Button>
      )
    }
  ];

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Typography variant="h5">Products</Typography>
        <Button variant="contained" onClick={() => enqueueSnackbar("Create product not wired yet", { variant: "info" })}>
          Add
        </Button>
      </Stack>
      <Box sx={{ height: 520, background: "white", borderRadius: 2 }}>
        <DataGrid rows={data} columns={columns} loading={isLoading} getRowId={(row) => row.id} />
      </Box>
    </Box>
  );
}

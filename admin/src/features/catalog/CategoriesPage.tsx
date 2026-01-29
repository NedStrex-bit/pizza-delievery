import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography } from "@mui/material";
import { DataGrid, GridColDef } from "@mui/x-data-grid";
import { useSnackbar } from "notistack";
import { useCategoryMutations, useCategories } from "./hooks";
import type { Category } from "./types";

const schema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2),
  sort_order: z.number().min(0),
  is_active: z.boolean()
});

type FormValues = z.infer<typeof schema>;

export function CategoriesPage() {
  const { enqueueSnackbar } = useSnackbar();
  const { data = [], isLoading, isError, error } = useCategories();
  const { create, update, remove } = useCategoryMutations();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const {
    handleSubmit,
    register,
    reset,
    formState: { errors }
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  if (isError) {
    throw error;
  }

  const handleOpen = (category?: Category) => {
    if (category) {
      setEditing(category);
      reset({
        name: category.name,
        slug: category.slug,
        sort_order: category.sort_order,
        is_active: category.is_active
      });
    } else {
      setEditing(null);
      reset({ name: "", slug: "", sort_order: 0, is_active: true });
    }
    setOpen(true);
  };

  const onSubmit = async (values: FormValues) => {
    if (editing) {
      await update.mutateAsync({ id: editing.id, payload: values });
      enqueueSnackbar("Category updated", { variant: "success" });
    } else {
      await create.mutateAsync(values);
      enqueueSnackbar("Category created", { variant: "success" });
    }
    setOpen(false);
  };

  const columns: GridColDef<Category>[] = [
    { field: "id", headerName: "ID", width: 80 },
    { field: "name", headerName: "Name", flex: 1 },
    { field: "slug", headerName: "Slug", flex: 1 },
    { field: "sort_order", headerName: "Sort", width: 100 },
    { field: "is_active", headerName: "Active", width: 100 },
    {
      field: "actions",
      headerName: "Actions",
      width: 180,
      renderCell: (params) => (
        <Stack direction="row" spacing={1}>
          <Button size="small" onClick={() => handleOpen(params.row)}>
            Edit
          </Button>
          <Button
            size="small"
            color="error"
            onClick={() => remove.mutate(params.row.id)}
            disabled={remove.isPending}
          >
            Delete
          </Button>
        </Stack>
      )
    }
  ];

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Typography variant="h5">Categories</Typography>
        <Button variant="contained" onClick={() => handleOpen()}>
          Add
        </Button>
      </Stack>
      <Box sx={{ height: 520, background: "white", borderRadius: 2 }}>
        <DataGrid rows={data} columns={columns} loading={isLoading} getRowId={(row) => row.id} />
      </Box>

      <Dialog open={open} onClose={() => setOpen(false)}>
        <DialogTitle>{editing ? "Edit category" : "New category"}</DialogTitle>
        <DialogContent>
          <form id="category-form" onSubmit={handleSubmit(onSubmit)}>
          <TextField
            label="Name"
            fullWidth
            margin="normal"
            {...register("name")}
            error={Boolean(errors.name)}
            helperText={errors.name?.message}
          />
          <TextField
            label="Slug"
            fullWidth
            margin="normal"
            {...register("slug")}
            error={Boolean(errors.slug)}
            helperText={errors.slug?.message}
          />
          <TextField
            label="Sort order"
            type="number"
            fullWidth
            margin="normal"
            {...register("sort_order", { valueAsNumber: true })}
            error={Boolean(errors.sort_order)}
            helperText={errors.sort_order?.message}
          />
          </form>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" type="submit" form="category-form">
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

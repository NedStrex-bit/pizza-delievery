import React, { useState } from "react";
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography
} from "@mui/material";
import { DataGrid, GridColDef } from "@mui/x-data-grid";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSnackbar } from "notistack";
import { createPromocode, deletePromocode, fetchPromocodes, updatePromocode } from "./api";
import type { PromoCode, PromoType } from "./types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

const schema = z.object({
  code: z.string().min(3),
  type: z.enum(["percent", "fixed", "free_delivery"]),
  value: z.number().positive(),
  min_sum: z.number().min(0),
  expires_at: z.string().optional(),
  is_active: z.boolean()
});

type FormValues = z.infer<typeof schema>;

export function PromosPage() {
  const { enqueueSnackbar } = useSnackbar();
  const queryClient = useQueryClient();
  const { data = [], isLoading, isError, error } = useQuery({ queryKey: ["admin-promos"], queryFn: fetchPromocodes });

  const createMutation = useMutation({
    mutationFn: createPromocode,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-promos"] })
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Partial<PromoCode> }) => updatePromocode(id, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-promos"] })
  });
  const deleteMutation = useMutation({
    mutationFn: deletePromocode,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-promos"] })
  });

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<PromoCode | null>(null);

  const {
    handleSubmit,
    register,
    reset,
    formState: { errors }
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const handleOpen = (promo?: PromoCode) => {
    if (promo) {
      setEditing(promo);
      reset({
        code: promo.code,
        type: promo.type,
        value: Number(promo.value),
        min_sum: Number(promo.min_sum),
        expires_at: promo.expires_at || "",
        is_active: promo.is_active
      });
    } else {
      setEditing(null);
      reset({ code: "", type: "percent", value: 0, min_sum: 0, expires_at: "", is_active: true });
    }
    setOpen(true);
  };

  const onSubmit = async (values: FormValues) => {
    const payload = {
      ...values,
      code: values.code.toUpperCase(),
      expires_at: values.expires_at || null
    };

    if (editing) {
      await updateMutation.mutateAsync({
        id: editing.id,
        payload: { ...payload, value: String(payload.value), min_sum: String(payload.min_sum) }
      });
      enqueueSnackbar("Promo updated", { variant: "success" });
    } else {
      await createMutation.mutateAsync({ ...payload, value: String(payload.value), min_sum: String(payload.min_sum) });
      enqueueSnackbar("Promo created", { variant: "success" });
    }
    setOpen(false);
  };

  const columns: GridColDef<PromoCode>[] = [
    { field: "code", headerName: "Code", flex: 1 },
    { field: "type", headerName: "Type", width: 140 },
    { field: "value", headerName: "Value", width: 120 },
    { field: "min_sum", headerName: "Min sum", width: 120 },
    {
      field: "expires_at",
      headerName: "Expires",
      width: 180,
      valueGetter: (_, row) => (row.expires_at ? new Date(row.expires_at).toLocaleString() : "—")
    },
    { field: "is_active", headerName: "Active", width: 100 },
    {
      field: "actions",
      headerName: "Actions",
      width: 160,
      renderCell: (params) => (
        <Stack direction="row" spacing={1}>
          <Button size="small" onClick={() => handleOpen(params.row)}>
            Edit
          </Button>
          <Button size="small" color="error" onClick={() => deleteMutation.mutate(params.row.id)}>
            Delete
          </Button>
        </Stack>
      )
    }
  ];

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Typography variant="h5">Promocodes</Typography>
        <Button variant="contained" onClick={() => handleOpen()}>Add</Button>
      </Stack>
      <Box sx={{ height: 520, background: "white", borderRadius: 2 }}>
        <DataGrid rows={data} columns={columns} loading={isLoading} getRowId={(row) => row.id} />
      </Box>

      <Dialog open={open} onClose={() => setOpen(false)}>
        <DialogTitle>{editing ? "Edit promocode" : "New promocode"}</DialogTitle>
        <DialogContent>
          <form id="promo-form" onSubmit={handleSubmit(onSubmit)}>
            <TextField
              label="Code"
              fullWidth
              margin="normal"
              {...register("code")}
              error={Boolean(errors.code)}
              helperText={errors.code?.message}
            />
            <TextField
              select
              label="Type"
              fullWidth
              margin="normal"
              {...register("type")}
            >
              <MenuItem value="percent">Percent</MenuItem>
              <MenuItem value="fixed">Fixed</MenuItem>
              <MenuItem value="free_delivery">Free delivery</MenuItem>
            </TextField>
            <TextField
              label="Value"
              type="number"
              fullWidth
              margin="normal"
              {...register("value", { valueAsNumber: true })}
              error={Boolean(errors.value)}
              helperText={errors.value?.message}
            />
            <TextField
              label="Min sum"
              type="number"
              fullWidth
              margin="normal"
              {...register("min_sum", { valueAsNumber: true })}
              error={Boolean(errors.min_sum)}
              helperText={errors.min_sum?.message}
            />
            <TextField
              label="Expires at"
              type="datetime-local"
              fullWidth
              margin="normal"
              InputLabelProps={{ shrink: true }}
              {...register("expires_at")}
            />
            <FormControlLabelSwitch label="Active" registerName="is_active" register={register} />
          </form>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" type="submit" form="promo-form">Save</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

function FormControlLabelSwitch({
  label,
  registerName,
  register
}: {
  label: string;
  registerName: keyof FormValues;
  register: any;
}) {
  return (
    <Stack direction="row" alignItems="center" spacing={2} sx={{ mt: 2 }}>
      <Typography>{label}</Typography>
      <Switch {...register(registerName)} />
    </Stack>
  );
}

import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Box, Button, Stack, Switch, TextField, Typography } from "@mui/material";
import { useSnackbar } from "notistack";
import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "../../api/client";

const schema = z.object({
  delivery_fee: z.number().min(0),
  min_order_sum: z.number().min(0),
  working_hours: z.string().optional(),
  accept_orders: z.boolean().optional()
});

type FormValues = z.infer<typeof schema>;

async function fetchDeliverySettings() {
  const response = await api.get("/admin/settings/delivery");
  return response.data;
}

async function updateDeliverySettings(payload: any) {
  const response = await api.patch("/admin/settings/delivery", payload);
  return response.data;
}

export function DeliverySettingsPage() {
  const { enqueueSnackbar } = useSnackbar();
  const { data, isError, error } = useQuery({ queryKey: ["admin-delivery-settings"], queryFn: fetchDeliverySettings });
  const mutation = useMutation({
    mutationFn: updateDeliverySettings,
    onSuccess: () => enqueueSnackbar("Settings saved", { variant: "success" })
  });

  const { handleSubmit, register, reset } = useForm<FormValues>({ resolver: zodResolver(schema) });

  if (isError) {
    throw error;
  }

  useEffect(() => {
    if (data) {
      reset({
        delivery_fee: Number(data.delivery_fee),
        min_order_sum: Number(data.min_order_sum),
        working_hours: JSON.stringify(data.working_hours || {}, null, 2),
        accept_orders: data.accept_orders ?? true
      });
    }
  }, [data, reset]);

  const onSubmit = (values: FormValues) => {
    const payload = {
      ...values,
      working_hours: values.working_hours ? JSON.parse(values.working_hours) : {}
    };
    mutation.mutate(payload);
  };

  return (
    <Box>
      <Typography variant="h5" sx={{ mb: 2 }}>
        Delivery Settings
      </Typography>
      <form onSubmit={handleSubmit(onSubmit)}>
        <Stack spacing={2} sx={{ background: "white", p: 3, borderRadius: 2, maxWidth: 520 }}>
          <TextField label="Delivery fee" type="number" {...register("delivery_fee", { valueAsNumber: true })} />
          <TextField label="Min order sum" type="number" {...register("min_order_sum", { valueAsNumber: true })} />
          <TextField
            label="Working hours (JSON)"
            multiline
            minRows={4}
            {...register("working_hours")}
          />
          <Stack direction="row" alignItems="center" spacing={2}>
            <Typography>Accept orders</Typography>
            <Switch {...register("accept_orders")} defaultChecked />
          </Stack>
          <Button variant="contained" type="submit" disabled={mutation.isPending}>
            Save
          </Button>
        </Stack>
      </form>
    </Box>
  );
}

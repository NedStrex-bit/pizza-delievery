import React, { useMemo, useState } from "react";
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Switch,
  TextField,
  Typography
} from "@mui/material";
import { DataGrid, GridColDef } from "@mui/x-data-grid";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSnackbar } from "notistack";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { StaffRole, StaffUser } from "./types";
import { createStaff, updateStaff } from "./api";
import { useStaffList } from "./hooks";

const roleOptions: Array<{ value: StaffRole; label: string }> = [
  { value: "operator", label: "Operator" },
  { value: "manager", label: "Manager" },
  { value: "courier", label: "Courier" },
  { value: "admin", label: "Admin" }
];

const schema = z.object({
  email: z.string().email(),
  role: z.enum(["operator", "manager", "courier", "admin"]),
  is_active: z.boolean(),
  password: z.string().min(6).optional().or(z.literal(""))
});

type FormValues = z.infer<typeof schema>;

export function StaffPage() {
  const { enqueueSnackbar } = useSnackbar();
  const queryClient = useQueryClient();
  const { data = [], isLoading, isError, error } = useStaffList();
  const [open, setOpen] = useState(false);

  if (isError) {
    throw error;
  }

  const createMutation = useMutation({
    mutationFn: createStaff,
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["admin-staff"] });
      if (created.temp_password) {
        enqueueSnackbar(`Temporary password: ${created.temp_password}`, { variant: "info" });
      }
      enqueueSnackbar("Staff user created", { variant: "success" });
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Partial<Pick<StaffUser, "role" | "is_active">> }) =>
      updateStaff(id, payload),
    onMutate: async ({ id, payload }) => {
      await queryClient.cancelQueries({ queryKey: ["admin-staff"] });
      const previous = queryClient.getQueryData<StaffUser[]>(["admin-staff"]);
      if (previous) {
        queryClient.setQueryData<StaffUser[]>(["admin-staff"], (current) =>
          current?.map((user) => (user.id === id ? { ...user, ...payload } : user)) || []
        );
      }
      return { previous };
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["admin-staff"], context.previous);
      }
      enqueueSnackbar("Failed to update staff", { variant: "error" });
    },
    onSuccess: () => {
      enqueueSnackbar("Staff updated", { variant: "success" });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-staff"] });
    }
  });

  const {
    handleSubmit,
    register,
    reset,
    formState: { errors }
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { is_active: true } });

  const handleOpen = () => {
    reset({ email: "", role: "operator", is_active: true, password: "" });
    setOpen(true);
  };

  const onSubmit = async (values: FormValues) => {
    await createMutation.mutateAsync({
      email: values.email,
      role: values.role,
      is_active: values.is_active,
      password: values.password ? values.password : undefined
    });
    setOpen(false);
  };

  const columns = useMemo<GridColDef<StaffUser>[]>(() => [
    { field: "email", headerName: "Email", flex: 1 },
    {
      field: "role",
      headerName: "Role",
      width: 160,
      renderCell: (params) => (
        <Select
          size="small"
          value={params.row.role}
          onChange={(event) =>
            updateMutation.mutate({ id: params.row.id, payload: { role: event.target.value as StaffRole } })
          }
        >
          {roleOptions.map((role) => (
            <MenuItem key={role.value} value={role.value}>
              {role.label}
            </MenuItem>
          ))}
        </Select>
      )
    },
    {
      field: "is_active",
      headerName: "Active",
      width: 120,
      renderCell: (params) => (
        <Switch
          checked={params.row.is_active}
          onChange={(event) =>
            updateMutation.mutate({ id: params.row.id, payload: { is_active: event.target.checked } })
          }
        />
      )
    },
    {
      field: "created_at",
      headerName: "Created",
      width: 200,
      valueGetter: (_value, row) => new Date(row.created_at).toLocaleString()
    }
  ], [updateMutation]);

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Typography variant="h5">Staff</Typography>
        <Button variant="contained" onClick={handleOpen}>
          Add staff
        </Button>
      </Stack>
      <Box sx={{ height: 520, background: "white", borderRadius: 2 }}>
        <DataGrid rows={data} columns={columns} loading={isLoading} getRowId={(row) => row.id} />
      </Box>

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>New staff user</DialogTitle>
        <DialogContent>
          <form id="staff-form" onSubmit={handleSubmit(onSubmit)}>
            <TextField
              label="Email"
              fullWidth
              margin="normal"
              {...register("email")}
              error={Boolean(errors.email)}
              helperText={errors.email?.message}
            />
            <FormControl fullWidth margin="normal">
              <InputLabel id="role-select-label">Role</InputLabel>
              <Select labelId="role-select-label" label="Role" defaultValue="operator" {...register("role")}>
                {roleOptions.map((role) => (
                  <MenuItem key={role.value} value={role.value}>
                    {role.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              label="Password (optional)"
              type="password"
              fullWidth
              margin="normal"
              {...register("password")}
              error={Boolean(errors.password)}
              helperText={errors.password?.message}
            />
            <Stack direction="row" alignItems="center" spacing={2} sx={{ mt: 2 }}>
              <Typography>Active</Typography>
              <Switch {...register("is_active")} />
            </Stack>
          </form>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" type="submit" form="staff-form">Create</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

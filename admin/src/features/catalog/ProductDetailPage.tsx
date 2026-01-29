import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Box,
  Button,
  Checkbox,
  Divider,
  FormControlLabel,
  MenuItem,
  Stack,
  TextField,
  Typography
} from "@mui/material";
import { useSnackbar } from "notistack";
import { useCategories, useProduct, useProductMutations, useToppings, useVariantMutations } from "./hooks";
import type { ProductVariant } from "./types";

const schema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2),
  description: z.string().optional(),
  category: z.number(),
  is_active: z.boolean()
});

type FormValues = z.infer<typeof schema>;

export function ProductDetailPage() {
  const { id } = useParams();
  const productId = Number(id);
  const { enqueueSnackbar } = useSnackbar();
  const navigate = useNavigate();

  const { data: categories = [], isError: categoriesError, error: categoriesErr } = useCategories();
  const { data: product, isError: productError, error: productErr } = useProduct(productId);
  const { data: toppings = [], isError: toppingsError, error: toppingsErr } = useToppings();

  const { update, uploadImage, updateToppings } = useProductMutations();
  const { create, update: updateVariant, remove } = useVariantMutations();

  const [selectedToppings, setSelectedToppings] = useState<number[]>([]);

  const {
    handleSubmit,
    register,
    reset,
    formState: { isDirty }
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { name: "", slug: "", description: "", category: 0, is_active: true } });

  if (categoriesError) {
    throw categoriesErr;
  }
  if (productError) {
    throw productErr;
  }
  if (toppingsError) {
    throw toppingsErr;
  }

  useEffect(() => {
    if (product) {
      reset({
        name: product.name,
        slug: product.slug,
        description: product.description,
        category: product.category,
        is_active: product.is_active
      });
      setSelectedToppings(product.allowed_toppings.map((topping) => topping.id));
    }
  }, [product, reset]);

  useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (isDirty) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  const onSubmit = async (values: FormValues) => {
    await update.mutateAsync({ id: productId, payload: values });
    enqueueSnackbar("Product saved", { variant: "success" });
  };

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !productId) return;
    await uploadImage.mutateAsync({ id: productId, file });
    enqueueSnackbar("Image uploaded", { variant: "success" });
  };

  const toggleTopping = (id: number) => {
    setSelectedToppings((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const saveToppings = async () => {
    await updateToppings.mutateAsync({ id: productId, toppingIds: selectedToppings });
    enqueueSnackbar("Toppings updated", { variant: "success" });
  };

  const variants = product?.variants || [];

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Typography variant="h5">Product</Typography>
        <Button variant="outlined" onClick={() => navigate("/catalog/products")}>Back</Button>
      </Stack>

      <form onSubmit={handleSubmit(onSubmit)}>
        <Stack spacing={2} sx={{ background: "white", p: 3, borderRadius: 2 }}>
          <TextField label="Name" {...register("name")} />
          <TextField label="Slug" {...register("slug")} />
          <TextField label="Description" {...register("description")} multiline rows={3} />
          <TextField select label="Category" {...register("category", { valueAsNumber: true })}>
            {categories.map((category) => (
              <MenuItem key={category.id} value={category.id}>
                {category.name}
              </MenuItem>
            ))}
          </TextField>
          <FormControlLabel control={<Checkbox {...register("is_active")} defaultChecked />} label="Active" />
          <Stack direction="row" spacing={2} alignItems="center">
            <Button variant="contained" type="submit" disabled={update.isPending}>
              Save
            </Button>
            <Button component="label" variant="outlined">
              Upload image
              <input type="file" hidden onChange={handleUpload} />
            </Button>
            {product?.image && <img src={product.image} alt="preview" width={80} />}
          </Stack>
        </Stack>
      </form>

      <Box sx={{ mt: 3, background: "white", p: 3, borderRadius: 2 }}>
        <Typography variant="h6">Variants</Typography>
        <Divider sx={{ my: 2 }} />
        {variants.map((variant) => (
          <VariantRow
            key={variant.id}
            variant={variant}
            onSave={(payload) => updateVariant.mutate({ id: variant.id, payload })}
            onDelete={() => remove.mutate(variant.id)}
          />
        ))}
        <Button
          variant="outlined"
          onClick={() =>
            create.mutate({
              product: productId,
              name: "New",
              size: "M",
              dough: "traditional",
              sku: `new-${Date.now()}`,
              base_price: "0",
              weight: 0,
              calories: 0,
              is_active: true
            })
          }
        >
          Add variant
        </Button>
      </Box>

      <Box sx={{ mt: 3, background: "white", p: 3, borderRadius: 2 }}>
        <Typography variant="h6">Allowed toppings</Typography>
        <Divider sx={{ my: 2 }} />
        <Stack direction="row" spacing={2} flexWrap="wrap">
          {toppings.map((topping) => (
            <FormControlLabel
              key={topping.id}
              control={<Checkbox checked={selectedToppings.includes(topping.id)} onChange={() => toggleTopping(topping.id)} />}
              label={`${topping.name} (${topping.price} ₽)`}
            />
          ))}
        </Stack>
        <Button variant="contained" sx={{ mt: 2 }} onClick={saveToppings}>
          Save toppings
        </Button>
      </Box>
    </Box>
  );
}

function VariantRow({
  variant,
  onSave,
  onDelete
}: {
  variant: ProductVariant;
  onSave: (payload: Partial<ProductVariant>) => void;
  onDelete: () => void;
}) {
  const [local, setLocal] = useState(variant);

  return (
    <Stack direction={{ xs: "column", md: "row" }} spacing={2} sx={{ mb: 2 }}>
      <TextField
        label="Name"
        value={local.name}
        onChange={(event) => setLocal({ ...local, name: event.target.value })}
      />
      <TextField
        label="Size"
        value={local.size}
        onChange={(event) => setLocal({ ...local, size: event.target.value })}
      />
      <TextField
        label="Dough"
        value={local.dough}
        onChange={(event) => setLocal({ ...local, dough: event.target.value })}
      />
      <TextField
        label="SKU"
        value={local.sku}
        onChange={(event) => setLocal({ ...local, sku: event.target.value })}
      />
      <TextField
        label="Price"
        value={local.base_price}
        onChange={(event) => setLocal({ ...local, base_price: event.target.value })}
      />
      <Button variant="outlined" onClick={() => onSave(local)}>
        Save
      </Button>
      <Button color="error" onClick={onDelete}>
        Remove
      </Button>
    </Stack>
  );
}

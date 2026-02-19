"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { api } from "@/lib/api";
import { Button, Input, Textarea } from "@/components/ui";
import { toast } from "sonner";
import * as yup from "yup";
import Loading from "@/components/Loading";

// ----- Types -----
type FieldErrors = Partial<
  Record<"full_name" | "phone" | "email" | "address" | "quantity", string[]>
>;

// ----- Yup Schema -----
const checkoutSchema = yup.object({
  full_name: yup.string().required("Full name is required"),
  phone: yup.string().required("Phone is required"),
  email: yup.string().email("Invalid email").required("Email is required"),
  address: yup.string().required("Address is required"),
  quantity: yup
    .number()
    .min(1, "Quantity must be at least 1")
    .required("Quantity is required"),
});

// ----- Component -----
export default function NewCheckoutPage() {
  const sp = useSearchParams();
  const router = useRouter();
  const product = useMemo(() => sp.get("product") || "", [sp]);

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    email: "",
    address: "",
    quantity: 1,
  });

  // Update field value and clear error for that field
  function updateField<K extends keyof typeof form>(key: K, value: any) {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) {
      setErrors((e) => ({ ...e, [key]: undefined }));
    }
  }

  // Submit form
  async function submit() {
    if (!product) {
      toast.error("Missing product.");
      return;
    }

    if (loading) <Loading />;

    setLoading(true);
    setErrors({});

    // ----- Client-side validation -----
    try {
      await checkoutSchema.validate(form, { abortEarly: false });
    } catch (err: any) {
      if (err.inner) {
        const fieldErrors: FieldErrors = {};
        err.inner.forEach((e: any) => {
          if (e.path) {
            fieldErrors[e.path as keyof FieldErrors] = [e.message];
          }
        });
        setErrors(fieldErrors);
      }
      setLoading(false);
      return;
    }

    const toastId = toast.loading("Creating your order...");

    try {
      const order = await api<{ id: number }>("/orders/", {
        method: "POST",
        body: JSON.stringify({
          product_slug: product,
          quantity: Number(form.quantity),
          full_name: form.full_name,
          phone: form.phone,
          email: form.email,
          address: form.address,
        }),
      });

      toast.success("Order created! Redirecting…", { id: toastId });
      router.push(`/checkout/${order.id}`);
    } catch (e: any) {
      // ----- Handle server-side validation errors -----
      const fieldErrors = e?.data || {};
      if (fieldErrors && typeof fieldErrors === "object") {
        setErrors(fieldErrors);
        toast.dismiss(toastId);
        setLoading(false);
        return;
      }

      // Real server error
      toast.error("Failed to create order", { id: toastId });
      setLoading(false);
    }
  }

  return (
    <main className="max-w-lg mx-auto space-y-4">
      <h1 className="text-xl font-semibold">Checkout</h1>

      {/* Full name */}
      <div className="space-y-1">
        <Input
          placeholder="Full name"
          value={form.full_name}
          onChange={(e) => updateField("full_name", e.target.value)}
        />
        {errors.full_name && (
          <p className="text-sm text-red-600">{errors.full_name[0]}</p>
        )}
      </div>

      {/* Phone */}
      <div className="space-y-1">
        <Input
          placeholder="Phone"
          value={form.phone}
          onChange={(e) => updateField("phone", e.target.value)}
        />
        {errors.phone && (
          <p className="text-sm text-red-600">{errors.phone[0]}</p>
        )}
      </div>

      {/* Email */}
      <div className="space-y-1">
        <Input
          placeholder="Email"
          value={form.email}
          onChange={(e) => updateField("email", e.target.value)}
        />
        {errors.email && (
          <p className="text-sm text-red-600">{errors.email[0]}</p>
        )}
      </div>

      {/* Quantity */}
      <div className="space-y-1">
        <Input
          placeholder="Quantity"
          type="number"
          min={1}
          value={form.quantity}
          onChange={(e) => updateField("quantity", Number(e.target.value))}
        />
        {errors.quantity && (
          <p className="text-sm text-red-600">{errors.quantity[0]}</p>
        )}
      </div>

      {/* Address */}
      <div className="space-y-1">
        <Textarea
          placeholder="Delivery address"
          value={form.address}
          onChange={(e) => updateField("address", e.target.value)}
        />
        {errors.address && (
          <p className="text-sm text-red-600">{errors.address[0]}</p>
        )}
      </div>

      <Button onClick={submit} disabled={loading} className="w-full">
        {loading ? "Creating order..." : "Continue to payment"}
      </Button>
    </main>
  );
}

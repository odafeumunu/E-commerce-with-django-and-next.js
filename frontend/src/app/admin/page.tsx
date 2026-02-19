"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import * as yup from "yup";
import Loading from "@/components/Loading";
import { DatePicker } from "@/components/DatePicker";
import {
  Plus,
  Package,
  ShoppingBag,
  LogOut,
  X,
  Trash2,
  PencilLine,
  CircleCheck,
  CircleX,
  Clock,
  UploadCloud,
} from "lucide-react";

import { API_BASE } from "@/lib/api";
import { getAccessToken, logout } from "@/lib/auth";
import { formatNaira } from "@/lib/money";
import type { Order, Product } from "@/lib/types";

// shadcn (adjust paths to your project)
import { Button, Input, Textarea } from "@/components/ui";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

/* -----------------------------
  Helpers
------------------------------ */

async function fetchJSON(input: RequestInfo, init?: RequestInit) {
  const res = await fetch(input, init);
  let data: any = null;
  try {
    data = await res.json();
  } catch {}
  if (!res.ok) {
    const err: any = new Error(
      data?.detail || data?.message || "Something went wrong"
    );
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

/* -----------------------------
  Types
------------------------------ */

type AdminTab = "add" | "edit" | "orders";

type FieldErrors = Partial<
  Record<
    | "name"
    | "price"
    | "description"
    | "expected_delivery"
    | "preorder_close_at"
    | "images",
    string[]
  >
>;

/* -----------------------------
  Validation
------------------------------ */

const createProductSchema = yup.object({
  name: yup.string().required("Product name is required"),
  price: yup
    .number()
    .typeError("Price is required")
    .positive("Price must be greater than 0")
    .required("Price is required"),
  description: yup.string(),
  expected_delivery: yup.string(),
  preorder_close_at: yup.string(),
  images: yup
    .mixed()
    .test(
      "required",
      "At least one product image is required",
      (value: any) => value && value.length > 0
    ),
});

/* -----------------------------
  UI Pieces
------------------------------ */

function StatusPill({ status }: { status: Order["status"] }) {
  const cfg = useMemo(() => {
    if (status === "PAID")
      return {
        label: "Paid",
        cls: "bg-green-50 text-green-700 border-green-200",
        icon: <CircleCheck className="h-4 w-4" />,
      };
    if (status === "FAILED")
      return {
        label: "Failed",
        cls: "bg-red-50 text-red-700 border-red-200",
        icon: <CircleX className="h-4 w-4" />,
      };
    return {
      label: "Pending",
      cls: "bg-yellow-50 text-yellow-800 border-yellow-200",
      icon: <Clock className="h-4 w-4" />,
    };
  }, [status]);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium",
        cfg.cls
      )}>
      {cfg.icon}
      {cfg.label}
    </span>
  );
}

/**
 * Drag & drop uploader (advanced):
 * - click to select
 * - drag + drop
 * - previews in square tiles
 * - remove per image
 */
function ImageDropzone({
  files,
  setFiles,
  error,
}: {
  files: File[];
  setFiles: (next: File[]) => void;
  error?: string;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const previews = useMemo(() => {
    return files.map((f) => ({
      file: f,
      url: URL.createObjectURL(f),
      key: `${f.name}-${f.size}-${f.lastModified}`,
    }));
  }, [files]);

  // cleanup object URLs
  useEffect(() => {
    return () => {
      previews.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, [previews]);

  function onPick() {
    inputRef.current?.click();
  }

  function addFiles(list: FileList | null) {
    if (!list || list.length === 0) return;
    const incoming = Array.from(list).filter((f) =>
      f.type.startsWith("image/")
    );
    // avoid duplicates by signature
    const sig = (f: File) => `${f.name}-${f.size}-${f.lastModified}`;
    const existing = new Set(files.map(sig));
    const merged = [...files, ...incoming.filter((f) => !existing.has(sig(f)))];
    setFiles(merged);
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    addFiles(e.dataTransfer.files);
  }

  return (
    <div className="space-y-2">
      <div
        className={cn(
          "relative rounded-2xl border-2 border-dashed p-4 transition",
          isDragging
            ? "border-gray-900 bg-gray-50"
            : "border-gray-300 bg-white",
          error ? "border-red-400" : ""
        )}
        onClick={onPick}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        role="button"
        tabIndex={0}>
        <div className="flex items-center gap-3">
          <div
            className={cn(
              "rounded-2xl p-3",
              isDragging
                ? "bg-gray-900 text-white"
                : "bg-gray-100 text-gray-900"
            )}>
            <UploadCloud className="h-5 w-5" />
          </div>

          <div className="flex-1">
            <p className="text-sm font-medium">Drag & drop images here</p>
            <p className="text-xs text-gray-500">
              or{" "}
              <span className="font-medium text-gray-900">click to select</span>{" "}
              (PNG/JPG/WebP)
            </p>
          </div>

          <Button type="button" variant="secondary" onClick={onPick}>
            Select files
          </Button>
        </div>

        <input
          ref={inputRef}
          className="hidden"
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => addFiles(e.target.files)}
        />

        {/* previews */}
        {files.length > 0 && (
          <div className="mt-4 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
            {previews.map((p, idx) => (
              <div
                key={p.key}
                className="group relative aspect-square overflow-hidden rounded-xl border bg-gray-50"
                onClick={(e) => e.stopPropagation()}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p.url}
                  alt={p.file.name}
                  className="h-full w-full object-cover"
                />

                <button
                  type="button"
                  className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 shadow-sm opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition"
                  onClick={() => {
                    const next = files.filter((_, i) => i !== idx);
                    setFiles(next);
                  }}
                  aria-label="Remove image">
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {files.length ? (
        <p className="text-xs text-gray-500">
          {files.length} image(s) selected
        </p>
      ) : null}
    </div>
  );
}

/* -----------------------------
  Main Page
------------------------------ */

type ProductFormState = {
  name: string;
  price: string;
  description: string;
  expected_delivery: string;
  preorder_close_at: string | null;
};

export default function AdminPage() {
  const router = useRouter();

  const [token, setToken] = useState<string | null>(null);
  const [tab, setTab] = useState<AdminTab>("add");

  // orders
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  // products (admin)
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);

  // add product form
  const [creating, setCreating] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [p, setP] = useState<ProductFormState>({
    name: "",
    price: "",
    description: "",
    expected_delivery: "",
    preorder_close_at: null,
  });
  const [files, setFiles] = useState<File[]>([]);

  // edit product UI
  const [selected, setSelected] = useState<Product | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [uploadingMore, setUploadingMore] = useState(false);
  const [moreFiles, setMoreFiles] = useState<File[]>([]);

  /* ---------- Auth guard ---------- */
  useEffect(() => {
    const t = getAccessToken();
    if (!t) {
      router.push("/admin/login");
      return;
    }
    setToken(t);
  }, [router]);

  function handleLogout() {
    logout();
    router.push("/admin/login");
  }

  const handleAuthError = (e: any) => {
    if (e?.status === 401) {
      toast.error("Session expired. Please log in again.");
      logout();
      router.push("/admin/login");
      return true;
    }
    return false;
  };

  /* ---------- Loaders ---------- */

  async function loadOrders(authToken: string) {
    setLoadingOrders(true);
    try {
      const data = await fetchJSON(`${API_BASE}/admin/orders/`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      setOrders(data);
    } catch (e: any) {
      if (!handleAuthError(e))
        toast.error(e?.message || "Failed to load orders");
    } finally {
      setLoadingOrders(false);
    }
  }

  async function loadProducts(authToken: string) {
    setLoadingProducts(true);
    try {
      const data = await fetchJSON(`${API_BASE}/admin/products/`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      setProducts(data);
    } catch (e: any) {
      if (!handleAuthError(e))
        toast.error(e?.message || "Failed to load products");
    } finally {
      setLoadingProducts(false);
    }
  }

  useEffect(() => {
    if (!token) return;
    // preload what you need
    loadOrders(token);
    loadProducts(token);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  /* ---------- Upload helpers ---------- */

  async function uploadImages(
    productId: number,
    authToken: string,
    imgs: File[]
  ) {
    if (!imgs || imgs.length === 0) return;

    const fd = new FormData();
    imgs.forEach((f) => fd.append("images", f));

    const res = await fetch(`${API_BASE}/admin/products/${productId}/images/`, {
      method: "POST",
      headers: { Authorization: `Bearer ${authToken}` },
      body: fd,
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || "Image upload failed");
    }
  }

  /* ---------- Create product ---------- */

  async function createProduct() {
    const authToken = token || getAccessToken();
    if (!authToken) return router.push("/admin/login");

    if (creating) return;
    setCreating(true);
    setErrors({});

    // validate
    try {
      await createProductSchema.validate(
        { ...p, price: Number(p.price), images: files },
        { abortEarly: false }
      );
    } catch (err: any) {
      const fieldErrors: FieldErrors = {};
      err.inner?.forEach((e: any) => {
        if (e.path) fieldErrors[e.path as keyof FieldErrors] = [e.message];
      });
      setErrors(fieldErrors);
      setCreating(false);
      return;
    }

    try {
      const payload: any = {
        name: p.name,
        price: Number(p.price),
        description: p.description,
        expected_delivery: p.expected_delivery,
        is_active: true,
      };
      if (p.preorder_close_at)
        payload.preorder_close_at = new Date(p.preorder_close_at).toISOString();

      const created: Product = await fetchJSON(`${API_BASE}/admin/products/`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${authToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      await uploadImages(created.id, authToken, files);

      toast.success(`Product created: ${created.name}`);

      // reset
      setP({
        name: "",
        price: "",
        description: "",
        expected_delivery: "",
        preorder_close_at: null,
      });
      setFiles([]);

      // refresh list for edit tab
      loadProducts(authToken);
      setTab("edit");
    } catch (e: any) {
      if (!handleAuthError(e))
        toast.error(e?.message || "Failed to create product");
    } finally {
      setCreating(false);
    }
  }

  /* ---------- Edit product actions ---------- */

  async function updateProduct(partial: Partial<Product>) {
    const authToken = token || getAccessToken();
    if (!authToken) return router.push("/admin/login");
    if (!selected) return;

    setSavingEdit(true);
    try {
      const updated: Product = await fetchJSON(
        `${API_BASE}/admin/products/${selected.id}/`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${authToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(partial),
        }
      );

      toast.success("Product updated");
      setSelected(updated);

      // refresh grid data
      await loadProducts(authToken);
    } catch (e: any) {
      if (!handleAuthError(e)) toast.error(e?.message || "Failed to update");
    } finally {
      setSavingEdit(false);
    }
  }

  async function deactivateProduct(productId: number) {
    const authToken = token || getAccessToken();
    if (!authToken) return router.push("/admin/login");

    try {
      await fetchJSON(`${API_BASE}/admin/products/${productId}/`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${authToken}` },
      });
      toast.success("Product deactivated");
      setSelected(null);
      await loadProducts(authToken);
    } catch (e: any) {
      if (!handleAuthError(e))
        toast.error(e?.message || "Failed to deactivate");
    }
  }

  async function deleteImage(imageId: number) {
    const authToken = token || getAccessToken();
    if (!authToken) return router.push("/admin/login");
    if (!selected) return;

    try {
      await fetchJSON(`${API_BASE}/admin/images/${imageId}/`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${authToken}` },
      });
      toast.success("Image removed");
      // refresh selected & grid
      await loadProducts(authToken);
      const refreshed = products.find((p) => p.id === selected.id);
      if (refreshed) setSelected(refreshed);
    } catch (e: any) {
      if (!handleAuthError(e))
        toast.error(e?.message || "Failed to delete image");
    }
  }

  async function uploadMoreImages() {
    const authToken = token || getAccessToken();
    if (!authToken) return router.push("/admin/login");
    if (!selected) return;

    if (moreFiles.length === 0) return toast.message("Select images first");

    setUploadingMore(true);
    try {
      await uploadImages(selected.id, authToken, moreFiles);
      toast.success("Images uploaded");
      setMoreFiles([]);
      await loadProducts(authToken);
      const refreshed = products.find((p) => p.id === selected.id);
      if (refreshed) setSelected(refreshed);
    } catch (e: any) {
      if (!handleAuthError(e))
        toast.error(e?.message || "Failed to upload images");
    } finally {
      setUploadingMore(false);
    }
  }

  /* -----------------------------
    Render guards
  ------------------------------ */
  if (!token) {
    return (
      <Loading />
    );
  }

  /* -----------------------------
    Page
  ------------------------------ */

  return (
    <main className="space-y-8">
      {/* Header */}
      <header className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl text-orange-500 font-semibold tracking-tight">
              Admin Dashboard
            </h1>
            <p className="text-sm text-gray-600">
              Manage products, images, and orders.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              onClick={handleLogout}
              className="gap-2">
              <LogOut className="h-4 w-4" />
              Logout
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          <Button
            variant={tab === "add" ? "default" : "secondary"}
            onClick={() => setTab("add")}
            className="gap-2">
            <Plus className="h-4 w-4" />
            Add Products
          </Button>

          <Button
            variant={tab === "edit" ? "default" : "secondary"}
            onClick={() => setTab("edit")}
            className="gap-2">
            <Package className="h-4 w-4" />
            Edit Products
          </Button>

          <Button
            variant={tab === "orders" ? "default" : "secondary"}
            onClick={() => setTab("orders")}
            className="gap-2">
            <ShoppingBag className="h-4 w-4" />
            View Orders
          </Button>
        </div>
      </header>

      {/* Content */}
      {tab === "add" && (
        <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-2xl border bg-white p-5 shadow-sm">
            <div className="mb-4">
              <h2 className="text-lg font-semibold">Add Product</h2>
              <p className="text-sm text-gray-600">
                Create a new product for preorder.
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-1">
                <Input
                  placeholder="Product name"
                  value={p.name}
                  onChange={(e) => {
                    setP({ ...p, name: e.target.value });
                    if (errors.name) setErrors({ ...errors, name: undefined });
                  }}
                />
                {errors.name ? (
                  <p className="text-sm text-red-600">{errors.name[0]}</p>
                ) : null}
              </div>

              <div className="space-y-1">
                <Input
                  placeholder="Price (NGN)"
                  type="number"
                  value={p.price}
                  onChange={(e) => {
                    setP({ ...p, price: e.target.value });
                    if (errors.price)
                      setErrors({ ...errors, price: undefined });
                  }}
                />
                {errors.price ? (
                  <p className="text-sm text-red-600">{errors.price[0]}</p>
                ) : null}
              </div>

              <Textarea
                placeholder="Description"
                value={p.description}
                onChange={(e) => setP({ ...p, description: e.target.value })}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  placeholder="Expected delivery (e.g. 7–14 days)"
                  value={p.expected_delivery}
                  onChange={(e) =>
                    setP({ ...p, expected_delivery: e.target.value })
                  }
                />
                <DatePicker
                  value={p.preorder_close_at}
                  onChange={(isoString) =>
                    setP({ ...p, preorder_close_at: isoString })
                  }
                />
              </div>

              <ImageDropzone
                files={files}
                setFiles={(next) => {
                  setFiles(next);
                  if (errors.images)
                    setErrors({ ...errors, images: undefined });
                }}
                error={errors.images?.[0]}
              />

              <Button
                onClick={createProduct}
                disabled={creating}
                className="w-full">
                {creating ? "Creating..." : "Create Product"}
              </Button>
            </div>
          </div>

          {/* Side panel / tips */}
          <div className="rounded-2xl border bg-gray-50 p-5">
            <h3 className="font-semibold">Tips</h3>
            <ul className="mt-3 space-y-2 text-sm text-gray-700">
              <li>• Upload clean images (square works best).</li>
              <li>• Use “Expected delivery” to reduce customer questions.</li>
              <li>
                • You can deactivate a product later instead of deleting
                permanently.
              </li>
              <li>
                • Payments are verified by webhook, so orders update reliably.
              </li>
            </ul>
          </div>
        </section>
      )}

      {tab === "orders" && (
        <section className="rounded-2xl border bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">Orders</h2>
              <p className="text-sm text-gray-600">
                Track pending, paid, and failed orders.
              </p>
            </div>

            <Button
              variant="secondary"
              onClick={() => loadOrders(token)}
              disabled={loadingOrders}>
              {loadingOrders ? "Refreshing..." : "Refresh"}
            </Button>
          </div>

          <div className="space-y-3">
            {orders.map((o) => (
              <div key={o.id} className="rounded-2xl border p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <div className="text-sm font-semibold">#{o.id}</div>
                      <StatusPill status={o.status} />
                    </div>
                    <div className="text-sm text-gray-700">
                      {o.product.name}
                    </div>
                    <div className="text-xs text-gray-500">
                      {o.full_name} • {o.phone} • {o.email}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-sm text-gray-600">Total</div>
                    <div className="text-lg font-semibold">
                      {formatNaira(o.total_amount)}
                    </div>
                  </div>
                </div>

                <div className="mt-3 text-sm text-gray-600">{o.address}</div>
              </div>
            ))}

            {orders.length === 0 && (
              <div className="rounded-2xl border border-dashed p-8 text-center text-sm text-gray-500">
                No orders yet.
              </div>
            )}
          </div>
        </section>
      )}

      {tab === "edit" && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">Edit Products</h2>
              <p className="text-sm text-gray-600">
                Update, deactivate and manage images.
              </p>
            </div>

            <Button
              variant="secondary"
              onClick={() => loadProducts(token)}
              disabled={loadingProducts}>
              {loadingProducts ? "Refreshing..." : "Refresh"}
            </Button>
          </div>

          {/* Product grid */}
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {products.map((prod) => {
              const cover = prod.images?.[0]?.image_url;
              return (
                <div
                  key={prod.id}
                  className="rounded-2xl border bg-white p-4 shadow-sm">
                  <div className="aspect-square overflow-hidden rounded-xl bg-gray-50">
                    {cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={cover}
                        alt={prod.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <img
                        src="/no-image.jpeg"
                        alt="no-image"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>

                  <div className="mt-3 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold leading-tight">
                        {prod.name}
                      </div>
                      <span
                        className={cn(
                          "rounded-full border px-2 py-0.5 text-xs",
                          prod.is_active
                            ? "border-green-200 bg-green-50 text-green-700"
                            : "border-gray-200 bg-gray-50 text-gray-600"
                        )}>
                        {prod.is_active ? "Active" : "Inactive"}
                      </span>
                    </div>
                    <div className="text-sm text-gray-700">
                      {formatNaira(prod.price)}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <Sheet>
                      <SheetTrigger asChild>
                        <Button
                          variant="secondary"
                          className="gap-2"
                          onClick={() => setSelected(prod)}>
                          <PencilLine className="h-4 w-4" />
                          Edit
                        </Button>
                      </SheetTrigger>

                      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
                        <SheetHeader>
                          <SheetTitle>Edit Product</SheetTitle>
                        </SheetHeader>

                        {!selected ? (
                          <div className="mt-6 text-sm text-gray-600">
                            Select a product…
                          </div>
                        ) : (
                          <div className="mt-6 space-y-5">
                            <div className="grid gap-3">
                              <div className="space-y-1">
                                <p className="text-xs text-gray-500">Name</p>
                                <Input
                                  value={selected.name}
                                  onChange={(e) =>
                                    setSelected({
                                      ...selected,
                                      name: e.target.value,
                                    })
                                  }
                                />
                              </div>

                              <div className="space-y-1">
                                <p className="text-xs text-gray-500">
                                  Price (NGN)
                                </p>
                                <Input
                                  type="number"
                                  value={selected.price}
                                  onChange={(e) =>
                                    setSelected({
                                      ...selected,
                                      price: Number(e.target.value) as any,
                                    })
                                  }
                                />
                              </div>

                              <div className="space-y-1">
                                <p className="text-xs text-gray-500">
                                  Description
                                </p>
                                <Textarea
                                  value={selected.description || ""}
                                  onChange={(e) =>
                                    setSelected({
                                      ...selected,
                                      description: e.target.value,
                                    })
                                  }
                                />
                              </div>

                              <div className="grid gap-3 sm:grid-cols-2">
                                <div className="space-y-1">
                                  <p className="text-xs text-gray-500">
                                    Expected delivery
                                  </p>
                                  <Input
                                    value={selected.expected_delivery || ""}
                                    onChange={(e) =>
                                      setSelected({
                                        ...selected,
                                        expected_delivery: e.target.value,
                                      })
                                    }
                                  />
                                </div>

                                <div className="space-y-1">
                                  <p className="text-xs text-gray-500">
                                    Preorder close
                                  </p>
                                  <DatePicker
                                    value={selected.preorder_close_at ?? null}
                                    onChange={(isoString) =>
                                      setSelected({
                                        ...selected,
                                        preorder_close_at: isoString,
                                      })
                                    }
                                  />
                                </div>
                              </div>

                              <div className="flex items-center justify-between rounded-2xl border p-3">
                                <div>
                                  <p className="text-sm font-medium">Active</p>
                                  <p className="text-xs text-gray-500">
                                    Hide product if inactive
                                  </p>
                                </div>
                                <Switch
                                  checked={!!selected.is_active}
                                  onCheckedChange={(v) =>
                                    setSelected({ ...selected, is_active: v })
                                  }
                                />
                              </div>
                            </div>

                            {/* Images (existing) */}
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <p className="text-sm font-semibold">Images</p>
                              </div>

                              {selected.images?.length ? (
                                <div className="grid grid-cols-3 gap-3">
                                  {selected.images.map((img) => (
                                    <div
                                      key={img.id}
                                      className="group relative aspect-square overflow-hidden rounded-xl border bg-gray-50">
                                      {/* eslint-disable-next-line @next/next/no-img-element */}
                                      <img
                                        src={img.image_url}
                                        alt="product"
                                        className="h-full w-full object-cover"
                                      />
                                      <button
                                        type="button"
                                        className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-red-600 shadow-sm opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition"
                                        onClick={() => deleteImage(img.id)}
                                        aria-label="Delete image">
                                        <Trash2 className="h-4 w-4 text-white" />
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <div className="rounded-2xl border border-dashed p-4 text-sm text-gray-500">
                                  No images yet.
                                </div>
                              )}

                              {/* Upload more images */}
                              <div className="rounded-2xl border bg-gray-50 p-3">
                                <p className="text-sm font-medium">
                                  Upload more
                                </p>
                                <p className="text-xs text-gray-500">
                                  Add extra images to this product.
                                </p>

                                <div className="mt-3 flex flex-col gap-2">
                                  <Input
                                    type="file"
                                    multiple
                                    accept="image/*"
                                    className="text-md"
                                    onChange={(e) => {
                                      const list = e.target.files
                                        ? Array.from(e.target.files)
                                        : [];
                                      setMoreFiles(list);
                                    }}
                                  />
                                  <Button
                                    variant="secondary"
                                    onClick={uploadMoreImages}
                                    disabled={
                                      uploadingMore || moreFiles.length === 0
                                    }
                                    className="gap-2">
                                    <UploadCloud className="h-4 w-4" />
                                    {uploadingMore
                                      ? "Uploading..."
                                      : "Upload selected"}
                                  </Button>
                                </div>
                              </div>
                            </div>

                            {/* Actions */}
                            <div className="flex gap-2 justify-between">
                              <Button
                                onClick={() =>
                                  updateProduct({
                                    name: selected.name,
                                    price: selected.price,
                                    description: selected.description,
                                    expected_delivery:
                                      selected.expected_delivery,
                                    preorder_close_at:
                                      selected.preorder_close_at,
                                    is_active: selected.is_active,
                                  })
                                }
                                disabled={savingEdit}
                                className="w-full sm:w-auto">
                                {savingEdit ? "Saving..." : "Update"}
                              </Button>

                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="destructive"
                                    className="w-full sm:w-auto gap-2 ">
                                    <Trash2 className="h-4 w-4" />
                                    Deactivate
                                  </Button>
                                </AlertDialogTrigger>

                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>
                                      Deactivate product?
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>
                                      This will hide the product from customers,
                                      but keep it in your records.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>
                                      Cancel
                                    </AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() =>
                                        deactivateProduct(selected.id)
                                      }>
                                      Deactivate
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </div>
                        )}
                      </SheetContent>
                    </Sheet>

                    {/* quick active toggle in grid */}
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500">Active</span>
                      <Switch
                        checked={!!prod.is_active}
                        onCheckedChange={(v) =>
                          updateProduct.call(null, { id: prod.id } as any)
                        }
                        // ↑ we won’t use this quick toggle directly because updateProduct uses selected
                        // If you want quick toggle from grid, tell me and I’ll wire a separate function.
                        disabled
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {products.length === 0 && (
            <div className="rounded-2xl border border-dashed p-8 text-center text-sm text-gray-500">
              No products yet. Create one in “Add Products”.
            </div>
          )}
        </section>
      )}
    </main>
  );
}

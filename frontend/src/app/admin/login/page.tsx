"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { API_BASE } from "@/lib/api";
import { Button, Input } from "@/components/ui";
import { toast } from "sonner";
import { Eye, EyeOff } from "lucide-react";
import * as yup from "yup";

// ----- Types -----
type FieldErrors = Partial<Record<"username" | "password", string[]>>;

// ----- Yup Schema -----
const loginSchema = yup.object({
  username: yup.string().required("Username is required"),
  password: yup.string().required("Password is required"),
});

// ----- Component -----
export default function AdminLoginPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [form, setForm] = useState({
    username: "",
    password: "",
  });

  // Update field & clear error
  function updateField<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) {
      setErrors((e) => ({ ...e, [key]: undefined }));
    }
  }

  async function login() {
    if (loading) return;

    setLoading(true);
    setErrors({});

    // ----- Client-side validation (ONLY field errors) -----
    try {
      await loginSchema.validate(form, { abortEarly: false });
    } catch (err: any) {
      const fieldErrors: FieldErrors = {};
      err.inner?.forEach((e: any) => {
        if (e.path) {
          fieldErrors[e.path as keyof FieldErrors] = [e.message];
        }
      });
      setErrors(fieldErrors);
      setLoading(false);
      return;
    }

    const toastId = toast.loading("Signing in...");

    try {
      const res = await fetch(
        `${API_BASE.replace("/api", "")}/api/auth/login/`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        }
      );

      // ----- Auth error → TOAST ONLY -----
      if (!res.ok) {
        const data = await res.json();
        toast.error(data?.detail || "Invalid username or password", {
          id: toastId,
        });
        setLoading(false);
        return;
      }

      const data = await res.json(); // { access, refresh }
      localStorage.setItem("admin_access", data.access);
      localStorage.setItem("admin_refresh", data.refresh);

      toast.success("Logged in", { id: toastId });
      router.push("/admin");
    } catch {
      toast.error("Something went wrong", { id: toastId });
      setLoading(false);
    }
  }

  return (
    <main className="max-w-md mx-auto space-y-4">
      <h1 className="text-xl font-semibold">Admin Login</h1>

      {/* Username */}
      <div className="space-y-1">
        <Input
          placeholder="Username"
          value={form.username}
          onChange={(e) => updateField("username", e.target.value)}
        />
        {errors.username && (
          <p className="text-sm text-red-600">{errors.username[0]}</p>
        )}
      </div>

      {/* Password */}
      {/* Password */}
      <div className="space-y-1">
        <div className="relative">
          <Input
            placeholder="Password"
            type={showPassword ? "text" : "password"}
            value={form.password}
            onChange={(e) => updateField("password", e.target.value)}
            className="pr-10"
          />

          <button
            type="button"
            onClick={() => setShowPassword((s) => !s)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
            aria-label={showPassword ? "Hide password" : "Show password"}>
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>

        {errors.password && (
          <p className="text-sm text-red-600">{errors.password[0]}</p>
        )}
      </div>

      <Button onClick={login} disabled={loading} className="w-full">
        {loading ? "Signing in..." : "Sign in"}
      </Button>
    </main>
  );
}

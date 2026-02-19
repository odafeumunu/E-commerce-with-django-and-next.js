"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Order } from "@/lib/types";
import { formatNaira } from "@/lib/money";
import { Button } from "@/components/ui";
import { CheckCircle, XCircle, Clock } from "lucide-react";
import Loading from "@/components/Loading";
import { ChevronLeft, Package } from "lucide-react";


export default function SuccessPage() {
  const sp = useSearchParams();
  const router = useRouter();
  const reference = sp.get("reference") || "";

  const [order, setOrder] = useState<Order | null>(null);
  const [status, setStatus] = useState<
    "success" | "pending" | "failed" | "error" | null
  >(null);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    if (!reference) return;

    (async () => {
      try {
        const data = await api<{ status: string; order: Order }>(
          `/payments/verify/?reference=${reference}`
        );
        setOrder(data.order);
        if (data.status === "success") setStatus("success");
        else if (data.status === "pending") setStatus("pending");
        else setStatus("failed");
      } catch (e: any) {
        setError(e.message || "Verification failed");
        setStatus("error");
      }
    })();
  }, [reference]);

  if (!reference) {
    return (
      <main className="max-w-lg mx-auto mt-12">Missing payment reference.</main>
    );
  }

  // ----- Helper for status icon -----
  const StatusIcon = () => {
    if (status === "success")
      return <CheckCircle className="text-green-500 w-16 h-16 mx-auto" />;
    if (status === "pending")
      return <Clock className="text-yellow-500 w-16 h-16 mx-auto" />;
    return <XCircle className="text-red-500 w-16 h-16 mx-auto" />;
  };

  return (
    <main className="max-w-lg mx-auto mt-12 bg-white p-6 rounded-xl border space-y-6">
      <StatusIcon />

      {status === "error" ? (
        <p className="text-center text-red-600">{error}</p>
      ) : !order ? (
        <Loading />
      ) : (
        <div className="space-y-4">
          <h1
            className={`text-xl font-semibold text-center mb-10 ${
              status === "success"
                ? "text-green-500"
                : status === "pending"
                ? "text-yellow-500"
                : "text-red-500"
            }`}>
            {status === "success"
              ? "Payment Successful!"
              : status === "pending"
              ? "Payment Pending"
              : "Payment Failed"}
          </h1>

          <div className="border rounded-lg p-4 space-y-2 bg-gray-50">
            <p className="text-sm text-gray-600">
              <span className="font-medium">Order:</span> #{order.id}
            </p>
            <p className="text-sm text-gray-600">
              <span className="font-medium">Status:</span> {order.status}
            </p>
            <p className="text-sm text-gray-600">
              <span className="font-medium">Item:</span> {order.product.name}
            </p>
            <p className="text-sm text-gray-600">
              <span className="font-medium">Quantity:</span> {order.quantity}
            </p>
            <p className="text-sm text-gray-600">
              <span className="font-medium">Total:</span>{" "}
              {formatNaira(order.total_amount)}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              variant="outline"
              className="w-full flex items-center justify-center gap-2"
              onClick={() => router.push("/")}>
              <ChevronLeft className="w-4 h-4" />
              Return to Store
            </Button>

            <Button className="w-full flex items-center justify-center gap-2  bg-green-500 hover:bg-green-600">
              <Package className="w-4 h-4" />
              Track Order
            </Button>
          </div>

          {status === "failed" && (
            <p className="text-sm text-red-600 text-center">
              Payment failed. Please try again or contact support.
            </p>
          )}
        </div>
      )}
    </main>
  );
}

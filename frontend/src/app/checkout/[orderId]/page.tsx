"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui";

export default function CheckoutRedirectPage({ params }: { params: { orderId: string } }) {
  const [url, setUrl] = useState<string>("");
  const [err, setErr] = useState<string>("");

  useEffect(() => {
    (async () => {
      try {
        const data = await api<{ authorization_url: string }>("/payments/initialize/", {
          method: "POST",
          body: JSON.stringify({ order_id: Number(params.orderId) }),
        });
        setUrl(data.authorization_url);
        window.location.href = data.authorization_url;
      } catch (e: any) {
        setErr(e.message || "Failed to initialize payment");
      }
    })();
  }, [params.orderId]);

  return (
    <main className="max-w-lg mx-auto space-y-4">
      <h1 className="text-xl font-semibold">Redirecting to Paystack…</h1>
      {err ? (
        <p className="text-sm text-red-600">{err}</p>
      ) : (
        <>
          <p className="text-sm text-gray-600">
            If you are not redirected automatically, click below.
          </p>
          <Button variant="outline" disabled={!url} className="w-fit">
            <a href={url}>Continue</a>
          </Button>
        </>
      )}
    </main>
  );
}

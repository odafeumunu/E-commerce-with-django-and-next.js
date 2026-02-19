import * as React from "react";
import { cn } from "@/lib/cn";

export function Badge({ className, variant="default", ...props }:
  React.HTMLAttributes<HTMLSpanElement> & { variant?: "default" | "secondary" }) {
  const base = "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium";
  const styles = variant === "secondary" ? "bg-gray-100 text-gray-700" : "bg-gray-900 text-white";
  return <span className={cn(base, styles, className)} {...props} />;
}

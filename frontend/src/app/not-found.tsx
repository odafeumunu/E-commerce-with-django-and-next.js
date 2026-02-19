"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Home } from "lucide-react";

export default function NotFound() {
  const router = useRouter();

  return (
    <main className="flex items-center justify-center px-6">
      <div className="flex flex-col items-center text-center max-w-md space-y-6">
        {/* Image / GIF */}
        <Image
          src="/404.gif"
          alt="Page not found"
          width={320}
          height={320}
          className="mx-auto"
          priority
        />

        {/* Text */}
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold">Page not found</h1>
          <p className="text-muted-foreground">
            The page you’re looking for doesn’t exist or was moved.
          </p>
        </div>

        {/* Button */}
        <Button
          onClick={() => router.push("/")}
          className="flex items-center gap-2">
          <Home className="w-4 h-4" />
          Back to home
        </Button>
      </div>
    </main>
  );
}

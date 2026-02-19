import { ChevronDown } from "lucide-react";
import Link from "next/link";

export default function Header() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-transparent backdrop-blur-md border-b border-black/10">
      <div className="mx-auto max-w-6xl px-6">
        <div className="flex h-16 items-center justify-between">
          {/* Left: Logo + Brand */}
          <Link href="/" className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-md bg-black text-white flex items-center justify-center font-bold">
              L
            </div>
            <span className="text-lg font-semibold tracking-tight">
              Brand<span className="text-orange-500">Name</span>
            </span>
          </Link>

          {/* Right: Currency */}
          <div className="flex items-center">
            <div className="flex items-center gap-1 rounded-full border border-black/20 px-3 py-1 text-sm font-medium cursor-pointer hover:bg-black/5 transition">
              <span>NGN</span>
              <ChevronDown size={14} />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

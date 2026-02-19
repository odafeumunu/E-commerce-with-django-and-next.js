import ProductCard from "@/components/ProductCard";
import { api } from "@/lib/api";
import { Product } from "@/lib/types";

export default async function HomePage() {
  const products = await api<Product[]>("/products/");

  return (
    <main className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold text-orange-500">All Products</h1>
        <p className="text-sm text-gray-600">
          Shop items easily — pay online and get confirmation instantly.
        </p>
      </header>

      <section className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {products.map((p) => (
          <ProductCard key={p.id} p={p} />
        ))}
      </section>
    </main>
  );
}

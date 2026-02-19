import Link from "next/link";
import { api } from "@/lib/api";
import { Product } from "@/lib/types";
import { formatNaira } from "@/lib/money";
import { Button, Badge, Separator } from "@/components/ui";
import { ProductImageGallery } from "@/components/ProductImageGallery";


type PageProps = {
  params: Promise<{ slug: string }>;
};

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;

  const p = await api<Product>(`/products/${slug}/`);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "";
  const shareText = encodeURIComponent(
    `${p.name}\nPrice: ${formatNaira(p.price)}\nOrder here: ${siteUrl}/p/${
      p.slug
    }`
  );

  return (
    <main className="space-y-6">
      <div className="grid md:grid-cols-2 gap-6">
        <ProductImageGallery images={p.images ?? []} name={p.name} />

        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <h1 className="text-2xl font-semibold">{p.name}</h1>
              <Badge variant={p.is_preorder_open ? "default" : "secondary"}>
                {p.is_preorder_open ? "Preorder Open" : "Closed"}
              </Badge>
            </div>
            <div className="text-lg">{formatNaira(p.price)}</div>
          </div>

          <Separator />

          {p.description ? (
            <p className="text-sm text-gray-600 whitespace-pre-wrap">
              {p.description}
            </p>
          ) : (
            <p className="text-sm text-gray-600">No description yet.</p>
          )}

          <div className="text-sm space-y-1">
            {p.preorder_close_at && (
              <div>
                <span className="text-gray-600">Preorder closes: </span>
                {new Date(p.preorder_close_at).toLocaleString()}
              </div>
            )}
            {p.expected_delivery && (
              <div>
                <span className="text-gray-600">Expected delivery: </span>
                {p.expected_delivery}
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <Button className="w-full sm:w-auto" disabled={!p.is_preorder_open}>
              <Link href={`/checkout/new?product=${p.slug}`}>
                Buy / Preorder
              </Link>
            </Button>

            <Button variant="secondary" className="w-full sm:w-auto">
              <a
                href={`https://wa.me/?text=${shareText}`}
                target="_blank"
                rel="noreferrer">
                Share to WhatsApp
              </a>
            </Button>
          </div>
        </div>
      </div>
    </main>
  );
}

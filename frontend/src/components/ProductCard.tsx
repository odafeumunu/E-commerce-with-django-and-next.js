import Link from "next/link";
import { Card, CardContent, Badge } from "@/components/ui";
import { Product } from "@/lib/types";
import { formatNaira } from "@/lib/money";

export default function ProductCard({ p }: { p: Product }) {
  const img = p.images?.[0]?.image_url;

  return (
    <Link href={`/p/${p.slug}`}>
      <Card className="overflow-hidden hover:shadow-md transition">
        <div className="aspect-square bg-gray-50 flex items-center justify-center">
          {img ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={img}
              alt={p.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <img
              src="/no-image.jpeg"
              alt="no-image"
              className="w-full h-full object-cover"
            />
          )}
        </div>
        <CardContent className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="font-medium leading-tight">{p.name}</div>
            <Badge variant={p.is_preorder_open ? "default" : "secondary"}>
              {p.is_preorder_open ? "Open" : "Closed"}
            </Badge>
          </div>
          <div className="text-sm text-gray-600">{formatNaira(p.price)}</div>
        </CardContent>
      </Card>
    </Link>
  );
}

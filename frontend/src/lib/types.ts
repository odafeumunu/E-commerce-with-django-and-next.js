export type ProductImage = { id: number; image_url: string };

export type Product = {
  id: number;
  name: string;
  slug: string;
  price: number;
  description: string;
  preorder_close_at: string | null;
  expected_delivery: string;
  is_active: boolean;
  is_preorder_open: boolean;
  images: ProductImage[];
  created_at: string;
};

export type Order = {
  id: number;
  product: Product;
  quantity: number;
  full_name: string;
  phone: string;
  email: string;
  address: string;
  total_amount: number;
  status: "PENDING" | "PAID" | "FAILED";
  paystack_reference: string;
  paid_at: string | null;
  created_at: string;
};

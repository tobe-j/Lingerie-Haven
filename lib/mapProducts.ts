import { placeholderFor } from "./placeholders";
import { sortSizes } from "./sizes";
import type { Product } from "./types";

export const PRODUCT_SELECT =
  "id, slug, name, brand, category, subcategory, price_ngn, badge, image_url, created_at, product_variants(size, color, stock)";

export interface ProductRow {
  id: string;
  slug: string;
  name: string;
  brand: string | null;
  category: string;
  subcategory: string | null;
  price_ngn: number;
  badge: string | null;
  image_url: string | null;
  product_variants: { size: string; color: string; stock: number }[];
}

// Generic stock photos are unreliable for specific product listings; merchant-uploaded images remain untouched.
const isGenericStockImage = (imageUrl: string | null) =>
  imageUrl?.startsWith("https://images.pexels.com/photos/");

/** Converts a Supabase row (with its variants) into the shape the storefront components use. */
export function mapProductRow(row: ProductRow): Product {
  const variants = row.product_variants ?? [];
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    subcategory: row.subcategory ?? "",
    price: row.price_ngn,
    badge: row.badge ?? "",
    image:
      row.image_url && !isGenericStockImage(row.image_url)
        ? row.image_url
        : placeholderFor(row.category, row.subcategory),
    sizes: sortSizes(Array.from(new Set(variants.map((v) => v.size)))),
    colors: Array.from(new Set(variants.map((v) => v.color).filter(Boolean))),
    variants,
    stock: variants.reduce((total, variant) => total + variant.stock, 0),
    ...(row.brand ? { brand: row.brand } : {}),
  };
}

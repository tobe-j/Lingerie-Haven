import type { Product } from "./types";

/** Units available for one size and colour. Legacy/demo products use their aggregate stock. */
export function stockFor(product: Product, size: string, color = ""): number {
  if (!product.variants) return product.stock;
  return product.variants.find((variant) => variant.size === size && variant.color === color)?.stock ?? 0;
}

export function firstAvailableVariant(product: Product): { size: string; color: string } {
  const available = product.variants?.find((variant) => variant.stock > 0);
  return available ?? { size: product.sizes[0] ?? "Standard", color: product.colors?.[0] ?? "" };
}

/** First size that can actually be bought in a colour, falling back to the first size. */
export function firstAvailableSize(product: Product, color = ""): string {
  return (
    product.sizes.find((size) => stockFor(product, size, color) > 0) ??
    product.sizes[0] ??
    "Standard"
  );
}

export function firstAvailableColor(product: Product, size: string): string {
  return (
    product.variants?.find((variant) => variant.size === size && variant.stock > 0)?.color ??
    product.colors?.[0] ??
    ""
  );
}

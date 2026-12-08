export interface Product {
  id: string;
  slug: string;
  name: string;
  category: string;
  subcategory: string;
  price: number;
  stock: number;
  badge: string;
  sizes: string[];
  colors?: string[];
  variants?: ProductVariant[];
  image: string;
  /** Optional brand, entered in the merchant portal. Older products have none. */
  brand?: string;
}

export interface ProductVariant {
  size: string;
  color: string;
  stock: number;
}

export interface CategoryMeta {
  eyebrow: string;
  title: string;
  description: string;
  subcategories: string[];
  sizes: string[];
}

export interface CartItem {
  id: string;
  name: string;
  size: string;
  color?: string;
  price: number;
  image: string;
  qty: number;
}

export type SortCriteria = "default" | "low-to-high" | "high-to-low" | "stock";

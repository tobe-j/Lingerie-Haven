import { CATEGORY_META } from "./data";

/** Category display names (e.g. "Men’s wear") <-> URL slugs (e.g. "mens-wear"). */
export function categoryToSlug(category: string): string {
  return category
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

export function slugToCategory(slug: string): string | null {
  const match = Object.keys(CATEGORY_META).find((c) => categoryToSlug(c) === slug);
  return match ?? null;
}

export function categoryHref(category: string, subcategory?: string): string {
  const base = `/category/${categoryToSlug(category)}`;
  return subcategory && subcategory !== "all" ? `${base}?sub=${encodeURIComponent(subcategory)}` : base;
}

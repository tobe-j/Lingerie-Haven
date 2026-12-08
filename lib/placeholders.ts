import { CATEGORY_META } from "./data";

/** Used when a category is unknown. */
export const DEFAULT_PLACEHOLDER = "/placeholders/default.svg";

const PHOTO_PLACEHOLDERS: Partial<Record<keyof typeof CATEGORY_META, string>> = {
  Lingerie: "/hero-lingerie.png",
  Shapewear: "/shapewear.png",
  Nightwear: "/nightwear.png",
  Swimwear: "/swimwear.png",
  "Men’s wear": "/mens-wear.png",
  "Bath and Body": "/bath-and-body.png",
  Accessories: "/accessories.png",
};

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");

/**
 * The branded placeholder that matches a category / subcategory, e.g. a bra for Lingerie → Bras.
 * SVG files live in public/placeholders (made by `node scripts/generate-placeholders.mjs`).
 * Falls back to the category picture, then to a generic one.
 */
export function placeholderFor(category?: string | null, subcategory?: string | null): string {
  if (!category) return DEFAULT_PLACEHOLDER;
  const key = Object.keys(CATEGORY_META).find((c) => c.toLowerCase() === category.trim().toLowerCase());
  if (!key) return DEFAULT_PLACEHOLDER;
  const base = `/placeholders/${slugify(key)}`;
  const sub = subcategory?.trim().toLowerCase();
  const match = sub ? CATEGORY_META[key].subcategories.find((s) => s.toLowerCase() === sub) : undefined;
  if (match) return `${base}--${slugify(match)}.svg`;
  return PHOTO_PLACEHOLDERS[key] ?? `${base}.svg`;
}

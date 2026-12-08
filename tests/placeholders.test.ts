import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CATEGORY_META, INITIAL_PRODUCTS } from "@/lib/data";
import { mapProductRow } from "@/lib/mapProducts";
import { DEFAULT_PLACEHOLDER, placeholderFor } from "@/lib/placeholders";

const PUBLIC_DIR = path.resolve(__dirname, "../public");
const DIR = path.join(PUBLIC_DIR, "placeholders");
const fileFor = (url: string) => path.join(PUBLIC_DIR, url.replace(/^\//, ""));

describe("placeholder pictures", () => {
  it("uses the supplied photos for the updated category placeholders", () => {
    for (const category of [
      "Lingerie",
      "Shapewear",
      "Nightwear",
      "Swimwear",
      "Men’s wear",
      "Bath and Body",
      "Accessories",
    ]) {
      expect(placeholderFor(category)).toMatch(
        /^\/(hero-lingerie|shapewear|nightwear|swimwear|mens-wear|bath-and-body|accessories)\.png$/,
      );
      expect(existsSync(fileFor(placeholderFor(category)))).toBe(true);
    }
  });

  it("exist for every category and every subcategory, with no stray files", () => {
    const expected = new Set<string>(["default.svg"]);
    for (const [category, meta] of Object.entries(CATEGORY_META)) {
      const categoryImage = placeholderFor(category);
      expect(existsSync(fileFor(categoryImage))).toBe(true);
      if (categoryImage.endsWith(".svg")) expected.add(path.basename(categoryImage));
      for (const sub of meta.subcategories) {
        const url = placeholderFor(category, sub);
        expect(url, `${category} / ${sub} should have its own picture`).toContain("--");
        expect(existsSync(fileFor(url))).toBe(true);
        expected.add(path.basename(url));
      }
    }
    const actual = new Set(readdirSync(DIR).filter((f) => f.endsWith(".svg")));
    expect([...expected].filter((f) => !actual.has(f))).toEqual([]); // nothing missing
    expect([...actual].filter((f) => !expected.has(f))).toEqual([]); // nothing orphaned
    expect(actual.size).toBe(expected.size);
  });

  it("are well-formed SVGs that are labelled with what they show", () => {
    for (const [category, meta] of Object.entries(CATEGORY_META)) {
      for (const sub of [undefined, ...meta.subcategories]) {
        const url = placeholderFor(category, sub);
        if (!url.endsWith(".svg")) continue;
        const svg = readFileSync(fileFor(url), "utf8");
        expect(svg.startsWith("<svg")).toBe(true);
        expect(svg.trim().endsWith("</svg>")).toBe(true);
        expect(svg).toContain('viewBox="0 0 600 800"');
        expect(svg).toContain(`aria-label="${(sub ?? category).replace(/&/g, "&amp;")}"`);
        expect(svg).not.toMatch(/https?:\/\//.source.replace("\\/\\/", "\\/\\/(?!www\\.w3\\.org)")); // no external requests
      }
    }
  });

  it("picks the closest match", () => {
    expect(placeholderFor("Lingerie", "Bras")).toBe("/placeholders/lingerie--bras.svg");
    expect(placeholderFor("Men’s wear", "Sock")).toBe("/placeholders/mens-wear--sock.svg");
    expect(placeholderFor("Bath and Body", "Body oils")).toBe("/placeholders/bath-and-body--body-oils.svg");
    expect(placeholderFor("Swimwear")).toBe("/swimwear.png"); // category with no subcategories
    expect(placeholderFor("swimwear", "")).toBe("/swimwear.png"); // case-insensitive
    expect(placeholderFor("LINGERIE", "baby DOLLS")).toBe("/placeholders/lingerie--baby-dolls.svg");
    expect(placeholderFor("Lingerie", "Something new")).toBe("/hero-lingerie.png"); // category photo fallback
    expect(placeholderFor("Garden")).toBe(DEFAULT_PLACEHOLDER); // unknown category
    expect(placeholderFor(null)).toBe(DEFAULT_PLACEHOLDER);
  });

  it("are what the original 22 products show, and every one of those files exists", () => {
    expect(INITIAL_PRODUCTS).toHaveLength(22);
    for (const p of INITIAL_PRODUCTS) {
      expect(p.image, p.name).toBe(placeholderFor(p.category, p.subcategory));
      expect(existsSync(fileFor(p.image)), p.name).toBe(true);
    }
  });

  it("are used for a product saved without a photo, but never replace a real photo", () => {
    const row = {
      id: "1",
      slug: "s",
      name: "Bra",
      brand: null,
      category: "Lingerie",
      subcategory: "Bras",
      price_ngn: 1000,
      badge: null,
      image_url: null,
      product_variants: [{ size: "34C", color: "", stock: 1 }],
    };
    expect(mapProductRow(row).image).toBe("/placeholders/lingerie--bras.svg");
    expect(
      mapProductRow({ ...row, image_url: "https://x.supabase.co/storage/v1/object/public/product-images/a.jpg" }).image,
    ).toBe("https://x.supabase.co/storage/v1/object/public/product-images/a.jpg");
    expect(
      mapProductRow({ ...row, image_url: "https://images.pexels.com/photos/6311600/pexels-photo-6311600.jpeg" }).image,
    ).toBe("/placeholders/lingerie--bras.svg");
  });
});

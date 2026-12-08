/** Bra size grid used by the merchant portal size picker (band × cup). */
export const BRA_BANDS = ["30", "32", "34", "36", "38", "40", "42", "44", "46", "48", "50"];
export const BRA_CUPS = ["A", "B", "C", "D", "DD", "E", "F", "FF", "G", "GG", "H", "HH"];

/** Subcategories that are sold by bra size. */
export function isBraSubcategory(category: string, subcategory: string): boolean {
  return category === "Lingerie" && (subcategory === "Bras" || subcategory === "Bra sets");
}

const ALPHA_RANK = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"];

/** Sorts bra sizes (32B, 32C, 34B…) by band then cup, then S/M/L-style sizes in order, then anything else. */
export function sortSizes(sizes: string[]): string[] {
  const key = (s: string): [number, number, string] => {
    const bra = s.match(/^(\d{2})([A-Z]{1,2})$/);
    if (bra) {
      const cup = BRA_CUPS.indexOf(bra[2]);
      return [0, parseInt(bra[1], 10) * 100 + (cup === -1 ? 99 : cup), s];
    }
    const alpha = ALPHA_RANK.indexOf(s);
    if (alpha !== -1) return [1, alpha, s];
    const num = parseFloat(s);
    return Number.isNaN(num) ? [3, 0, s] : [2, num, s];
  };
  return [...sizes].sort((x, y) => {
    const a = key(x),
      b = key(y);
    return a[0] - b[0] || a[1] - b[1] || a[2].localeCompare(b[2]);
  });
}

/** Sizes for non-bra Lingerie subcategories (Baby dolls, Panties, Panty sets, Hosiery, Dress ups). */
export const STANDARD_SIZES = ["S", "M", "L", "XL", "XXL"];

/** True for Lingerie subcategories that are NOT sold by bra size. */
export function isLingerieNonBra(category: string, subcategory: string): boolean {
  return (
    category === "Lingerie" && subcategory !== "all" && subcategory !== "" && !isBraSubcategory(category, subcategory)
  );
}

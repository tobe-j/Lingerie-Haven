"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CATEGORY_META } from "@/lib/data";
import { categoryHref } from "@/lib/routes";
import { isBraSubcategory, isLingerieNonBra, sortSizes, STANDARD_SIZES } from "@/lib/sizes";
import type { SortCriteria } from "@/lib/types";
import { ProductCard } from "./ProductCard";
import { useStore } from "./StoreProvider";

/** How many products a phone shows before the "show all" button. */
const PHONE_VISIBLE = 8;

export function Catalog({ category, subcategory }: { category: string; subcategory: string }) {
  const { sortedProducts, sortCriteria, setSortCriteria } = useStore();
  const router = useRouter();
  const [sizeFilter, setSizeFilter] = useState("all");
  // On phones only the first few products show at first, to keep the page short.
  const [showAll, setShowAll] = useState(false);

  const isAll = category === "all";
  const meta = isAll ? null : (CATEGORY_META[category] ?? null);
  const subcategories = meta?.subcategories ?? [];
  const selectedSubcategory = subcategories.find((sub) => sub.toLowerCase() === subcategory.toLowerCase()) ?? "all";
  const nonBra = isLingerieNonBra(category, subcategory);
  const bra = isBraSubcategory(category, subcategory);
  const metaSizes = meta?.sizes ?? (isAll ? [] : ["XS", "S", "M", "L", "XL"]);
  const baseSizes = nonBra ? STANDARD_SIZES : bra ? metaSizes.filter((s) => /^\d{2}[A-Z]{1,2}$/.test(s)) : metaSizes;
  // Include sizes merchants have added to products in this category (e.g. 38DD).
  const extraSizes =
    isAll || nonBra
      ? []
      : sortSizes(
          Array.from(
            new Set(
              sortedProducts
                .filter((p) => p.category.toLowerCase() === category.toLowerCase())
                .filter((p) => !bra || (p.subcategory || "").toLowerCase() === subcategory.toLowerCase())
                .flatMap((p) => p.sizes)
                .filter((s) => !baseSizes.includes(s) && (!bra || /^\d{2}[A-Z]{1,2}$/.test(s))),
            ),
          ),
        );
  const sizes = [...baseSizes, ...extraSizes];

  let items = isAll
    ? sortedProducts
    : sortedProducts.filter((p) => p.category.toLowerCase() === category.toLowerCase());
  if (!isAll && subcategory !== "all") {
    items = items.filter((p) => (p.subcategory || "").toLowerCase() === subcategory.toLowerCase());
  }
  if (!isAll && sizeFilter !== "all") {
    items = items.filter((p) => p.sizes && p.sizes.includes(sizeFilter));
  }

  const heading = isAll ? "The Collection" : subcategory !== "all" ? subcategory : `${category} Collection`;
  const subtitle = isAll ? "Lingerie, sleepwear, and everyday essentials." : "";
  const Heading = isAll ? "h2" : "h1";

  const resetFilters = () => {
    setSizeFilter("all");
    router.push(isAll ? "/" : categoryHref(category));
  };

  return (
    <main id="catalog" className="scroll-mt-28 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between border-b border-lh-border pb-5 sm:pb-6 mb-5 sm:mb-7 gap-4">
        <div className="min-w-0">
          <Heading className="text-3xl sm:text-4xl serif-title font-semibold tracking-tight text-lh-purple mt-1">
            {heading}
          </Heading>
          {subtitle && <p className="text-sm text-lh-muted leading-relaxed mt-2 max-w-xl">{subtitle}</p>}
          <p className="text-xs text-lh-muted mt-2">
            {items.length} {items.length === 1 ? "product" : "products"}
          </p>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 text-xs">
          <label htmlFor="price-sort" className="text-lh-muted font-semibold">
            Sort by
          </label>
          <select
            id="price-sort"
            value={sortCriteria}
            onChange={(e) => setSortCriteria(e.target.value as SortCriteria)}
            className="min-h-11 w-52 max-w-[65%] bg-white border border-lh-border px-3.5 py-2 text-xs text-lh-purple font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta rounded-sm"
          >
            <option value="default">Featured</option>
            <option value="low-to-high">Price: Low to High</option>
            <option value="high-to-low">Price: High to Low</option>
            <option value="stock">Availability</option>
          </select>
        </div>
      </div>

      {!isAll && (
        <div className="mb-6 grid gap-3 sm:grid-cols-2 py-4 border-y border-lh-border">
          {subcategories.length > 0 && (
            <div className="min-w-0">
              <label
                htmlFor="subcategory-filter"
                className="text-[10px] uppercase tracking-[0.14em] font-bold text-lh-muted mb-1.5 block"
              >
                Subcategory
              </label>
              <select
                id="subcategory-filter"
                value={selectedSubcategory}
                onChange={(e) => router.push(categoryHref(category, e.target.value))}
                className="min-h-11 w-full bg-lh-lavender border border-lh-border px-3.5 py-2 text-xs text-lh-purple font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta rounded-sm"
              >
                <option value="all">{`All ${category}`}</option>
                {subcategories.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="min-w-0">
            <label
              htmlFor="size-filter"
              className="text-[10px] uppercase tracking-[0.14em] font-bold text-lh-muted mb-1.5 block"
            >
              Size
            </label>
            <select
              id="size-filter"
              value={sizeFilter}
              onChange={(e) => setSizeFilter(e.target.value)}
              className="min-h-11 w-full bg-lh-lavender border border-lh-border px-3.5 py-2 text-xs text-lh-purple font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta rounded-sm"
            >
              <option value="all">All Sizes</option>
              {sizes.map((sz) => (
                <option key={sz} value={sz}>
                  {sz}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Product Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-8 sm:gap-x-6 sm:gap-y-10">
        {items.length === 0 ? (
          <div className="col-span-full text-center py-16 px-4 bg-white border border-lh-border rounded-sm">
            <p className="text-lh-muted text-sm mb-4">
              No pieces match this exact filter selection.
            </p>
            <button
              onClick={resetFilters}
              className="min-h-11 px-5 py-2.5 bg-lh-purple text-white text-xs font-semibold rounded-sm hover:bg-lh-purpleDark transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          items.map((product, i) => (
            <ProductCard key={product.id} product={product} hiddenOnPhone={!showAll && i >= PHONE_VISIBLE} />
          ))
        )}
      </div>
      {!showAll && items.length > PHONE_VISIBLE && (
        <div className="sm:hidden text-center mt-6">
          <button
            onClick={() => setShowAll(true)}
            className="w-full min-h-12 border border-lh-purple text-lh-purple text-xs font-semibold rounded-sm hover:bg-lh-purple hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta"
          >
            Show all {items.length} products
          </button>
        </div>
      )}
    </main>
  );
}

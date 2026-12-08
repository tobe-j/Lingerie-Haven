"use client";

import { useState } from "react";
import { formatNaira } from "@/lib/format";
import { placeholderFor } from "@/lib/placeholders";
import { SafeImg } from "./SafeImg";
import { useStore } from "./StoreProvider";

export function SearchModal() {
  const { modals, closeModal, products, openQuickView } = useStore();
  const [query, setQuery] = useState("");
  if (!modals.search) return null;

  const q = query.trim().toLowerCase();
  const matches = q
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          (p.subcategory && p.subcategory.toLowerCase().includes(q)) ||
          (p.brand && p.brand.toLowerCase().includes(q)) ||
          p.sizes.some((size) => size.toLowerCase().includes(q)),
      )
    : [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search products"
      className="fixed inset-0 z-50 bg-lh-plum/70 backdrop-blur-sm flex items-start justify-center pt-24 p-4"
    >
      <div className="bg-white max-w-xl w-full p-5 sm:p-6 border border-lh-border shadow-2xl rounded-sm">
        <div className="flex justify-between items-center pb-3 border-b border-lh-border">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search products"
            placeholder="Search by product, category, brand, or size..."
            className="w-full min-h-11 text-sm outline-none placeholder:text-lh-muted text-lh-purple focus-visible:ring-2 focus-visible:ring-lh-magenta"
            autoFocus
          />
          <button
            onClick={() => closeModal("search")}
            aria-label="Close"
            className="grid h-11 w-11 shrink-0 place-items-center text-lh-muted hover:text-lh-purple focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta"
          >
            ✕
          </button>
        </div>
        <div className="mt-4 max-h-60 overflow-y-auto space-y-2 text-xs">
          {!q ? (
            <span className="text-lh-muted">Type to search the collection...</span>
          ) : matches.length === 0 ? (
            <span className="text-lh-muted">No products match your search.</span>
          ) : (
            matches.map((m) => (
              <button
                key={m.id}
                type="button"
                className="w-full min-h-14 flex items-center justify-between gap-3 p-2 text-left hover:bg-lh-lavender border-b border-lh-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta"
                onClick={() => {
                  closeModal("search");
                  openQuickView(m.id);
                }}
              >
                <div className="flex items-center gap-3">
                  <SafeImg
                    src={m.image}
                    fallback={placeholderFor(m.category, m.subcategory)}
                    alt=""
                    className="w-8 h-10 object-cover rounded-sm"
                  />
                  <div>
                    <p className="font-serif font-bold text-lh-purple">{m.name}</p>
                    <span className="text-[10px] text-lh-magenta uppercase font-bold">
                      {m.subcategory ? `${m.category} • ${m.subcategory}` : m.category}
                    </span>
                  </div>
                </div>
                <span className="font-semibold tabular-nums text-lh-ink">{formatNaira(m.price)}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

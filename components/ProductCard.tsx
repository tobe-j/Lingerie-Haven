"use client";

import { formatNaira } from "@/lib/format";
import type { Product } from "@/lib/types";
import { placeholderFor } from "@/lib/placeholders";
import { SafeImg } from "./SafeImg";
import { useStore } from "./StoreProvider";

export function ProductCard({ product, hiddenOnPhone = false }: { product: Product; hiddenOnPhone?: boolean }) {
  const { openQuickView, addToBag } = useStore();
  const isSoldOut = product.stock <= 0;
  const catLabel = product.subcategory ? `${product.category} • ${product.subcategory}` : product.category;

  return (
    <div
      className={`group flex min-w-0 flex-col ${hiddenOnPhone ? "max-sm:hidden" : ""}`}
    >
      <button
        type="button"
        aria-label={`View ${product.name}`}
        className="relative block w-full aspect-[3/4] overflow-hidden bg-lh-lavender cursor-pointer rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta focus-visible:ring-offset-2"
        onClick={() => openQuickView(product.id)}
      >
        <SafeImg
          src={product.image}
          fallback={placeholderFor(product.category, product.subcategory)}
          alt={`${product.name} - Lingerie Haven Intimates Nigeria`}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          loading="lazy"
        />
        {product.badge && (
          <span className="absolute top-2.5 left-2.5 bg-lh-plum/85 text-white text-[9px] font-semibold uppercase tracking-[0.12em] px-2.5 py-1">
            {product.badge}
          </span>
        )}
        {isSoldOut && (
          <span className="absolute inset-0 bg-lh-plum/65 flex items-center justify-center text-xs tracking-[0.12em] uppercase font-semibold text-white">
            Sold Out
          </span>
        )}
      </button>
      <div className="pt-3 flex flex-col flex-grow justify-between">
        <div>
          <span className="block truncate text-[10px] uppercase tracking-[0.12em] text-lh-magenta font-semibold">
            {catLabel}
          </span>
          <h3
            className="serif-title text-base sm:text-lg leading-snug font-semibold text-lh-purple mt-1 group-hover:text-lh-magenta transition-colors"
          >
            <button type="button" onClick={() => openQuickView(product.id)} className="text-left focus-visible:outline-none focus-visible:underline">
              {product.name}
            </button>
          </h3>
          {product.brand && (
            <p className="text-[10px] uppercase tracking-[0.12em] text-lh-muted mt-1">{product.brand}</p>
          )}
        </div>
        <div className="mt-3 flex flex-col gap-2">
          <span className="text-sm font-semibold tabular-nums text-lh-ink">{formatNaira(product.price)}</span>
          {!isSoldOut ? (
            <button
              type="button"
              onClick={() =>
                product.colors && product.colors.length > 1
                  ? openQuickView(product.id)
                  : addToBag(product.id, null, 1, product.colors?.[0])
              }
              className="w-full min-h-11 flex items-center justify-center bg-lh-purple text-white rounded-sm text-[10px] sm:text-xs uppercase tracking-[0.12em] font-semibold hover:bg-lh-purpleDark transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta focus-visible:ring-offset-2"
            >
              {product.colors && product.colors.length > 1 ? "Choose Options" : "Add to Cart"}
            </button>
          ) : (
            <span className="min-h-11 flex items-center justify-center border border-lh-border text-[10px] uppercase text-lh-muted tracking-[0.12em]">
              Out of Stock
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

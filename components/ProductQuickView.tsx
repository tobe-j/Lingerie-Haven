"use client";

import { useState } from "react";
import { formatNaira } from "@/lib/format";
import type { Product } from "@/lib/types";
import { placeholderFor } from "@/lib/placeholders";
import { SafeImg } from "./SafeImg";
import { firstAvailableSize, firstAvailableVariant, stockFor } from "@/lib/stock";
import { useStore } from "./StoreProvider";

const SIZE_ACTIVE =
  "qv-size-btn min-h-11 min-w-11 px-3 py-1.5 border border-lh-magenta bg-lh-magenta text-white text-[10px] font-bold uppercase rounded-sm transition";
const SIZE_INACTIVE =
  "qv-size-btn min-h-11 min-w-11 px-3 py-1.5 border border-lh-border bg-lh-lavender text-[10px] font-bold text-lh-purple uppercase rounded-sm hover:border-lh-purple transition";

function QuickViewBody({ product }: { product: Product }) {
  const { addToBag, closeQuickView, cart } = useStore();
  const [initialVariant] = useState(() => firstAvailableVariant(product));
  const [size, setSize] = useState<string>(initialVariant.size || "M");
  const [color, setColor] = useState<string>(initialVariant.color);
  const [quantity, setQuantity] = useState(1);
  const quantityInCart =
    cart.find((item) => item.id === product.id && item.size === size && (item.color ?? "") === color)?.qty ?? 0;
  const quantityAvailable = Math.max(0, stockFor(product, size, color) - quantityInCart);
  const selectedQuantity = Math.min(quantity, quantityAvailable || 1);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-view-title"
      className="fixed inset-0 z-50 bg-lh-plum/70 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-white max-w-3xl w-full border border-lh-border grid grid-cols-1 md:grid-cols-2 relative max-h-[90vh] overflow-y-auto rounded-sm shadow-2xl">
        <button
          type="button"
          onClick={closeQuickView}
          aria-label="Close"
          className="absolute top-3 right-3 z-10 grid h-11 w-11 place-items-center rounded-full bg-white/95 text-lh-purple hover:bg-lh-purple hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta"
        >
          ✕
        </button>
        <div className="aspect-[3/4] bg-lh-lavender">
          <SafeImg
            src={product.image}
            fallback={placeholderFor(product.category, product.subcategory)}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="p-5 sm:p-8 flex flex-col justify-between">
          <div>
            <span className="text-[10px] tracking-[0.25em] text-lh-magenta uppercase font-bold">
              {product.subcategory ? `${product.category} • ${product.subcategory}` : product.category}
            </span>
            <h3 id="quick-view-title" className="serif-title text-2xl sm:text-3xl font-semibold text-lh-purple mt-1">
              {product.name}
            </h3>
            {product.brand && (
              <p className="text-[11px] uppercase tracking-widest text-lh-muted mt-1">{product.brand}</p>
            )}
            <p className="text-lg font-semibold tabular-nums text-lh-ink mt-2">{formatNaira(product.price)}</p>
            <p className="text-sm text-lh-muted leading-relaxed mt-4">
              Choose a size{product.colors?.length ? " and colour" : ""} and quantity, then add this piece to your bag.
            </p>

            {!!product.colors?.length && (
              <div className="mt-5">
                <span className="text-[10px] uppercase tracking-widest text-lh-purple font-bold block mb-2">
                  Select Colour
                </span>
                <div className="flex flex-wrap gap-2 text-xs">
                  {product.colors.map((option) => (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={option === color}
                      onClick={() => {
                        setColor(option);
                        if (stockFor(product, size, option) <= 0) setSize(firstAvailableSize(product, option));
                        setQuantity(1);
                      }}
                      className={`${option === color ? SIZE_ACTIVE : SIZE_INACTIVE} capitalize`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-6">
              <span className="text-[10px] uppercase tracking-widest text-lh-purple font-bold block mb-2">
                Select Size
              </span>
              <div className="flex flex-wrap gap-2 text-xs">
                {product.sizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => {
                      setSize(sz);
                      setQuantity(1);
                    }}
                    disabled={stockFor(product, sz, color) <= 0}
                    title={stockFor(product, sz, color) <= 0 ? "Sold out" : undefined}
                    className={`${sz === size ? SIZE_ACTIVE : SIZE_INACTIVE} ${
                      stockFor(product, sz, color) <= 0 ? "opacity-40 line-through cursor-not-allowed" : ""
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 flex items-center gap-3">
              <label htmlFor="product-quantity" className="text-[10px] uppercase tracking-widest text-lh-purple font-bold">
                Quantity
              </label>
              <select
                id="product-quantity"
                value={quantityAvailable > 0 ? selectedQuantity : 0}
                onChange={(e) => setQuantity(Number(e.target.value))}
                disabled={quantityAvailable === 0}
                className="min-h-11 bg-white border border-lh-border px-3 py-2 text-xs text-lh-purple font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta rounded-sm disabled:opacity-50"
              >
                {quantityAvailable > 0 ? (
                  Array.from({ length: quantityAvailable }, (_, i) => i + 1).map((qty) => (
                    <option key={qty} value={qty}>
                      {qty}
                    </option>
                  ))
                ) : (
                  <option value={0}>0</option>
                )}
              </select>
            </div>
          </div>

          <div className="mt-8 space-y-3">
            <button
              disabled={stockFor(product, size, color) <= 0 || quantityAvailable === 0}
              onClick={() => {
                addToBag(product.id, size, selectedQuantity, color);
                closeQuickView();
              }}
              className="w-full min-h-12 py-3.5 bg-lh-purple text-white text-xs uppercase tracking-widest font-bold hover:bg-lh-purpleDark transition-colors rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta focus-visible:ring-offset-2"
            >
              {stockFor(product, size, color) <= 0
                ? product.stock > 0
                  ? "Size Sold Out"
                  : "Sold Out"
                : quantityAvailable === 0
                  ? "Maximum in Cart"
                  : "Add to Cart"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProductQuickView() {
  const { quickViewId, products } = useStore();
  const product = quickViewId ? products.find((p) => p.id === quickViewId) : undefined;
  if (!product) return null;
  return <QuickViewBody key={product.id} product={product} />;
}

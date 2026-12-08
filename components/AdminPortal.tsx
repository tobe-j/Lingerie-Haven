"use client";

import { useState } from "react";
import { Upload } from "lucide-react";
import { formatNaira } from "@/lib/format";
import { AdminOrders } from "./AdminOrders";
import { BulkProductUploadModal } from "./BulkProductUploadModal";
import { Icon } from "./Icon";
import { WideLogo } from "./Logos";
import { placeholderFor } from "@/lib/placeholders";
import { SafeImg } from "./SafeImg";
import { useStore } from "./StoreProvider";
import type { Product } from "@/lib/types";

export function AdminPortal() {
  const {
    adminOpen,
    closeAdminPortal,
    openModal,
    products,
    adjustStock,
    deleteProduct,
    backend,
    adminSignOut,
  } = useStore();
  const [view, setView] = useState<"products" | "orders">("products");
  const [bulkUploadOpen, setBulkUploadOpen] = useState(false);
  if (!adminOpen) return null;
  const showTabs = backend === "supabase";

  let totalValuation = 0;
  let totalUnits = 0;
  let lowCount = 0;
  products.forEach((p) => {
    totalValuation += p.price * p.stock;
    totalUnits += p.stock;
    if (p.stock < 5) lowCount++;
  });

  return (
    <section className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-lh-lavender">
      <div className="mx-auto min-h-full max-w-7xl px-4 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-8 lg:px-8">
        <div className="flex flex-col gap-5 border-b border-lh-border pb-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:pb-6">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <div className="shrink-0 rounded-sm border border-lh-border bg-white px-2.5 py-1.5 shadow-sm">
              <WideLogo className="h-9 w-auto sm:h-11" />
            </div>
            <div className="min-w-0 border-l border-lh-border pl-3 sm:pl-4">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-lh-magenta">
                Merchant Portal
              </span>
              <h2 className="font-sans text-2xl font-semibold leading-tight tracking-tight text-lh-purple sm:text-3xl">
                Store Management
              </h2>
            </div>
          </div>
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center sm:gap-3">
            <button
              onClick={() => openModal("addProduct")}
              className="col-span-2 flex min-h-11 items-center justify-center gap-2 rounded-sm bg-lh-magenta px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition-colors hover:bg-lh-magentaHover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-purple focus-visible:ring-offset-2 sm:col-span-1 sm:px-5"
            >
              <Icon name="plus" className="w-4 h-4" /> Add New Product
            </button>
            {backend === "supabase" && (
              <button
                onClick={() => setBulkUploadOpen(true)}
                className="col-span-2 flex min-h-11 items-center justify-center gap-2 rounded-sm border border-lh-purple bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-lh-purple shadow-sm transition-colors hover:bg-lh-lavender focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta focus-visible:ring-offset-2 sm:col-span-1 sm:px-5"
              >
                <Upload className="h-4 w-4" aria-hidden="true" /> Bulk Upload Products
              </button>
            )}
            <button
              onClick={closeAdminPortal}
              className="min-h-11 rounded-sm border border-lh-purple px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-lh-purple transition-colors hover:bg-lh-purple hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta sm:px-4 sm:text-xs"
            >
              Return to Store
            </button>
            {backend === "supabase" && (
              <button
                onClick={adminSignOut}
                className="min-h-11 rounded-sm border border-lh-border bg-white px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-lh-muted transition-colors hover:border-lh-magenta hover:text-lh-magenta focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta sm:border-transparent sm:bg-transparent sm:px-4 sm:text-xs"
              >
                Sign Out
              </button>
            )}
          </div>
        </div>

        {showTabs && (
          <div
            className="mt-5 flex gap-2"
            role="tablist"
            aria-label="Store management sections"
          >
            {(["products", "orders"] as const).map((tab) => (
              <button
                key={tab}
                role="tab"
                aria-selected={view === tab}
                onClick={() => setView(tab)}
                className={`min-h-11 flex-1 rounded-sm border px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider transition sm:flex-none sm:px-5 sm:text-xs ${
                  view === tab
                    ? "bg-lh-purple text-white border-lh-purple"
                    : "bg-white text-lh-purple border-lh-border hover:border-lh-purple"
                }`}
              >
                {tab === "products" ? "Products & Stock" : "Orders"}
              </button>
            ))}
          </div>
        )}

        {showTabs && view === "orders" ? (
          <AdminOrders />
        ) : (
          <>
            <div className="my-6 grid grid-cols-2 gap-3 sm:my-8 sm:gap-4 md:grid-cols-4">
              <Metric label="Total SKUs" value={String(products.length)} />
              <Metric label="Total Units" value={String(totalUnits)} />
              <Metric
                label="Inventory Valuation"
                value={formatNaira(totalValuation)}
              />
              <Metric
                label="Low Stock Alerts"
                value={String(lowCount)}
                accent
              />
            </div>

            <div className="hidden overflow-x-auto rounded-sm border border-lh-border bg-white shadow-sm md:block">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead className="bg-lh-lavender uppercase tracking-wider text-lh-purple font-bold border-b border-lh-border">
                  <tr>
                    <th className="py-3.5 px-4">Item</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Price (NGN)</th>
                    <th className="py-3.5 px-4">Stock</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-lh-border">
                  {products.map((p) => (
                    <tr key={p.id} className="hover:bg-lh-lavender/40">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <SafeImg
                            src={p.image}
                            fallback={placeholderFor(p.category, p.subcategory)}
                            alt=""
                            className="w-9 h-11 object-cover rounded-sm border border-lh-border"
                          />
                          <div>
                            <p className="font-bold text-lh-purple">{p.name}</p>
                            <p className="text-[10px] text-lh-muted">
                              {p.brand ? `${p.brand} · ` : ""}
                              {p.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-semibold">
                        {p.subcategory
                          ? `${p.category} (${p.subcategory})`
                          : p.category}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold">
                        {formatNaira(p.price)}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-lh-purple">
                        {p.stock}
                      </td>
                      <td className="py-3 px-4">
                        <StockStatus stock={p.stock} />
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-col items-end gap-2">
                          <StockActions product={p} adjustStock={adjustStock} />
                          <DeleteProductButton
                            product={p}
                            deleteProduct={deleteProduct}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 md:hidden">
              {products.map((p) => (
                <article
                  key={p.id}
                  className="rounded-sm border border-lh-border bg-white p-3.5 shadow-sm sm:p-4"
                >
                  <div className="flex items-start gap-3">
                    <SafeImg
                      src={p.image}
                      fallback={placeholderFor(p.category, p.subcategory)}
                      alt=""
                      className="h-20 w-16 shrink-0 rounded-sm border border-lh-border object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-bold leading-snug text-lh-purple">
                            {p.name}
                          </h3>
                          <p className="mt-1 break-all text-[10px] text-lh-muted">
                            {p.brand ? `${p.brand} · ` : ""}
                            {p.slug}
                          </p>
                        </div>
                        <StockStatus stock={p.stock} />
                      </div>
                      <p className="mt-2 text-[11px] font-semibold text-lh-muted">
                        {p.subcategory
                          ? `${p.category} · ${p.subcategory}`
                          : p.category}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-3 border-t border-lh-border pt-2">
                        <span className="font-mono text-sm font-bold text-lh-purple">
                          {formatNaira(p.price)}
                        </span>
                        <span className="text-[11px] text-lh-muted">
                          Stock{" "}
                          <strong className="font-mono text-lh-ink">
                            {p.stock}
                          </strong>
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 border-t border-lh-border pt-3">
                    <p className="mb-2 text-[9px] font-bold uppercase tracking-[0.14em] text-lh-muted">
                      {p.variants ? "Add 5 units by size and colour" : "Manage stock"}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StockActions product={p} adjustStock={adjustStock} />
                      <DeleteProductButton
                        product={p}
                        deleteProduct={deleteProduct}
                      />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
      {bulkUploadOpen && (
        <BulkProductUploadModal onClose={() => setBulkUploadOpen(false)} />
      )}
    </section>
  );
}

function Metric({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div
      className={`min-w-0 rounded-sm border border-lh-border bg-white p-3.5 shadow-sm sm:p-5 ${accent ? "border-l-lh-magenta sm:border-l-4" : ""}`}
    >
      <span className="block text-[9px] font-bold uppercase tracking-[0.13em] text-lh-muted sm:text-[10px] sm:tracking-widest">
        {label}
      </span>
      <p
        className={`mt-1 break-words font-serif text-xl font-bold sm:text-3xl ${accent ? "text-lh-magenta" : "text-lh-purple"}`}
      >
        {value}
      </p>
    </div>
  );
}

function StockStatus({ stock }: { stock: number }) {
  const status = stock <= 0 ? "Sold Out" : stock < 5 ? "Low Stock" : "In Stock";
  return (
    <span
      className={`inline-flex shrink-0 rounded-sm px-2 py-1 text-[9px] font-bold uppercase tracking-wider ${
        stock < 5
          ? "bg-lh-roseLight text-lh-magenta"
          : "bg-lh-lavenderMid text-lh-purple"
      }`}
    >
      {status}
    </span>
  );
}

function StockActions({
  product,
  adjustStock,
}: {
  product: Product;
  adjustStock: (id: string, amount: number, size?: string, color?: string) => Promise<void>;
}) {
  if (!product.variants) {
    return (
      <button
        onClick={() => adjustStock(product.id, 5)}
        aria-label={`Add 5 units to ${product.name}`}
        className="min-h-10 rounded-sm border border-lh-border px-3 text-xs font-bold text-lh-purple transition-colors hover:border-lh-purple hover:bg-lh-lavender focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta"
      >
        +5 units
      </button>
    );
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      {product.variants.map((variant) => {
        return (
          <button
            key={`${variant.size}-${variant.color}`}
            onClick={() => adjustStock(product.id, 5, variant.size, variant.color)}
            title={`Add 5 to size ${variant.size}${variant.color ? `, colour ${variant.color}` : ""}`}
            aria-label={`Add 5 units to ${product.name}, size ${variant.size}${variant.color ? `, colour ${variant.color}` : ""}. Current stock: ${variant.stock}`}
            className={`min-h-10 rounded-sm border px-2 text-[10px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta ${
              variant.stock === 0
                ? "border-lh-roseBorder bg-lh-roseLight text-lh-magenta hover:border-lh-magenta"
                : "border-lh-border text-lh-purple hover:border-lh-purple hover:bg-lh-lavender"
            }`}
          >
            {variant.size}{variant.color ? ` · ${variant.color}` : ""}{" "}
            <span className="font-mono">{variant.stock}</span>{" "}
            <span aria-hidden="true">+5</span>
          </button>
        );
      })}
    </div>
  );
}

function DeleteProductButton({
  product,
  deleteProduct,
}: {
  product: Product;
  deleteProduct: (id: string) => Promise<void>;
}) {
  return (
    <button
      onClick={() => deleteProduct(product.id)}
      aria-label={`Delete ${product.name}`}
      className="min-h-10 rounded-sm px-3 text-[10px] font-bold uppercase tracking-wider text-lh-magenta transition-colors hover:bg-lh-roseLight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta"
    >
      Delete
    </button>
  );
}

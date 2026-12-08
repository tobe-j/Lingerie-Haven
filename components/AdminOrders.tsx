"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { formatNaira } from "@/lib/format";
import { shortRef } from "@/lib/orderRef";
import { toWhatsAppNumber } from "@/lib/phone";
import { getBrowserClient } from "@/lib/supabase/browser";
import { useStore } from "./StoreProvider";

interface OrderRow {
  id: string;
  reference: string;
  status: string;
  fulfilment: string;
  customer_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  total_ngn: number;
  created_at: string;
  paid_at: string | null;
  order_items: {
    product_name: string;
    brand: string | null;
    size: string;
    color: string;
    qty: number;
    unit_price_ngn: number;
  }[];
}

const PAGE_SIZE = 50;
const SELECT =
  "id, reference, status, fulfilment, customer_name, email, phone, address, city, total_ngn, created_at, paid_at, order_items(product_name, brand, size, color, qty, unit_price_ngn)";

const PAYMENT_LABEL: Record<string, string> = {
  pending: "Awaiting payment",
  paid: "Paid",
  paid_needs_review: "Paid — needs action",
  payment_mismatch: "Payment mismatch",
  failed: "Payment failed",
};
const FULFILMENT_OPTIONS = [
  ["new", "New"],
  ["processing", "Processing"],
  ["dispatched", "Dispatched"],
  ["delivered", "Delivered"],
  ["cancelled", "Cancelled"],
] as const;

const isOpenOrder = (o: OrderRow) => o.fulfilment === "new" || o.fulfilment === "processing";
/** Money was received, so the merchant can manage delivery. Unpaid / failed orders cannot be moved along. */
const hasPayment = (o: OrderRow) => !["pending", "failed"].includes(o.status);
/** Flagged payments stay here until the merchant resolves them (marks them delivered, cancelled, etc.). */
const needsAttention = (o: OrderRow) =>
  (o.status === "paid_needs_review" || o.status === "payment_mismatch") && isOpenOrder(o);

type FilterKey = "process" | "attention" | "sent" | "unpaid" | "all";
const FILTERS: { key: FilterKey; label: string; test: (o: OrderRow) => boolean }[] = [
  { key: "process", label: "To process", test: (o) => o.status === "paid" && isOpenOrder(o) },
  { key: "attention", label: "Needs attention", test: needsAttention },
  { key: "sent", label: "Sent out", test: (o) => o.fulfilment === "dispatched" || o.fulfilment === "delivered" },
  { key: "unpaid", label: "Unpaid", test: (o) => o.status === "pending" || o.status === "failed" },
  { key: "all", label: "All", test: () => true },
];

const badgeClass = (status: string) =>
  status === "paid"
    ? "bg-lh-lavenderMid text-lh-purple"
    : status === "paid_needs_review" || status === "payment_mismatch"
      ? "bg-lh-roseLight text-lh-magenta"
      : "bg-lh-lavender text-lh-muted";

export function AdminOrders() {
  const { showToast } = useStore();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [filter, setFilter] = useState<FilterKey>("process");
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async (from: number) => {
    setLoading(true);
    const { data, error: err } = await getBrowserClient()
      .from("orders")
      .select(SELECT)
      .order("created_at", { ascending: false })
      .range(from, from + PAGE_SIZE - 1);
    setLoading(false);
    if (err) {
      setError(
        /permission denied/i.test(err.message)
          ? "Orders can't be read yet because the database is missing table permissions. Run supabase/migrations/0003_table_permissions.sql once in the Supabase SQL Editor, then press Refresh."
          : /fulfilment|column|schema/i.test(err.message)
            ? "The orders screen needs the 0002 database update. Run supabase/migrations/0002_orders_emails_ratelimit.sql in the Supabase SQL Editor."
            : `Could not load orders: ${err.message}`,
      );
      return;
    }
    setError(null);
    const rows = (data ?? []) as unknown as OrderRow[];
    setOrders((current) => (from === 0 ? rows : [...current, ...rows]));
    setHasMore(rows.length === PAGE_SIZE);
  }, []);

  useEffect(() => {
    void load(0);
  }, [load]);

  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map((f) => [f.key, orders.filter(f.test).length])) as Record<FilterKey, number>,
    [orders],
  );
  const visible = useMemo(() => orders.filter(FILTERS.find((f) => f.key === filter)!.test), [orders, filter]);

  const setFulfilment = async (id: string, status: string) => {
    const { error: err } = await getBrowserClient().rpc("admin_set_fulfilment", { p_order: id, p_status: status });
    if (err) {
      showToast("Could not update the order");
      return;
    }
    setOrders((current) => current.map((o) => (o.id === id ? { ...o, fulfilment: status } : o)));
  };

  return (
    <div className="my-8">
      <div className="flex flex-wrap items-center gap-2 mb-4">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-3.5 py-2 text-[11px] uppercase tracking-wider font-bold rounded-sm border transition ${
              filter === f.key
                ? "bg-lh-purple text-white border-lh-purple"
                : "bg-white text-lh-purple border-lh-border hover:border-lh-purple"
            }`}
          >
            {f.label}
            <span
              className={`ml-2 font-mono ${
                f.key === "attention" && counts.attention > 0 && filter !== f.key ? "text-lh-magenta" : "opacity-70"
              }`}
            >
              {counts[f.key]}
            </span>
          </button>
        ))}
        <button
          onClick={() => load(0)}
          className="ml-auto px-3.5 py-2 text-[11px] uppercase tracking-wider font-bold text-lh-muted hover:text-lh-purple"
        >
          {loading ? "Loading…" : "↻ Refresh"}
        </button>
      </div>

      {error && (
        <p
          role="alert"
          className="bg-lh-roseLight border border-lh-roseBorder text-lh-magentaHover text-xs font-semibold rounded-sm p-3 mb-4"
        >
          {error}
        </p>
      )}

      <div className="bg-white border border-lh-border rounded-sm shadow-2xs divide-y divide-lh-border">
        {!error && visible.length === 0 && !loading && (
          <p className="p-8 text-center text-xs uppercase tracking-widest text-lh-muted">No orders in this view.</p>
        )}

        {visible.map((o) => {
          const expanded = openId === o.id;
          const ref = shortRef(o.reference);
          const wa = `https://wa.me/${toWhatsAppNumber(o.phone)}?text=${encodeURIComponent(
            `Hello ${o.customer_name}, this is Lingerie Haven Intimates about your order ${ref}.`,
          )}`;
          return (
            <div key={o.id} className={needsAttention(o) ? "bg-lh-roseLight/60" : ""}>
              <div className="p-4 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs">
                <button
                  onClick={() => setOpenId(expanded ? null : o.id)}
                  className="text-left min-w-[10rem]"
                  aria-expanded={expanded}
                >
                  <span className="font-mono font-bold text-lh-purple">{ref}</span>
                  <span className="block text-[10px] text-lh-muted">
                    {new Date(o.created_at).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}
                  </span>
                </button>
                <div className="min-w-[9rem]">
                  <p className="font-bold text-lh-ink">{o.customer_name}</p>
                  <p className="text-lh-muted">{o.city}</p>
                </div>
                <span className="font-mono font-bold">{formatNaira(o.total_ngn)}</span>
                <span
                  className={`px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider rounded-sm ${badgeClass(o.status)}`}
                >
                  {PAYMENT_LABEL[o.status] ?? o.status}
                </span>
                <label className="ml-auto flex items-center gap-2 text-lh-muted">
                  <span className="uppercase tracking-wider text-[10px] font-bold">Delivery</span>
                  <select
                    value={o.fulfilment}
                    onChange={(e) => setFulfilment(o.id, e.target.value)}
                    disabled={!hasPayment(o)}
                    className="border border-lh-border rounded-sm px-2 py-1.5 text-lh-purple font-semibold disabled:opacity-40"
                  >
                    {FULFILMENT_OPTIONS.map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {needsAttention(o) && (
                <p className="px-4 pb-3 text-[11px] font-semibold text-lh-magentaHover">
                  {o.status === "paid_needs_review"
                    ? "The customer paid, but an item sold out at the same moment. Contact them to offer a replacement, or refund them from your Paystack dashboard."
                    : "The amount or currency received did not match this order. Check the payment in your Paystack dashboard before sending anything."}
                </p>
              )}

              {expanded && (
                <div className="px-4 pb-4 text-xs grid gap-4 md:grid-cols-2">
                  <div>
                    <p className="uppercase tracking-widest text-[10px] font-bold text-lh-muted mb-1">Items</p>
                    {o.order_items.map((i, idx) => (
                      <div key={idx} className="flex justify-between gap-4 py-1 border-b border-lh-border/60">
                        <span>
                          {i.product_name}
                          {i.brand ? <span className="text-lh-muted"> · {i.brand}</span> : null}{" "}
                          <span className="text-lh-muted">
                            ({i.size}{i.color ? `, ${i.color}` : ""}) × {i.qty}
                          </span>
                        </span>
                        <span className="font-mono">{formatNaira(i.unit_price_ngn * i.qty)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-1">
                    <p className="uppercase tracking-widest text-[10px] font-bold text-lh-muted mb-1">Customer</p>
                    <p>
                      {o.address}, {o.city}
                    </p>
                    <p>
                      <a className="text-lh-purple underline" href={`tel:${o.phone}`}>
                        {o.phone}
                      </a>{" "}
                      ·{" "}
                      <a className="text-lh-purple underline" href={`mailto:${o.email}`}>
                        {o.email}
                      </a>
                    </p>
                    <p>
                      <a
                        className="text-[#1EBE5D] font-bold underline"
                        href={wa}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Message on WhatsApp
                      </a>
                    </p>
                    {o.paid_at && (
                      <p className="text-lh-muted">
                        Paid {new Date(o.paid_at).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {hasMore && !error && (
        <div className="text-center mt-4">
          <button
            onClick={() => load(orders.length)}
            className="px-5 py-2.5 border border-lh-purple text-lh-purple text-[11px] uppercase tracking-wider font-bold hover:bg-lh-purple hover:text-white transition-colors rounded-sm"
          >
            Load older orders
          </button>
        </div>
      )}
    </div>
  );
}

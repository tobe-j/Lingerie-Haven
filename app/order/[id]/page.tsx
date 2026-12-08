import Link from "next/link";
import { headers } from "next/headers";
import { after } from "next/server";
import { notFound } from "next/navigation";
import { SilkCorner } from "@/components/SilkCorner";
import { ClearBagWhenPaid, RefreshWhilePending } from "@/components/OrderStatusClient";
import { formatNaira } from "@/lib/format";
import { whatsappUrl } from "@/lib/config";
import { sendOrderEmails } from "@/lib/email";
import { confirmPayment } from "@/lib/paystack";
import { createAdminClient } from "@/lib/supabase/admin";
import { paymentsConfigured } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Your Order | LINGERIE HAVEN INTIMATES",
  robots: { index: false },
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface OrderRow {
  id: string;
  reference: string;
  status: string;
  customer_name: string;
  email: string;
  total_ngn: number;
  order_items: {
    product_name: string;
    brand: string | null;
    size: string;
    color: string;
    qty: number;
    unit_price_ngn: number;
    product_variants: { product_id: string } | null;
  }[];
}

async function loadOrder(id: string, token: string): Promise<OrderRow | null> {
  const db = createAdminClient();
  const { data, error } = await db
    .from("orders")
    .select(
      "id, reference, status, customer_name, email, total_ngn, order_items(product_name, brand, size, color, qty, unit_price_ngn, product_variants(product_id))",
    )
    .eq("id", id)
    .eq("access_token", token) // the secret link token: knowing the order id alone is not enough
    .maybeSingle();
  if (error) {
    console.error("Order lookup failed:", { orderId: id, error });
    return null;
  }
  return (data as unknown as OrderRow) ?? null;
}

const COPY: Record<string, { label: string; title: string; body: string }> = {
  pending: {
    label: "Confirming payment",
    title: "We’re confirming your payment",
    body: "This usually takes a few seconds. This page updates by itself. If you have not paid yet, you can go back to your bag and try again.",
  },
  paid: {
    label: "Order confirmed",
    title: "Thank you — your order is confirmed",
    body: "Your payment was received. We will contact you to arrange discreet delivery.",
  },
  paid_needs_review: {
    label: "Payment received",
    title: "Payment received — we’ll be in touch",
    body: "We received your payment, but one of the items sold out at the same moment. We will contact you shortly to offer a replacement or a full refund.",
  },
  payment_mismatch: {
    label: "Needs attention",
    title: "There was a problem with this payment",
    body: "The amount we received did not match your order total. Please contact the store and quote your order reference.",
  },
  failed: {
    label: "Payment not started",
    title: "This payment did not go through",
    body: "No money was taken. Please return to the store and try again.",
  },
};

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ t?: string | string[] }>;
}) {
  const { id } = await params;
  const { t } = await searchParams;
  const token = typeof t === "string" ? t : "";
  if (!paymentsConfigured() || !UUID.test(id) || !token) notFound();

  let order = await loadOrder(id, token);
  if (!order) notFound();

  // Customer is back from Paystack: ask Paystack directly (safe — never trusts the browser), so this works even
  // before the webhook arrives. The database function is idempotent, so webhook + this can never double-count.
  if (order.status === "pending") {
    try {
      const status = await confirmPayment(order.reference, createAdminClient());
      // Use the status the confirmation returned: re-reading the order in the same render can return a cached copy.
      if (status !== "pending" && status !== "not_found") order = { ...order, status };
    } catch (e) {
      console.error("Order confirmation check failed:", { orderId: order.id, reference: order.reference, error: e });
    }
  }

  const copy = COPY[order.status] ?? COPY.pending;
  const paid = order.status === "paid" || order.status === "paid_needs_review";

  if (paid) {
    // Confirmation emails (customer + merchant). Safe on every visit: the database hands each email out only once,
    // and a failed send is retried on the next visit.
    const h = await headers();
    const host = h.get("x-forwarded-host") ?? h.get("host");
    const siteUrl = host ? `${h.get("x-forwarded-proto") ?? "http"}://${host}` : "";
    const reference = order.reference;
    after(() => sendOrderEmails(reference, createAdminClient(), { siteUrl }));
  }
  const purchasedItems = order.order_items.flatMap((item) =>
    item.product_variants
      ? [{ productId: item.product_variants.product_id, size: item.size, color: item.color, qty: item.qty }]
      : [],
  );
  const whatsappHref = whatsappUrl(
    encodeURIComponent(`Hello Lingerie Haven Intimates, about my order ${order.reference}.`),
  );

  return (
    <div className="relative isolate overflow-hidden">
      <SilkCorner />
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-14">
        <ClearBagWhenPaid paid={paid} orderReference={order.reference} items={purchasedItems} />
        <RefreshWhilePending pending={order.status === "pending"} />
        <div className="bg-white border border-lh-border rounded-sm shadow-2xs p-6 sm:p-8">
          <span className="text-[10px] uppercase tracking-[0.25em] text-lh-magenta font-bold">{copy.label}</span>
          <h1 className="serif-title text-3xl font-bold text-lh-purple mt-1">{copy.title}</h1>
          <p className="text-sm text-lh-muted leading-relaxed mt-3">{copy.body}</p>

          <div className="mt-6 border-t border-lh-border pt-4 text-xs">
            <p className="text-lh-muted uppercase tracking-widest font-bold mb-2">Order {order.reference}</p>
            {order.order_items.map((item, i) => (
              <div key={i} className="flex justify-between gap-4 py-1.5 border-b border-lh-border/60">
                <span className="text-lh-ink">
                  {item.product_name}
                  {item.brand ? <span className="text-lh-muted"> · {item.brand}</span> : null}{" "}
                  <span className="text-lh-muted">
                    ({item.size}{item.color ? `, ${item.color}` : ""}) × {item.qty}
                  </span>
                </span>
                <span className="tabular-nums">{formatNaira(item.unit_price_ngn * item.qty)}</span>
              </div>
            ))}
            <div className="flex justify-between pt-3 font-bold text-lh-purple uppercase tracking-wider">
              <span>Total</span>
              <span className="text-sm tabular-nums">{formatNaira(order.total_ngn)}</span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/"
              className="px-5 py-2.5 bg-lh-purple text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-lh-magenta transition"
            >
              Continue Shopping
            </Link>
            {whatsappHref && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 border border-lh-purple/30 text-lh-purple text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-lh-lavender transition"
              >
                Message Us on WhatsApp
              </a>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

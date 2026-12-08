"use client";

import { useState, type FormEvent } from "react";
import { formatNaira } from "@/lib/format";
import type { CartItem } from "@/lib/types";
import { Icon } from "./Icon";
import { useStore } from "./StoreProvider";

const FIELD =
  "w-full min-h-11 border border-lh-border bg-white px-3 py-2.5 text-sm text-lh-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta rounded-sm";
const LABEL = "block text-[10px] uppercase tracking-[0.14em] text-lh-muted font-bold mb-1.5";

/** Delivery details step shown inside the cart drawer before redirecting to Paystack. */
export function CheckoutForm({ cart, total, onBack }: { cart: CartItem[]; total: number; onBack: () => void }) {
  const { submitCheckout } = useStore();
  const [form, setForm] = useState({ name: "", email: "", phone: "", address: "", city: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const result = await submitCheckout(form); // redirects to Paystack on success, so only failures return
    setError(result.message);
    setBusy(false);
  };

  return (
    <div className="absolute inset-0 z-10 bg-white p-6 sm:p-8 overflow-y-auto">
      <div className="flex justify-between items-center pb-4 border-b border-lh-border">
        <div>
          <span className="text-[10px] uppercase tracking-widest text-lh-magenta font-bold">Secure Checkout</span>
          <h3 id="checkout-title" className="serif-title text-2xl font-semibold text-lh-purple">Delivery Details</h3>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="min-h-11 px-2 text-[10px] uppercase tracking-widest text-lh-muted hover:text-lh-purple font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta"
        >
          ← Back to Bag
        </button>
      </div>

      <form onSubmit={onSubmit} className="space-y-4 mt-5 text-xs">
        <div>
          <label className={LABEL} htmlFor="checkout-name">Full Name</label>
          <input id="checkout-name" required autoComplete="name" value={form.name} onChange={set("name")} className={FIELD} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={LABEL} htmlFor="checkout-email">Email</label>
            <input
              id="checkout-email"
              type="email"
              required
              autoComplete="email"
              value={form.email}
              onChange={set("email")}
              className={FIELD}
            />
          </div>
          <div>
            <label className={LABEL} htmlFor="checkout-phone">Phone</label>
            <input
              id="checkout-phone"
              type="tel"
              required
              autoComplete="tel"
              value={form.phone}
              onChange={set("phone")}
              className={FIELD}
              placeholder="0801 234 5678"
            />
          </div>
        </div>
        <div>
          <label className={LABEL} htmlFor="checkout-address">Delivery Address</label>
          <textarea
            id="checkout-address"
            required
            rows={2}
            autoComplete="street-address"
            value={form.address}
            onChange={set("address")}
            className={FIELD}
          />
        </div>
        <div>
          <label className={LABEL} htmlFor="checkout-city">City / State</label>
          <input
            id="checkout-city"
            required
            autoComplete="address-level2"
            value={form.city}
            onChange={set("city")}
            className={FIELD}
            placeholder="e.g. Port Harcourt, Rivers"
          />
        </div>

        <div className="bg-lh-lavender/60 border border-lh-border rounded-sm p-3 space-y-1">
          {cart.map((item) => (
            <div key={`${item.id}-${item.size}-${item.color ?? ""}`} className="flex justify-between gap-3 text-lh-ink">
              <span>
                {item.name}{" "}
                <span className="text-lh-muted">
                  ({item.size}{item.color ? `, ${item.color}` : ""}) × {item.qty}
                </span>
              </span>
              <span className="tabular-nums">{formatNaira(item.price * item.qty)}</span>
            </div>
          ))}
          <div className="flex justify-between pt-2 mt-1 border-t border-lh-border font-bold text-lh-purple uppercase tracking-wider">
            <span>Total</span>
            <span className="text-sm tabular-nums">{formatNaira(total)}</span>
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="text-lh-magentaHover font-semibold bg-lh-roseLight border border-lh-roseBorder rounded-sm p-2.5"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full min-h-12 py-3.5 bg-lh-purple hover:bg-lh-purpleDark disabled:opacity-60 text-white text-xs uppercase tracking-widest font-bold transition-colors flex items-center justify-center gap-2 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta focus-visible:ring-offset-2"
        >
          <Icon name="credit-card" className="w-4 h-4 text-lh-magenta" />
          {busy ? "Preparing secure payment…" : `Pay ${formatNaira(total)} with Paystack`}
        </button>
        <p className="text-[10px] text-lh-muted text-center">
          You will be taken to Paystack&apos;s secure page. The final amount is confirmed by our server.
        </p>
        <p className="text-[10px] text-lh-muted text-center">
          By paying you agree to our{" "}
          <a
            href="/policies/delivery"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-lh-purple"
          >
            Delivery
          </a>
          ,{" "}
          <a
            href="/policies/returns"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-lh-purple"
          >
            Return
          </a>{" "}
          and{" "}
          <a
            href="/policies/privacy"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-lh-purple"
          >
            Privacy
          </a>{" "}
          policies.
        </p>
      </form>
    </div>
  );
}

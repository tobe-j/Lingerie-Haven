"use client";

import { useEffect, useState } from "react";
import { formatNaira } from "@/lib/format";
import { CheckoutForm } from "./CheckoutForm";
import { Icon } from "./Icon";
import { placeholderFor } from "@/lib/placeholders";
import { SafeImg } from "./SafeImg";
import { useStore } from "./StoreProvider";

export function CartDrawer() {
  const {
    cartOpen,
    closeCart,
    cart,
    products,
    cartSubtotal,
    updateCartQty,
    removeFromCart,
    checkoutViaPaystack,
    backend,
    paymentsEnabled,
    showToast,
  } = useStore();
  const [step, setStep] = useState<"bag" | "details">("bag");
  useEffect(() => {
    if (!cartOpen) setStep("bag");
  }, [cartOpen]);
  if (!cartOpen) return null;

  const onPay = () => {
    if (backend === "local") return checkoutViaPaystack(); // original simulated flow (demo mode)
    if (cart.length === 0) return showToast("Your bag is currently empty");
    if (!paymentsEnabled) return showToast("Online payment isn't available yet. Please try again later.");
    setStep("details");
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={step === "details" ? "checkout-title" : "cart-title"}
      className="fixed inset-0 z-50 bg-lh-plum/60 backdrop-blur-sm"
    >
      <div className="absolute right-0 top-0 bottom-0 max-w-lg w-full bg-white p-5 sm:p-7 flex flex-col justify-between shadow-2xl">
        {step === "details" && <CheckoutForm cart={cart} total={cartSubtotal} onBack={() => setStep("bag")} />}
        <div>
          <div className="flex justify-between items-center pb-4 border-b border-lh-border">
            <div>
              <span className="text-[10px] uppercase tracking-widest text-lh-magenta font-bold">
                Lingerie Haven Intimates
              </span>
              <h3 id="cart-title" className="serif-title text-2xl font-semibold text-lh-purple">Shopping Cart</h3>
            </div>
            <button
              onClick={closeCart}
              aria-label="Close cart"
              className="grid h-11 w-11 place-items-center text-lh-muted hover:text-lh-purple focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta"
            >
              ✕
            </button>
          </div>
          <div className="mt-6 space-y-4 max-h-[55vh] overflow-y-auto pr-1">
            {cart.length === 0 ? (
              <div className="text-center py-12 text-lh-muted text-xs uppercase tracking-wider">
                Your Shopping Cart is Empty
              </div>
            ) : (
              cart.map((item, idx) => (
                <div
                  key={`${item.id}-${item.size}-${item.color ?? ""}`}
                  className="flex items-center gap-4 py-3 border-b border-lh-border text-xs"
                >
                  <SafeImg
                    src={item.image}
                    fallback={placeholderFor(
                      products.find((p) => p.id === item.id)?.category,
                      products.find((p) => p.id === item.id)?.subcategory,
                    )}
                    alt={item.name}
                    className="w-14 h-16 object-cover rounded-sm border border-lh-border"
                  />
                  <div className="flex-grow">
                    <h4 className="font-serif font-bold text-sm text-lh-purple">{item.name}</h4>
                    <span className="text-[10px] uppercase tracking-wider text-lh-magenta font-bold block">
                      Size: {item.size}{item.color ? ` · Colour: ${item.color}` : ""}
                    </span>
                    <div className="flex items-center gap-2 mt-1.5">
                      <button
                        onClick={() => updateCartQty(idx, -1)}
                        aria-label={`Decrease quantity of ${item.name}`}
                        className="grid h-11 w-11 place-items-center border border-lh-border rounded-sm text-lh-purple font-semibold hover:bg-lh-lavender focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta"
                      >
                        -
                      </button>
                      <span className="font-mono text-xs font-bold text-lh-ink px-1">{item.qty}</span>
                      <button
                        onClick={() => updateCartQty(idx, 1)}
                        aria-label={`Increase quantity of ${item.name}`}
                        className="grid h-11 w-11 place-items-center border border-lh-border rounded-sm text-lh-purple font-semibold hover:bg-lh-lavender focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta"
                      >
                        +
                      </button>
                      <span className="text-lh-muted text-[11px] tabular-nums ml-1">
                        {formatNaira(item.price * item.qty)}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => removeFromCart(idx)}
                    className="grid h-11 w-11 shrink-0 place-items-center text-lh-muted hover:text-lh-magenta focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta rounded-sm"
                    title="Remove item"
                    aria-label={`Remove ${item.name}`}
                  >
                    ✕
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="border-t border-lh-border pt-4 bg-lh-lavender -mx-5 -mb-5 sm:-mx-7 sm:-mb-7 p-5 sm:p-7">
          <div className="flex justify-between text-xs tracking-wider uppercase mb-2">
            <span className="font-bold text-lh-purple">Subtotal</span>
            <span className="text-base font-bold tabular-nums text-lh-purple">{formatNaira(cartSubtotal)}</span>
          </div>
          <p className="text-[10px] text-lh-muted mb-4">
            Secure online checkout for nationwide dispatch.
          </p>
          <button
            onClick={onPay}
            className="w-full min-h-12 py-3.5 bg-lh-purple hover:bg-lh-purpleDark text-white text-xs uppercase tracking-widest font-bold transition-colors flex items-center justify-center gap-2 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta focus-visible:ring-offset-2"
          >
            <Icon name="credit-card" className="w-4 h-4 text-lh-magenta" /> Pay Online (Card / Transfer)
          </button>
        </div>
      </div>
    </div>
  );
}

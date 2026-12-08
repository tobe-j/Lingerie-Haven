"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import type { PurchasedCartLine } from "@/lib/cart";
import { useStore } from "./StoreProvider";

/** Removes only purchased quantities once the order is confirmed, and only once per order. */
export function ClearBagWhenPaid({
  paid,
  orderReference,
  items,
}: {
  paid: boolean;
  orderReference: string;
  items: PurchasedCartLine[];
}) {
  const { cartReady, removePurchasedItems } = useStore();
  useEffect(() => {
    if (paid && cartReady) removePurchasedItems(orderReference, items);
  }, [paid, cartReady, orderReference, items, removePurchasedItems]);
  return null;
}

/** While payment is still being confirmed, re-check the order every few seconds. */
export function RefreshWhilePending({ pending }: { pending: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!pending) return;
    let runs = 0;
    const id = setInterval(() => {
      runs += 1;
      if (runs > 20) return clearInterval(id);
      router.refresh();
    }, 4000);
    return () => clearInterval(id);
  }, [pending, router]);
  return null;
}

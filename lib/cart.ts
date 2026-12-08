import type { CartItem } from "./types";

export interface PurchasedCartLine {
  productId: string;
  size: string;
  color?: string;
  qty: number;
}

export function removePurchasedCartItems(cart: CartItem[], purchased: PurchasedCartLine[]): CartItem[] {
  const remainingToRemove = new Map<string, number>();
  for (const line of purchased) {
    const key = JSON.stringify([line.productId, line.size, line.color ?? ""]);
    remainingToRemove.set(key, (remainingToRemove.get(key) ?? 0) + line.qty);
  }

  return cart.flatMap((item) => {
    const key = JSON.stringify([item.id, item.size, item.color ?? ""]);
    const requested = remainingToRemove.get(key) ?? 0;
    if (requested <= 0) return [item];

    const removed = Math.min(item.qty, requested);
    remainingToRemove.set(key, requested - removed);
    const qty = item.qty - removed;
    return qty > 0 ? [{ ...item, qty }] : [];
  });
}

import { describe, expect, it } from "vitest";
import { removePurchasedCartItems } from "@/lib/cart";
import type { CartItem } from "@/lib/types";

const item = (id: string, size: string, qty: number): CartItem => ({
  id,
  name: id,
  size,
  price: 100,
  image: "",
  qty,
});

describe("removePurchasedCartItems", () => {
  it("removes purchased quantities while retaining later additions and unrelated cart lines", () => {
    const cart = [item("product-1", "M", 5), item("product-1", "L", 1), item("product-2", "S", 2)];
    const remaining = removePurchasedCartItems(cart, [{ productId: "product-1", size: "M", qty: 2 }]);

    expect(remaining).toEqual([item("product-1", "M", 3), item("product-1", "L", 1), item("product-2", "S", 2)]);
  });

  it("sums duplicate order lines and removes only what is in the cart", () => {
    const remaining = removePurchasedCartItems(
      [item("product-1", "M", 2)],
      [
        { productId: "product-1", size: "M", qty: 1 },
        { productId: "product-1", size: "M", qty: 2 },
      ],
    );

    expect(remaining).toEqual([]);
  });
});

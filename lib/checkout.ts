import type { CartItem } from "./types";
import { formatNaira } from "./format";
import { whatsappUrl } from "./config";

/** Builds the WhatsApp order link exactly as the original storefront did. */
export function buildWhatsAppOrderUrl(cart: CartItem[]): string | null {
  let message = "Hello Lingerie Haven Intimates, I would like to place an order:\n\n";
  let total = 0;
  cart.forEach((item) => {
    message += `• ${item.name} [Size: ${item.size}${item.color ? `, Colour: ${item.color}` : ""}] (Qty: ${item.qty}) - ${formatNaira(item.price * item.qty)}\n`;
    total += item.price * item.qty;
  });
  message += `\n*Total Order Value:* ${formatNaira(total)}\n*Delivery Location:* [State / City in Nigeria]`;
  return whatsappUrl(encodeURIComponent(message));
}

export interface PaymentRequest {
  email: string;
  amount: number;
  cart: CartItem[];
}

/** Local demo-mode simulation. Live Supabase checkout uses the server route in StoreProvider. */
export async function initiatePaystackPayment(req: PaymentRequest): Promise<{ status: "success" }> {
  await new Promise((resolve) => setTimeout(resolve, 1200));
  window.alert(
    `Paystack Secure Payment Gateway (Simulation):\n\nSuccessfully processed payment of ${formatNaira(req.amount)} for ${req.email}.\n\nYour order has been logged at our Port Harcourt flagship store and is queued for dispatch!`,
  );
  return { status: "success" };
}

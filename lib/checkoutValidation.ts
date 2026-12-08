export interface CheckoutInput {
  email: string;
  name: string;
  phone: string;
  address: string;
  city: string;
  items: { product_id: string; size: string; color: string; qty: number }[];
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const str = (v: unknown, min: number, max: number) =>
  typeof v === "string" && v.trim().length >= min && v.trim().length <= max ? v.trim() : null;

/** Validates the untrusted checkout body. Note: prices are deliberately NOT accepted from the browser. */
export function parseCheckoutBody(body: unknown): { ok: true; value: CheckoutInput } | { ok: false; message: string } {
  if (!body || typeof body !== "object") return { ok: false, message: "Invalid request." };
  const b = body as Record<string, unknown>;
  const email = str(b.email, 5, 200);
  const name = str(b.name, 2, 100);
  const phone = str(b.phone, 7, 20);
  const address = str(b.address, 5, 300);
  const city = str(b.city, 2, 100);
  if (!email || !EMAIL.test(email)) return { ok: false, message: "Please enter a valid email address." };
  if (!name) return { ok: false, message: "Please enter your full name." };
  if (!phone || !/^[+\d][\d\s-]{6,19}$/.test(phone))
    return { ok: false, message: "Please enter a valid phone number." };
  if (!address) return { ok: false, message: "Please enter your delivery address." };
  if (!city) return { ok: false, message: "Please enter your city / state." };

  if (!Array.isArray(b.items) || b.items.length < 1 || b.items.length > 50) {
    return { ok: false, message: "Your bag is empty or has too many items." };
  }
  const items: CheckoutInput["items"] = [];
  for (const raw of b.items) {
    const it = raw as Record<string, unknown>;
    const size = str(it?.size, 1, 20);
    const color =
      typeof it?.color === "string" ? it.color.trim().toLowerCase() : it?.color === undefined ? "" : null;
    if (typeof it?.productId !== "string" || !UUID.test(it.productId) || !size || color === null || color.length > 40) {
      return { ok: false, message: "One of the items in your bag is invalid. Please refresh and try again." };
    }
    if (!Number.isInteger(it.qty) || (it.qty as number) < 1 || (it.qty as number) > 20) {
      return { ok: false, message: "Item quantities must be between 1 and 20." };
    }
    items.push({ product_id: it.productId, size, color, qty: it.qty as number });
  }
  return { ok: true, value: { email, name, phone, address, city, items } };
}

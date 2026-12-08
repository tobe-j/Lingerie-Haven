import { NextResponse } from "next/server";
import { parseCheckoutBody } from "@/lib/checkoutValidation";
import { initializeTransaction } from "@/lib/paystack";
import { clientKey, hashKey, withinRateLimit } from "@/lib/rateLimit";
import { createAdminClient } from "@/lib/supabase/admin";
import { paymentsConfigured } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

const fail = (error: string, status: number) => NextResponse.json({ ok: false, error }, { status });

// Generous enough for shared mobile-network addresses; tight enough to stop order spam.
const IP_LIMIT = { max: 30, windowSeconds: 600 };
const EMAIL_LIMIT = { max: 6, windowSeconds: 600 };
const tooMany = () =>
  NextResponse.json(
    { ok: false, error: "Too many attempts. Please wait a few minutes, or order on WhatsApp." },
    { status: 429, headers: { "Retry-After": String(IP_LIMIT.windowSeconds) } },
  );

export async function POST(request: Request) {
  if (!paymentsConfigured()) return fail("Online payment is not available yet. Please order on WhatsApp.", 503);

  const db = createAdminClient();
  if (!(await withinRateLimit(db, `checkout:ip:${clientKey(request)}`, IP_LIMIT.max, IP_LIMIT.windowSeconds))) {
    return tooMany();
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail("Invalid request.", 400);
  }
  const parsed = parseCheckoutBody(body);
  if (!parsed.ok) return fail(parsed.message, 400);
  const input = parsed.value;

  if (
    !(await withinRateLimit(
      db,
      `checkout:email:${hashKey(input.email.toLowerCase())}`,
      EMAIL_LIMIT.max,
      EMAIL_LIMIT.windowSeconds,
    ))
  ) {
    return tooMany();
  }

  // The database prices the order and checks sizes + stock. Nothing price-related comes from the browser.
  const { data, error } = await db.rpc("create_order", {
    p_email: input.email,
    p_name: input.name,
    p_phone: input.phone,
    p_address: input.address,
    p_city: input.city,
    p_items: input.items,
  });
  if (error) {
    const code = error.message;
    if (code.includes("INSUFFICIENT_STOCK")) {
      const what = (error as { details?: string }).details;
      return fail(
        `Sorry, not enough stock${what ? ` for ${what}` : ""}. Please reduce the quantity or remove it.`,
        409,
      );
    }
    if (code.includes("INVALID_ITEM"))
      return fail("An item in your bag is no longer available. Please refresh your bag.", 409);
    if (code.includes("INVALID_QUANTITY") || code.includes("EMPTY_CART") || code.includes("TOO_MANY_ITEMS")) {
      return fail("Your bag could not be processed. Please check the quantities.", 400);
    }
    console.error("create_order failed:", error);
    return fail("Could not create your order. Please try again.", 500);
  }

  const order = (data as { o_id: string; o_reference: string; o_token: string; o_total: number }[])[0];
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin).replace(/\/$/, "");

  try {
    const { authorizationUrl } = await initializeTransaction({
      email: input.email,
      amountKobo: order.o_total * 100,
      reference: order.o_reference,
      callbackUrl: `${siteUrl}/order/${order.o_id}?t=${order.o_token}`,
      metadata: { order_id: order.o_id, customer_name: input.name, phone: input.phone },
    });
    return NextResponse.json({ ok: true, url: authorizationUrl });
  } catch (e) {
    console.error("Paystack initialize failed:", e);
    await db.rpc("mark_order_failed", { p_reference: order.o_reference });
    return fail("Could not start the payment. Please try again, or order on WhatsApp.", 502);
  }
}

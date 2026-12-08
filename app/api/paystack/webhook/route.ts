import { after, NextResponse } from "next/server";
import { sendOrderEmails } from "@/lib/email";
import { confirmPayment, verifyWebhookSignature } from "@/lib/paystack";
import { createAdminClient } from "@/lib/supabase/admin";
import { paymentsConfigured } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!paymentsConfigured()) return NextResponse.json({ ok: false }, { status: 503 });

  const raw = await request.text(); // the signature is computed over the exact raw body
  if (!verifyWebhookSignature(raw, request.headers.get("x-paystack-signature"))) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  let event: { event?: string; data?: { reference?: unknown } };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const reference = event.data?.reference;
  const isPaymentEvent = event.event === "charge.success" || event.event === "charge.failed";
  if (isPaymentEvent && typeof reference !== "string") {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  if (isPaymentEvent && typeof reference === "string") {
    try {
      const db = createAdminClient();
      const status = await confirmPayment(reference, db);
      if (status === "paid" || status === "paid_needs_review") {
        // After the response, so a slow mail server never delays Paystack. Sent at most once per email.
        const siteUrl = new URL(request.url).origin;
        after(() => sendOrderEmails(reference, db, { siteUrl }));
      }
    } catch (e) {
      console.error("Webhook confirmation failed:", { reference, error: e });
      return NextResponse.json({ ok: false }, { status: 500 }); // non-2xx makes Paystack retry later
    }
  }
  return NextResponse.json({ ok: true });
}

import { createHmac, timingSafeEqual } from "node:crypto";

/** Overridable only so automated tests can point at a fake Paystack. Leave unset in real use. */
const base = () => process.env.PAYSTACK_BASE_URL || "https://api.paystack.co";

export class PaystackError extends Error {}

function secret(): string {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new PaystackError("PAYSTACK_SECRET_KEY is not set");
  return key;
}

/** Paystack signs each webhook body with HMAC-SHA512 using your secret key (x-paystack-signature header). */
export function verifyWebhookSignature(rawBody: string, signature: string | null, secretKey = secret()): boolean {
  if (!signature) return false;
  const expected = Buffer.from(createHmac("sha512", secretKey).update(rawBody).digest("hex"));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export interface InitializeArgs {
  email: string;
  amountKobo: number;
  reference: string;
  callbackUrl: string;
  metadata?: Record<string, unknown>;
}

export async function initializeTransaction(args: InitializeArgs): Promise<{ authorizationUrl: string }> {
  const res = await fetch(`${base()}/transaction/initialize`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: args.email,
      amount: args.amountKobo,
      currency: "NGN",
      reference: args.reference,
      callback_url: args.callbackUrl,
      metadata: args.metadata,
    }),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.status || !json?.data?.authorization_url) {
    throw new PaystackError(json?.message ?? `Paystack returned ${res.status}`);
  }
  return { authorizationUrl: json.data.authorization_url as string };
}

export interface VerifiedTransaction {
  reference: string;
  status: string;
  amountKobo: number;
  currency: string;
}

/** Asks Paystack directly whether the transaction really succeeded (never trust the browser or the webhook body alone). */
export async function verifyTransaction(reference: string): Promise<VerifiedTransaction> {
  const res = await fetch(`${base()}/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${secret()}` },
    cache: "no-store",
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.status || !json?.data)
    throw new PaystackError(json?.message ?? `Paystack returned ${res.status}`);
  const verifiedReference = typeof json.data.reference === "string" ? json.data.reference : "";
  const amountKobo = Number(json.data.amount);
  if (!verifiedReference || verifiedReference !== reference)
    throw new PaystackError("Paystack verification returned a different transaction reference");
  if (!Number.isSafeInteger(amountKobo) || amountKobo < 0)
    throw new PaystackError("Paystack verification returned an invalid transaction amount");
  return {
    reference: verifiedReference,
    status: String(json.data.status),
    amountKobo,
    currency: String(json.data.currency),
  };
}

interface RpcClient {
  rpc(fn: string, args: Record<string, unknown>): PromiseLike<{ data: unknown; error: { message: string } | null }>;
}

/**
 * Confirms with Paystack, then marks the order paid in the database (which checks the amount/currency and
 * deducts stock exactly once). Returns the order status, or "pending" if Paystack says it is not paid (yet).
 */
export async function confirmPayment(reference: string, db: RpcClient): Promise<string> {
  const tx = await verifyTransaction(reference);
  if (tx.status === "failed" || tx.status === "abandoned") {
    const { error } = await db.rpc("mark_order_failed", { p_reference: reference });
    if (error) throw new PaystackError(error.message);
    return "failed";
  }
  if (tx.status !== "success") return "pending";
  const { data, error } = await db.rpc("mark_order_paid", {
    p_reference: reference,
    p_paid_kobo: tx.amountKobo,
    p_currency: tx.currency,
  });
  if (error) throw new PaystackError(error.message);
  const status = String(data);
  if (!["paid", "paid_needs_review", "payment_mismatch", "not_found"].includes(status))
    throw new PaystackError(`Order fulfillment returned an unexpected status: ${status}`);
  return status;
}

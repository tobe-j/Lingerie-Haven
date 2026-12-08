import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

// `rpc` records the payment/order calls the original tests assert on. Rate-limit and email-claim calls are
// routed to `sideRpc` so those assertions stay exactly as they were.
const rpc = vi.fn();
const sideRpc = vi.fn();
const SIDE_CALLS = new Set(["check_rate_limit", "claim_order_email", "release_order_email"]);
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    rpc: (fn: string, args: unknown) => (SIDE_CALLS.has(fn) ? sideRpc(fn, args) : rpc(fn, args)),
  }),
}));

// Run "after the response" work right away in tests.
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  after: (task: () => unknown) => {
    pending.push(Promise.resolve().then(task));
  },
}));
const pending: Promise<unknown>[] = [];
const flush = async () => {
  await Promise.all(pending.splice(0));
};

const sendMail = vi.fn();
vi.mock("nodemailer", () => ({ default: { createTransport: () => ({ sendMail }) } }));

import { POST as checkout } from "@/app/api/checkout/route";
import { POST as webhook } from "@/app/api/paystack/webhook/route";
import { parseCheckoutBody } from "@/lib/checkoutValidation";
import { confirmPayment, verifyWebhookSignature } from "@/lib/paystack";

const SECRET = "sk_test_secret";
const PID = "3f2b8c1e-8a5d-4c3e-9b1a-2d7e6f5a4b3c";

const sign = (body: string, key = SECRET) => createHmac("sha512", key).update(body).digest("hex");
const validBody = (extra: Record<string, unknown> = {}) => ({
  email: "ada@example.ng",
  name: "Ada Obi",
  phone: "08012345678",
  address: "12 Aba Road",
  city: "Port Harcourt",
  items: [{ productId: PID, size: "34C", qty: 2 }],
  ...extra,
});
const post = (url: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(`http://localhost:3000${url}`, {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
    headers,
  });

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  rpc.mockReset();
  sideRpc
    .mockReset()
    .mockImplementation(async (fn: string) =>
      fn === "check_rate_limit" ? { data: true, error: null } : { data: null, error: null },
    );
  sendMail.mockReset().mockResolvedValue({});
  pending.length = 0;
  for (const k of ["SMTP_HOST", "SMTP_USER", "SMTP_PASS", "ORDER_NOTIFY_EMAIL", "EMAIL_FROM"]) delete process.env[k];
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://x.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "service";
  process.env.PAYSTACK_SECRET_KEY = SECRET;
  delete process.env.NEXT_PUBLIC_SITE_URL;
  delete process.env.PAYSTACK_BASE_URL;
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});

describe("webhook signature", () => {
  it("accepts a correct HMAC-SHA512 and rejects wrong, missing or tampered ones", () => {
    const body = '{"event":"charge.success"}';
    expect(verifyWebhookSignature(body, sign(body), SECRET)).toBe(true);
    expect(verifyWebhookSignature(body, sign(body, "other"), SECRET)).toBe(false);
    expect(verifyWebhookSignature(body + " ", sign(body), SECRET)).toBe(false);
    expect(verifyWebhookSignature(body, null, SECRET)).toBe(false);
    expect(verifyWebhookSignature(body, "abc", SECRET)).toBe(false);
  });
});

describe("checkout input validation", () => {
  it("accepts a valid body and never carries prices through", () => {
    const r = parseCheckoutBody(validBody({ total: 1, items: [{ productId: PID, size: "34C", qty: 2, price: 1 }] }));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.items[0]).toEqual({ product_id: PID, size: "34C", color: "", qty: 2 });
  });
  it.each([
    ["bad email", { email: "nope" }],
    ["short name", { name: "A" }],
    ["bad phone", { phone: "abc" }],
    ["no address", { address: "" }],
    ["empty items", { items: [] }],
    ["bad product id", { items: [{ productId: "1; drop table", size: "M", qty: 1 }] }],
    ["zero qty", { items: [{ productId: PID, size: "M", qty: 0 }] }],
    ["fractional qty", { items: [{ productId: PID, size: "M", qty: 1.5 }] }],
    ["huge qty", { items: [{ productId: PID, size: "M", qty: 999 }] }],
  ])("rejects %s", (_n, patch) => {
    expect(parseCheckoutBody(validBody(patch)).ok).toBe(false);
  });
});

describe("POST /api/checkout", () => {
  const order = { o_id: "oid-1", o_reference: "LH-abc", o_token: "tok123", o_total: 25000 };

  it("creates the order in the database, then starts Paystack with the DATABASE total in kobo", async () => {
    rpc.mockResolvedValueOnce({ data: [order], error: null });
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ status: true, data: { authorization_url: "https://checkout.paystack.com/abc" } }), {
        status: 200,
      }),
    );

    const res = await checkout(post("/api/checkout", validBody({ total: 1, price: 1 })));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, url: "https://checkout.paystack.com/abc" });

    const [fn, args] = rpc.mock.calls[0];
    expect(fn).toBe("create_order");
    expect(args.p_items).toEqual([{ product_id: PID, size: "34C", color: "", qty: 2 }]); // no price field sent
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.paystack.co/transaction/initialize");
    expect(init.headers.Authorization).toBe(`Bearer ${SECRET}`);
    const sent = JSON.parse(init.body);
    expect(sent).toMatchObject({ amount: 2500000, currency: "NGN", reference: "LH-abc", email: "ada@example.ng" });
    expect(sent.callback_url).toBe("http://localhost:3000/order/oid-1?t=tok123");
  });

  it("uses NEXT_PUBLIC_SITE_URL for the return address when set", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://shop.example.ng/";
    rpc.mockResolvedValueOnce({ data: [order], error: null });
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ status: true, data: { authorization_url: "u" } }), { status: 200 }),
    );
    await checkout(post("/api/checkout", validBody()));
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).callback_url).toBe(
      "https://shop.example.ng/order/oid-1?t=tok123",
    );
  });

  it("returns 409 with the product name when stock is insufficient, and never calls Paystack", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { message: "INSUFFICIENT_STOCK", details: "Noir Bra (34C)" } });
    const res = await checkout(post("/api/checkout", validBody()));
    expect(res.status).toBe(409);
    expect((await res.json()).error).toContain("Noir Bra (34C)");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns 409 for an unavailable or invalid size/product", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { message: "INVALID_ITEM" } });
    const res = await checkout(post("/api/checkout", validBody()));
    expect(res.status).toBe(409);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects malformed input before touching the database", async () => {
    const res = await checkout(post("/api/checkout", validBody({ email: "bad" })));
    expect(res.status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
    expect((await checkout(post("/api/checkout", "{not json"))).status).toBe(400);
  });

  it("marks the order failed and returns 502 if Paystack cannot start the payment", async () => {
    rpc.mockResolvedValueOnce({ data: [order], error: null }).mockResolvedValueOnce({ data: null, error: null });
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ status: false, message: "Invalid key" }), { status: 401 }),
    );
    const res = await checkout(post("/api/checkout", validBody()));
    expect(res.status).toBe(502);
    expect(rpc).toHaveBeenLastCalledWith("mark_order_failed", { p_reference: "LH-abc" });
  });

  it("returns 503 when payments are not configured", async () => {
    delete process.env.PAYSTACK_SECRET_KEY;
    const res = await checkout(post("/api/checkout", validBody()));
    expect(res.status).toBe(503);
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe("POST /api/paystack/webhook", () => {
  const event = (extra: object = {}) =>
    JSON.stringify({ event: "charge.success", data: { reference: "LH-abc", amount: 1, ...extra } });
  const verifyOk = (amount = 2500000, status = "success", currency = "NGN", reference = "LH-abc") =>
    new Response(JSON.stringify({ status: true, data: { status, amount, currency, reference } }), { status: 200 });

  it("confirms only the exact transaction reference returned by Paystack", async () => {
    fetchMock.mockResolvedValueOnce(verifyOk());
    const db = { rpc: vi.fn().mockResolvedValueOnce({ data: "paid", error: null }) };

    await expect(confirmPayment("LH-abc", db)).resolves.toBe("paid");
    expect(db.rpc).toHaveBeenCalledWith("mark_order_paid", {
      p_reference: "LH-abc",
      p_paid_kobo: 2500000,
      p_currency: "NGN",
    });

    fetchMock.mockResolvedValueOnce(verifyOk(2500000, "success", "NGN", "LH-other"));
    db.rpc.mockClear();
    await expect(confirmPayment("LH-abc", db)).rejects.toThrow(/different transaction reference/);
    expect(db.rpc).not.toHaveBeenCalled();
  });

  it("marks a verified abandoned transaction failed without invoking paid fulfillment", async () => {
    fetchMock.mockResolvedValueOnce(verifyOk(2500000, "abandoned"));
    const db = { rpc: vi.fn().mockResolvedValueOnce({ data: null, error: null }) };

    await expect(confirmPayment("LH-abc", db)).resolves.toBe("failed");
    expect(db.rpc).toHaveBeenCalledWith("mark_order_failed", { p_reference: "LH-abc" });
  });

  it("rejects a bad signature without touching Paystack or the database", async () => {
    const body = event();
    const res = await webhook(post("/api/paystack/webhook", body, { "x-paystack-signature": "wrong" }));
    expect(res.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });

  it("confirms with Paystack and uses Paystack's amount, not the webhook body's, to mark the order paid", async () => {
    fetchMock.mockResolvedValueOnce(verifyOk(2500000));
    rpc.mockResolvedValueOnce({ data: "paid", error: null });
    const body = event({ amount: 1 }); // attacker-controlled amount in the body is ignored
    const res = await webhook(post("/api/paystack/webhook", body, { "x-paystack-signature": sign(body) }));
    expect(res.status).toBe(200);
    expect(fetchMock.mock.calls[0][0]).toBe("https://api.paystack.co/transaction/verify/LH-abc");
    expect(rpc).toHaveBeenCalledWith("mark_order_paid", {
      p_reference: "LH-abc",
      p_paid_kobo: 2500000,
      p_currency: "NGN",
    });
  });

  it("does not mark paid when Paystack says the transaction was not successful", async () => {
    fetchMock.mockResolvedValueOnce(verifyOk(2500000, "abandoned"));
    rpc.mockResolvedValueOnce({ data: null, error: null });
    const body = event();
    const res = await webhook(post("/api/paystack/webhook", body, { "x-paystack-signature": sign(body) }));
    expect(res.status).toBe(200);
    expect(rpc).toHaveBeenCalledWith("mark_order_failed", { p_reference: "LH-abc" });
  });

  it("verifies charge.failed events before marking an order failed", async () => {
    fetchMock.mockResolvedValueOnce(verifyOk(2500000, "failed"));
    rpc.mockResolvedValueOnce({ data: null, error: null });
    const body = JSON.stringify({ event: "charge.failed", data: { reference: "LH-abc" } });

    const res = await webhook(post("/api/paystack/webhook", body, { "x-paystack-signature": sign(body) }));
    expect(res.status).toBe(200);
    expect(fetchMock.mock.calls[0][0]).toBe("https://api.paystack.co/transaction/verify/LH-abc");
    expect(rpc).toHaveBeenCalledWith("mark_order_failed", { p_reference: "LH-abc" });
    expect(rpc).not.toHaveBeenCalledWith("mark_order_paid", expect.anything());
  });

  it("ignores other events", async () => {
    const body = JSON.stringify({ event: "transfer.success", data: { reference: "x" } });
    const res = await webhook(post("/api/paystack/webhook", body, { "x-paystack-signature": sign(body) }));
    expect(res.status).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns 500 (so Paystack retries) if verification or the database fails", async () => {
    fetchMock.mockRejectedValueOnce(new Error("network"));
    const body = event();
    const res = await webhook(post("/api/paystack/webhook", body, { "x-paystack-signature": sign(body) }));
    expect(res.status).toBe(500);
  });

  it("passes a duplicate delivery straight to the idempotent database function", async () => {
    fetchMock.mockImplementation(async () => verifyOk());
    rpc.mockResolvedValue({ data: "paid", error: null });
    const body = event();
    const h = { "x-paystack-signature": sign(body) };
    expect((await webhook(post("/api/paystack/webhook", body, h))).status).toBe(200);
    expect((await webhook(post("/api/paystack/webhook", body, h))).status).toBe(200);
    expect(rpc).toHaveBeenCalledTimes(2); // safe: mark_order_paid is idempotent (covered by the SQL tests)
  });
});

describe("checkout rate limiting", () => {
  const order = { o_id: "oid-1", o_reference: "LH-abc", o_token: "tok123", o_total: 25000 };
  const paystackOk = () =>
    new Response(JSON.stringify({ status: true, data: { authorization_url: "https://checkout.paystack.com/abc" } }), {
      status: 200,
    });
  const limiterCalls = () => sideRpc.mock.calls.filter((c) => c[0] === "check_rate_limit");

  it("counts each request by (hashed) IP and email, never storing raw values", async () => {
    rpc.mockResolvedValueOnce({ data: [order], error: null });
    fetchMock.mockResolvedValueOnce(paystackOk());
    const res = await checkout(post("/api/checkout", validBody(), { "x-forwarded-for": "203.0.113.9, 10.0.0.1" }));
    expect(res.status).toBe(200);
    const keys = limiterCalls().map((c) => c[1].p_key as string);
    expect(keys).toHaveLength(2);
    expect(keys[0]).toMatch(/^checkout:ip:[a-f0-9]{32}$/);
    expect(keys[1]).toMatch(/^checkout:email:[a-f0-9]{32}$/);
    expect(keys.join()).not.toContain("203.0.113.9");
    expect(keys.join()).not.toContain("ada@example.ng");
  });

  it("uses a different counter for a different address, and treats email case-insensitively", async () => {
    rpc.mockResolvedValue({ data: [order], error: null });
    fetchMock.mockImplementation(async () => paystackOk());
    await checkout(post("/api/checkout", validBody(), { "x-forwarded-for": "198.51.100.1" }));
    await checkout(
      post("/api/checkout", validBody({ email: "ADA@example.ng" }), { "x-forwarded-for": "198.51.100.2" }),
    );
    const calls = limiterCalls().map((c) => c[1].p_key as string);
    expect(calls[0]).not.toBe(calls[2]); // different IPs
    expect(calls[1]).toBe(calls[3]); // same email, different case
  });

  it("returns 429 with Retry-After when the IP limit is exceeded, before doing any work", async () => {
    sideRpc.mockImplementation(async () => ({ data: false, error: null }));
    const res = await checkout(post("/api/checkout", validBody()));
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBeTruthy();
    expect((await res.json()).error).toMatch(/too many attempts/i);
    expect(rpc).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns 429 when the same email is used too often, even from a fresh IP", async () => {
    sideRpc.mockImplementation(async (_fn: string, args: { p_key: string }) => ({
      data: !args.p_key.startsWith("checkout:email:"),
      error: null,
    }));
    const res = await checkout(post("/api/checkout", validBody()));
    expect(res.status).toBe(429);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("does not count requests that were rejected for bad input against the email limit", async () => {
    const res = await checkout(post("/api/checkout", validBody({ email: "nope" })));
    expect(res.status).toBe(400);
    expect(limiterCalls()).toHaveLength(1); // only the IP counter
  });

  it("keeps checkout working (fails open) if the limiter itself errors, e.g. migration 0002 not applied yet", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    sideRpc.mockImplementation(async () => ({
      data: null,
      error: { message: "function check_rate_limit does not exist" },
    }));
    rpc.mockResolvedValueOnce({ data: [order], error: null });
    fetchMock.mockResolvedValueOnce(paystackOk());
    const res = await checkout(post("/api/checkout", validBody()));
    expect(res.status).toBe(200);
  });
});

describe("confirmation emails after payment", () => {
  const verifyOk = (status = "success") =>
    new Response(
      JSON.stringify({ status: true, data: { status, amount: 2500000, currency: "NGN", reference: "LH-abc" } }),
      {
        status: 200,
      },
    );
  const paidOrder = {
    id: "oid-1",
    token: "tok123",
    reference: "LH-abc",
    status: "paid",
    name: "Ada Obi",
    email: "ada@example.ng",
    phone: "08012345678",
    address: "12 Aba Road",
    city: "Port Harcourt",
    total: 25000,
    items: [{ name: "Noir Bra", brand: null, size: "34C", qty: 1, price: 25000 }],
  };
  const body = JSON.stringify({ event: "charge.success", data: { reference: "LH-abc" } });
  const send = () => webhook(post("/api/paystack/webhook", body, { "x-paystack-signature": sign(body) }));
  const configureEmail = () => {
    process.env.SMTP_HOST = "smtp.test";
    process.env.SMTP_USER = "orders@shop.ng";
    process.env.SMTP_PASS = "secret";
    process.env.ORDER_NOTIFY_EMAIL = "owner@shop.ng";
    const claimed = new Set<string>();
    sideRpc.mockImplementation(async (fn: string, args: { p_kind?: string }) => {
      if (fn === "claim_order_email") {
        if (claimed.has(args.p_kind!)) return { data: null, error: null };
        claimed.add(args.p_kind!);
        return { data: paidOrder, error: null };
      }
      return { data: true, error: null };
    });
  };

  it("emails the customer and the merchant once the payment is confirmed", async () => {
    configureEmail();
    fetchMock.mockResolvedValueOnce(verifyOk());
    rpc.mockResolvedValueOnce({ data: "paid", error: null });
    expect((await send()).status).toBe(200);
    await flush();
    const to = sendMail.mock.calls.map((c) => c[0].to).sort();
    expect(to).toEqual(["ada@example.ng", "owner@shop.ng"]);
  });

  it("does not send a second set of emails for a duplicate webhook delivery", async () => {
    configureEmail();
    fetchMock.mockImplementation(async () => verifyOk());
    rpc.mockResolvedValue({ data: "paid", error: null });
    await send();
    await flush();
    await send();
    await flush();
    expect(sendMail).toHaveBeenCalledTimes(2);
  });

  it("sends no emails when the payment is flagged as a mismatch, or the transaction failed", async () => {
    configureEmail();
    fetchMock.mockResolvedValueOnce(verifyOk());
    rpc.mockResolvedValueOnce({ data: "payment_mismatch", error: null });
    await send();
    await flush();
    fetchMock.mockResolvedValueOnce(verifyOk("abandoned"));
    rpc.mockResolvedValueOnce({ data: null, error: null });
    await send();
    await flush();
    expect(sendMail).not.toHaveBeenCalled();
    expect(sideRpc.mock.calls.filter((c) => c[0] === "claim_order_email")).toHaveLength(0);
  });

  it("a broken mail server never breaks the payment: the webhook still answers 200", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    configureEmail();
    sendMail.mockRejectedValue(new Error("SMTP down"));
    fetchMock.mockResolvedValueOnce(verifyOk());
    rpc.mockResolvedValueOnce({ data: "paid", error: null });
    expect((await send()).status).toBe(200);
    await flush();
    expect(sideRpc).toHaveBeenCalledWith("release_order_email", { p_reference: "LH-abc", p_kind: "customer" });
  });

  it("does nothing about email when no mail settings exist", async () => {
    fetchMock.mockResolvedValueOnce(verifyOk());
    rpc.mockResolvedValueOnce({ data: "paid", error: null });
    expect((await send()).status).toBe(200);
    await flush();
    expect(sendMail).not.toHaveBeenCalled();
  });
});

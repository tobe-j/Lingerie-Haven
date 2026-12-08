import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  escapeHtml,
  oneLine,
  renderCustomerEmail,
  renderMerchantEmail,
  sendOrderEmails,
  shortRef,
  type OrderEmailData,
} from "@/lib/email";

const order: OrderEmailData = {
  id: "11111111-2222-3333-4444-555555555555",
  token: "tok_abc",
  reference: "LH-3f2b8c1e9a7d4c3e8b1a2d7e6f5a4b3c",
  status: "paid",
  name: "Ada Obi",
  email: "ada@example.ng",
  phone: "08012345678",
  address: "12 Aba Road, GRA",
  city: "Port Harcourt",
  total: 85000,
  items: [{ name: "Noir Silk Balconette Bra", brand: "Playtex", size: "34C", qty: 2, price: 42500 }],
};

describe("helpers", () => {
  it("makes a short readable order number", () => {
    expect(shortRef(order.reference)).toBe("LH-3F2B8C1E");
  });
  it("escapes HTML and strips line breaks", () => {
    expect(escapeHtml(`<script>alert("x")</script> & 'y'`)).toBe(
      "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;y&#39;",
    );
    expect(oneLine("Ada\r\nBcc: evil@x.com\u0000")).toBe("Ada Bcc: evil@x.com");
  });
});

describe("templates", () => {
  it("customer email shows the order, total, delivery details and a private order link", () => {
    const m = renderCustomerEmail(order, "https://shop.example.ng/");
    expect(m.subject).toBe("Your Lingerie Haven order LH-3F2B8C1E");
    for (const part of ["Noir Silk Balconette Bra", "Playtex", "Size 34C", "₦85,000", "12 Aba Road", "Port Harcourt"]) {
      expect(m.html).toContain(part);
    }
    expect(m.html).toContain("https://shop.example.ng/order/11111111-2222-3333-4444-555555555555?t=tok_abc");
    expect(m.text).toContain("https://shop.example.ng/order/11111111-2222-3333-4444-555555555555?t=tok_abc");
    expect(m.text).toContain("Total: ₦85,000");
  });

  it("omits the order link when the site address is unknown", () => {
    expect(renderCustomerEmail(order, "").html).not.toContain("/order/");
  });

  it("never lets customer-supplied text become HTML", () => {
    const evil = {
      ...order,
      name: `<script>x()</script>`,
      address: `"><img src=x onerror=1>`,
      items: [{ ...order.items[0], name: "<b>Bra</b>" }],
    };
    for (const m of [renderCustomerEmail(evil, "https://s.ng"), renderMerchantEmail(evil, "https://s.ng")]) {
      expect(m.html).not.toContain("<script>");
      expect(m.html).not.toContain("<img");
      expect(m.html).not.toContain("<b>Bra</b>");
      expect(m.html).toContain("&lt;script&gt;");
    }
  });

  it("merchant email has the customer contact details", () => {
    const m = renderMerchantEmail(order, "https://shop.example.ng");
    expect(m.subject).toBe("New order LH-3F2B8C1E — ₦85,000 — Ada Obi");
    expect(m.text).toContain("Phone: 08012345678");
    expect(m.text).toContain("Email: ada@example.ng");
  });

  it("flags a paid order that could not be fully stocked, for both people", () => {
    const review = { ...order, status: "paid_needs_review" };
    expect(renderMerchantEmail(review, "").subject.startsWith("ACTION NEEDED")).toBe(true);
    expect(renderMerchantEmail(review, "").html).toContain("ACTION NEEDED");
    expect(renderCustomerEmail(review, "").text).toContain("refund");
  });

  it("cannot be used to inject email headers through the customer's name", () => {
    const m = renderMerchantEmail({ ...order, name: "Ada\r\nBcc: evil@x.com" }, "");
    expect(m.subject).not.toMatch(/[\r\n]/);
  });
});

describe("sendOrderEmails", () => {
  const sendMail = vi.fn();
  let rpc: ReturnType<typeof vi.fn>;
  let claimed: Record<string, boolean>;

  beforeEach(() => {
    sendMail.mockReset().mockResolvedValue({});
    claimed = {};
    // Behaves like the database: each kind is handed out once.
    rpc = vi.fn(async (fn: string, args: { p_kind?: string }) => {
      if (fn === "claim_order_email") {
        const k = args.p_kind!;
        if (claimed[k]) return { data: null, error: null };
        claimed[k] = true;
        return { data: order, error: null };
      }
      if (fn === "release_order_email") {
        claimed[args.p_kind!] = false;
        return { data: null, error: null };
      }
      return { data: null, error: null };
    });
    process.env.SMTP_HOST = "smtp.test";
    process.env.SMTP_USER = "orders@shop.ng";
    process.env.SMTP_PASS = "secret";
    process.env.ORDER_NOTIFY_EMAIL = "owner@shop.ng, manager@shop.ng";
    process.env.EMAIL_FROM = "Lingerie Haven <orders@shop.ng>";
    delete process.env.NEXT_PUBLIC_SITE_URL;
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  const run = () => sendOrderEmails(order.reference, { rpc: rpc as never }, { mailer: { sendMail } });

  it("does nothing, and touches no order, when email is not configured", async () => {
    delete process.env.SMTP_HOST;
    expect(await run()).toEqual({ customer: "not_configured", merchant: "not_configured" });
    expect(rpc).not.toHaveBeenCalled();
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("emails the customer and the merchant(s) once, with sensible reply addresses", async () => {
    expect(await run()).toEqual({ customer: "sent", merchant: "sent" });
    expect(sendMail).toHaveBeenCalledTimes(2);
    const customer = sendMail.mock.calls.map((c) => c[0]).find((m) => m.to === "ada@example.ng");
    const merchant = sendMail.mock.calls.map((c) => c[0]).find((m) => m.to === "owner@shop.ng, manager@shop.ng");
    expect(customer).toMatchObject({ from: "Lingerie Haven <orders@shop.ng>", replyTo: "owner@shop.ng" });
    expect(merchant).toMatchObject({ replyTo: "ada@example.ng" });
  });

  it("sends nothing the second time (webhook + return page confirming together)", async () => {
    await run();
    sendMail.mockClear();
    expect(await run()).toEqual({ customer: "already_sent", merchant: "already_sent" });
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("two simultaneous runs still send each email exactly once", async () => {
    await Promise.all([run(), run()]);
    expect(sendMail).toHaveBeenCalledTimes(2);
  });

  it("skips the merchant email when no merchant address is set", async () => {
    delete process.env.ORDER_NOTIFY_EMAIL;
    expect(await run()).toEqual({ customer: "sent", merchant: "not_configured" });
    expect(rpc.mock.calls.filter((c) => c[1].p_kind === "merchant")).toHaveLength(0);
  });

  it("gives the claim back when sending fails, so a later visit retries — and the other email still goes out", async () => {
    sendMail.mockImplementation(async (m: { to: string }) => {
      if (m.to === "ada@example.ng") throw new Error("SMTP down");
    });
    expect(await run()).toEqual({ customer: "failed", merchant: "sent" });
    expect(rpc).toHaveBeenCalledWith("release_order_email", { p_reference: order.reference, p_kind: "customer" });

    sendMail.mockReset().mockResolvedValue({});
    expect(await run()).toEqual({ customer: "sent", merchant: "already_sent" });
  });

  it("never throws if the database function is missing or errors", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "function claim_order_email does not exist" } });
    expect(await run()).toEqual({ customer: "not_configured", merchant: "not_configured" });
    rpc.mockRejectedValue(new Error("network"));
    await expect(run()).resolves.toEqual({ customer: "failed", merchant: "failed" });
  });

  it("uses NEXT_PUBLIC_SITE_URL for the order link when set", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://shop.example.ng";
    await run();
    const customer = sendMail.mock.calls.map((c) => c[0]).find((m) => m.to === "ada@example.ng");
    expect(customer.html).toContain("https://shop.example.ng/order/");
  });
});

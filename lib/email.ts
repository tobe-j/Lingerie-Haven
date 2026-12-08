import nodemailer from "nodemailer";
import { formatNaira } from "./format";
import { shortRef } from "./orderRef";

export { shortRef };

export interface OrderEmailData {
  id: string;
  token: string;
  reference: string;
  status: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  total: number;
  items: { name: string; brand?: string | null; size: string; color?: string; qty: number; price: number }[];
}

export interface Mailer {
  sendMail(options: {
    from: string;
    to: string;
    replyTo?: string;
    subject: string;
    text: string;
    html: string;
  }): Promise<unknown>;
}

interface RpcClient {
  rpc(fn: string, args: Record<string, unknown>): PromiseLike<{ data: unknown; error: { message: string } | null }>;
}

export type EmailKind = "customer" | "merchant";
export type EmailOutcome = "sent" | "already_sent" | "not_configured" | "failed";

// ------------------------------------------------------------------ configuration
/** Email is optional: it turns on when SMTP settings exist. */
export const emailConfigured = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

const merchantRecipients = (): string[] =>
  (process.env.ORDER_NOTIFY_EMAIL ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

const fromAddress = () => process.env.EMAIL_FROM || process.env.SMTP_USER || "";

export function createMailer(): Mailer {
  const port = Number(process.env.SMTP_PORT || 587);
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465, // 465 = implicit TLS; 587 = STARTTLS
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 12000,
  });
}

// ------------------------------------------------------------------ helpers
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Strips line breaks and control characters so customer text can never inject email headers. */
export const oneLine = (value: string) => value.replace(/[\u0000-\u001f\u007f]+/g, " ").trim();

const BRAND = "#51317D";
const ACCENT = "#DA127D";

function itemsTable(order: OrderEmailData): string {
  const rows = order.items
    .map(
      (i) => `<tr>
  <td style="padding:8px 0;border-bottom:1px solid #eee;">${escapeHtml(i.name)}${i.brand ? ` <span style="color:#888;">· ${escapeHtml(i.brand)}</span>` : ""}<br><span style="color:#888;font-size:12px;">Size ${escapeHtml(i.size)}${i.color ? ` · Colour ${escapeHtml(i.color)}` : ""} × ${i.qty}</span></td>
  <td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right;white-space:nowrap;">${formatNaira(i.price * i.qty)}</td>
</tr>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:14px;">${rows}
<tr><td style="padding-top:12px;font-weight:bold;">Total</td><td style="padding-top:12px;text-align:right;font-weight:bold;">${formatNaira(order.total)}</td></tr></table>`;
}

function itemsText(order: OrderEmailData): string {
  return order.items
    .map(
      (i) =>
        `- ${i.name}${i.brand ? ` (${i.brand})` : ""} | size ${i.size}${i.color ? `, colour ${i.color}` : ""} x ${i.qty} | ${formatNaira(i.price * i.qty)}`,
    )
    .join("\n");
}

function shell(title: string, bodyHtml: string): string {
  return `<!doctype html><html><body style="margin:0;background:#f7f4fa;font-family:Arial,Helvetica,sans-serif;color:#1a1125;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#fff;border:1px solid #ddd1ea;">
<tr><td style="background:${BRAND};color:#fff;padding:18px 24px;font-size:13px;letter-spacing:2px;text-transform:uppercase;">Lingerie Haven <span style="color:#fff;opacity:.8;">Intimates</span></td></tr>
<tr><td style="padding:24px;"><h1 style="margin:0 0 12px;font-size:22px;color:${BRAND};">${title}</h1>${bodyHtml}</td></tr>
</table></td></tr></table></body></html>`;
}

const orderLink = (o: OrderEmailData, siteUrl: string) =>
  siteUrl ? `${siteUrl.replace(/\/$/, "")}/order/${o.id}?t=${o.token}` : "";

// ------------------------------------------------------------------ templates
export function renderCustomerEmail(o: OrderEmailData, siteUrl: string) {
  const ref = shortRef(o.reference);
  const first = oneLine(o.name).split(" ")[0] || "there";
  const review = o.status === "paid_needs_review";
  const link = orderLink(o, siteUrl);

  const intro = review
    ? `We received your payment, but one of the items sold out at the very same moment. We will contact you shortly to offer a replacement or a full refund.`
    : `Thank you for your order. Your payment was received and we are getting your order ready. We will contact you to arrange discreet delivery.`;

  const html = shell(
    review ? "Payment received — we’ll be in touch" : "Your order is confirmed",
    `<p style="font-size:14px;line-height:1.6;">Hi ${escapeHtml(first)},</p>
<p style="font-size:14px;line-height:1.6;">${intro}</p>
<p style="font-size:12px;color:#665a75;margin:16px 0 4px;text-transform:uppercase;letter-spacing:1px;">Order ${ref}</p>
${itemsTable(o)}
<p style="font-size:12px;color:#665a75;margin:20px 0 4px;text-transform:uppercase;letter-spacing:1px;">Delivery to</p>
<p style="font-size:14px;line-height:1.5;margin:0;">${escapeHtml(o.name)}<br>${escapeHtml(o.address)}<br>${escapeHtml(o.city)}<br>${escapeHtml(o.phone)}</p>
${link ? `<p style="margin:24px 0 0;"><a href="${link}" style="background:${ACCENT};color:#fff;padding:10px 18px;text-decoration:none;font-size:12px;letter-spacing:1px;text-transform:uppercase;">View your order</a></p>` : ""}
<p style="font-size:12px;color:#888;margin-top:24px;">Questions? Just reply to this email.</p>`,
  );

  const text = `Hi ${first},

${intro}

Order ${ref}
${itemsText(o)}
Total: ${formatNaira(o.total)}

Delivery to:
${o.name}
${o.address}
${o.city}
${o.phone}
${link ? `\nView your order: ${link}\n` : ""}
Questions? Just reply to this email.`;

  return { subject: `Your Lingerie Haven order ${ref}`, html, text };
}

export function renderMerchantEmail(o: OrderEmailData, siteUrl: string) {
  const ref = shortRef(o.reference);
  const review = o.status === "paid_needs_review";
  const portal = siteUrl ? `${siteUrl.replace(/\/$/, "")}/` : "";

  const banner = review
    ? `<p style="background:#fdecf4;border:1px solid #f3b6d3;color:#b80e69;padding:10px 12px;font-size:13px;font-weight:bold;">ACTION NEEDED: the customer has paid, but an item sold out at the same moment. Contact them to offer a replacement or a refund.</p>`
    : "";

  const html = shell(
    review ? "Paid order needs your attention" : "New paid order",
    `${banner}<p style="font-size:12px;color:#665a75;margin:0 0 4px;text-transform:uppercase;letter-spacing:1px;">Order ${ref}</p>
${itemsTable(o)}
<p style="font-size:12px;color:#665a75;margin:20px 0 4px;text-transform:uppercase;letter-spacing:1px;">Customer</p>
<p style="font-size:14px;line-height:1.5;margin:0;">${escapeHtml(o.name)}<br>${escapeHtml(o.phone)}<br>${escapeHtml(o.email)}<br>${escapeHtml(o.address)}, ${escapeHtml(o.city)}</p>
${portal ? `<p style="margin:24px 0 0;font-size:13px;">Manage it in the Merchant Portal → Orders: <a href="${portal}">${escapeHtml(portal)}</a></p>` : ""}`,
  );

  const text = `${review ? "ACTION NEEDED: the customer has paid, but an item sold out at the same moment. Contact them to offer a replacement or a refund.\n\n" : ""}New paid order ${ref}

${itemsText(o)}
Total: ${formatNaira(o.total)}

Customer: ${oneLine(o.name)}
Phone: ${oneLine(o.phone)}
Email: ${oneLine(o.email)}
Address: ${oneLine(o.address)}, ${oneLine(o.city)}
${portal ? `\nManage it in the Merchant Portal (Orders): ${portal}` : ""}`;

  const subject = review
    ? `ACTION NEEDED: paid order ${ref} (${oneLine(o.name)})`
    : `New order ${ref} — ${formatNaira(o.total)} — ${oneLine(o.name)}`;
  return { subject, html, text };
}

// ------------------------------------------------------------------ sending
/**
 * Emails the customer and the merchant about a paid order, each AT MOST ONCE. The database hands out a one-time
 * "claim" per email, so the webhook and the return page confirming together cannot send duplicates. If sending
 * fails, the claim is given back so a later visit retries. This never throws: email problems must never break a payment.
 */
export async function sendOrderEmails(
  reference: string,
  db: RpcClient,
  opts: { mailer?: Mailer; siteUrl?: string } = {},
): Promise<Record<EmailKind, EmailOutcome>> {
  if (!emailConfigured()) return { customer: "not_configured", merchant: "not_configured" };

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || opts.siteUrl || "";
  const from = fromAddress();
  const merchants = merchantRecipients();
  let mailer = opts.mailer;

  async function run(kind: EmailKind): Promise<EmailOutcome> {
    if (kind === "merchant" && merchants.length === 0) return "not_configured";
    try {
      const { data, error } = await db.rpc("claim_order_email", { p_reference: reference, p_kind: kind });
      if (error) {
        console.error(`Email claim failed (is migration 0002 applied?) [${kind}]:`, error.message);
        return "not_configured";
      }
      if (!data) return "already_sent"; // not paid yet, or this email was already sent

      const order = data as OrderEmailData;
      const mail = kind === "customer" ? renderCustomerEmail(order, siteUrl) : renderMerchantEmail(order, siteUrl);
      try {
        mailer ??= createMailer();
        await mailer.sendMail({
          from,
          to: kind === "customer" ? order.email : merchants.join(", "),
          replyTo: kind === "customer" ? merchants[0] : order.email,
          subject: mail.subject,
          text: mail.text,
          html: mail.html,
        });
        return "sent";
      } catch (e) {
        console.error(`Order email failed to send [${kind}]:`, { reference, error: e });
        await db.rpc("release_order_email", { p_reference: reference, p_kind: kind }); // allow a retry later
        return "failed";
      }
    } catch (e) {
      console.error(`Order email step failed [${kind}]:`, e);
      return "failed";
    }
  }

  const [customer, merchant] = await Promise.all([run("customer"), run("merchant")]);
  return { customer, merchant };
}

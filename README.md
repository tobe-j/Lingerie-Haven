# Lingerie Haven Intimates — Next.js + Supabase + Paystack

Next.js (App Router) + React + TypeScript + Tailwind v3. Works in two modes:

| Mode | When | What it does |
|---|---|---|
| **Local demo** | Supabase keys blank | Original behaviour: catalogue and cart in the browser, simulated Paystack, merchant login from `.env.local` |
| **Live** | Supabase (+ Paystack) keys set | Catalogue, stock, merchant login and orders in Supabase; real Paystack payments verified on the server |

## Run locally
```bash
npm install
cp .env.example .env.local
npm run dev          # http://localhost:3000
npm test             # 115+ tests (database rules, payments, emails, rate limiting, pictures, policies)
```

## Go live: Supabase

1. Create a project at supabase.com.
2. **SQL Editor** → run, one at a time and each only once: `supabase/migrations/0001_init.sql`, `0002_orders_emails_ratelimit.sql`, `0003_table_permissions.sql`, `0004_color_variants_and_bulk_products.sql`, then `supabase/seed.sql` (the 22 original products).
   - Already ran 0001 and the seed earlier? Run any missing migrations in order, through **0004**.
   - Seeing "permission denied for table …"? Run **0003** (it only grants each role the access it needs; row-level security still decides who sees what).
   - The original tracked one stock number per product. The seed gives **each size** that same number. Set your real per-size counts in the merchant portal.
3. **Authentication → Users → Add user** (your merchant email + a strong password, tick auto-confirm). Then in SQL Editor:
   ```sql
   insert into admins (user_id) select id from auth.users where email = 'YOUR-EMAIL';
   ```
4. **Project Settings → API**: copy the URL and anon key, and the `service_role` key, into `.env.local`:
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
   The service_role key is a SECRET (server only). Never prefix it with `NEXT_PUBLIC_`.
5. Restart `npm run dev`. The merchant portal now signs in with the Supabase user from step 3. Product images upload to the `product-images` storage bucket.

## Bulk Product Upload (Merchant Portal → Products & Stock)

In Supabase mode, use **Bulk Upload Products** beside **Add New Product**. Download the CSV template or upload a CSV / `.xlsx` file with one row per size and colour variant. The `sku` column maps to the product's unique `slug`; include the same product fields on every row for that SKU. Required columns are `sku`, `name`, `category`, `price_ngn`, `size`, and `stock`. Other template fields are `brand`, `subcategory`, `badge`, `active`, `color`, and `image_filename`.

Select individual JPEG, PNG or WebP images, or a ZIP archive of them. Image basenames should match the SKU (for example `lace-bra.jpg` for `lace-bra`). An optional `image_filename` value can specify a different basename. Review all validation results and create/update actions before importing. A matching SKU updates the existing product; stock is set only for the size/colour variants in the upload, while omitted variants remain unchanged. Failed product saves do not modify that product, and newly uploaded images are removed when their product save fails. The bulk-upload RPC and storage rules require a signed-in merchant; no service-role credential is used in the browser.

## Go live: Paystack
1. Create a Paystack account. Copy your **secret key** (test key first) into `PAYSTACK_SECRET_KEY`.
2. Settings → API Keys & Webhooks → set the **Webhook URL** to `https://YOUR-SITE/api/paystack/webhook`.
3. Set `NEXT_PUBLIC_SITE_URL=https://YOUR-SITE` (used for the return link after payment).
4. Test with Paystack's test cards, then switch to your live key.

How a payment works: the browser sends only product ids, sizes and quantities → the database prices the order and checks stock → Paystack is started for that amount → when Paystack confirms (checked directly with Paystack, not trusted from the browser), the order is marked paid and stock is deducted once. The customer's return page also confirms with Paystack, so it works on localhost without the webhook; the webhook covers customers who close the tab early.

Order statuses (see the `orders` table in Supabase → Table Editor):
`pending`, `paid`, `paid_needs_review` (paid but the last unit sold out at the same moment: refund or restock), `payment_mismatch` (amount/currency differs: investigate), `failed`.

## Orders screen (Merchant Portal → Orders)
Shows every order with its customer, items, total and payment status. Tabs: **To process**, **Needs attention**, **Sent out**, **Unpaid**, **All**. Click an order for the address, phone, email and a one-tap WhatsApp link to the customer. Use the **Delivery** menu (New → Processing → Dispatched → Delivered / Cancelled) to track it. Only paid orders can be moved along.

**Needs attention** means money is involved and you must act:
- *Paid — needs action*: the customer paid but the last unit sold to someone else at the same moment. Offer a replacement, or refund them in your Paystack dashboard.
- *Payment mismatch*: the amount or currency received did not match the order. Check it in Paystack before sending anything.

## Order emails
Two emails go out **once** per paid order: a confirmation to the customer (items, total, delivery details, a private link to their order page) and a "new order" alert to you. They are optional and turn on when you add mail settings to `.env.local` / your hosting dashboard:

```
SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM, ORDER_NOTIFY_EMAIL
```
Any SMTP provider works. Quickest start with a Gmail account: turn on 2-step verification, create an **App password** (Google Account → Security), then use `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_USER=your Gmail address`, `SMTP_PASS=the app password`, `EMAIL_FROM=your Gmail address`, `ORDER_NOTIFY_EMAIL=where you want alerts`. Gmail limits daily sending, so for a busy shop move to a transactional provider (Brevo, Zoho, Resend and others offer SMTP; follow their current setup guide and verify your sending address or domain).

Emails can never be sent twice (the database hands out each one only once) and a mail problem can never block a payment. If sending fails, it is retried the next time the customer opens their order page. Check your host's logs if emails don't arrive.

## Rate limiting
`/api/checkout` is limited to 30 requests per IP and 6 per email address per 10 minutes. Counters live in the database, so the limit holds across all server instances, and IPs/emails are stored only as one-way hashes. Over the limit, shoppers see "Too many attempts" and can use WhatsApp instead. If you ever put a proxy in front of the site, make sure it forwards the real client IP (`x-forwarded-for`).

## Placeholder pictures
Every category and subcategory has its own branded illustration in `public/placeholders/` (a bra for Lingerie → Bras, a bikini for Swimwear, perfume bottle for Bath and Body → Perfumes, and so on; 38 pictures plus a generic one). They are used:
- for the 22 original products and the home-page category tiles;
- for any new product added **without** a photo (it gets the picture for its category/subcategory);
- whenever a product's photo fails to load.

A real photo always wins: upload one in the Merchant Portal and it replaces the illustration for that product.

Change a picture: edit its drawing in `scripts/generate-placeholders.mjs`, then run `node scripts/generate-placeholders.mjs`. Adding a new category or subcategory? Add it to the list in that script too, and run it. (`npm test` fails if a category or subcategory has no picture.)

Already seeded your database with the original 22 products? Run `supabase/optional/use-placeholder-images.sql` once to switch them from the old stock-photo links to the matching illustrations. It leaves photos you uploaded yourself alone.

The homepage hero uses its own lingerie photo. The store-location section uses a branded address panel instead of a stock interior image.

## Policy pages and FAQ
The footer's **Policies & Help** column links to: Return Policy, Exchange Policy, Delivery Policy, Frequently Asked Questions and Privacy Policy (`/policies/returns`, `/policies/exchanges`, `/policies/delivery`, `/faq`, `/policies/privacy`). The checkout form also links to the delivery, return and privacy policies.

These are **drafts written from common practice for an intimate-wear shop, not legal advice**. Before launch, the business should read every page, change anything that is not how it really works, and have the Privacy Policy reviewed by a Nigerian lawyer.
- **The business rules** (7-day return and exchange windows, 48-hour fault reporting, refund time, delivery times, address, delivery-fee wording) live in one file: `lib/policyConfig.ts`. Change a number there and every page updates.
- **The wording** is in `lib/policies.ts` (policies) and `lib/faq.ts` (FAQ). The footer links are in `lib/policyLinks.ts`.
- **Contact details:** WhatsApp contact links currently use the non-routable placeholder `2340000000000`. Set `NEXT_PUBLIC_WHATSAPP_NUMBER` to the store's real number (digits with country code, e.g. `2348012345678`) before launch. Set `NEXT_PUBLIC_CONTACT_EMAIL` to show an email address on the policy pages.

## Silk decoration
The satin drape is intentionally absent from the homepage. It remains on category banners, policy pages, the FAQ and the order page. It is decorative, hidden from screen readers and ignores pointer input.
- Use it on a new page: make the section `relative isolate overflow-hidden` and add `<SilkCorner />` (`size`: `hero`, `page` or `banner`; `layer`: `front` hangs over a picture, `back` stays behind content).
- Remove it from a page by deleting its `<SilkCorner ... />` line.
- Change the artwork: edit `scripts/generate-silk.mjs`, then run `node scripts/generate-silk.mjs`.

## Phone layout
The home page is kept short on phones (about 6 screens instead of 22): products show two per row with compact cards and a full-width Add to Cart button, only the first 8 products show until the shopper taps "Show all", the hero picture is a short banner, and the sizing, store and footer sections are tightened. All of this is done with small-screen-only classes (`max-sm:`, `sm:`), so tablets and desktops look as before. To show more products before the button, change `PHONE_VISIBLE` in `components/Catalog.tsx`.

## Security notes
- Row-level security is on for every table. Shoppers can only read live products. Only users in `admins` can change the catalogue. Orders can only be created/updated by the server functions (the browser cannot call them).
- Prices never come from the browser.
- Rotate keys if they are ever exposed, and never send `.env.local` to anyone.

## Not built yet
- Refund buttons (refund from your Paystack dashboard for now), delivery fees, discount codes, customer accounts.
- A real-Supabase / real-Paystack / real-mail-server run is not part of the automated tests (they use a real Postgres engine for the SQL and simulated services for the app wiring). Do a test-mode payment and a test email yourself before going live.

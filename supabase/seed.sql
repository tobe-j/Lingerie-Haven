-- Seed: the 22 products from the original storefront, exactly as they were.
-- NOTE: the original tracked ONE stock number per product. Each size below starts with that same number,
-- which keeps the old per-line purchase limit. Replace with your real per-size counts in the merchant portal.
with data as (
  select * from jsonb_to_recordset($seed$[
 {
  "slug": "noir-silk-balconette-bra",
  "name": "Noir Silk Balconette Bra",
  "category": "Lingerie",
  "subcategory": "Bras",
  "price": 42500,
  "stock": 14,
  "badge": "Bestseller",
  "sizes": [
   "32B",
   "34B",
   "34C",
   "36C",
   "36D"
  ],
  "image": null
 },
 {
  "slug": "bordeaux-lace-bra-set",
  "name": "Bordeaux Lace 2-Piece Bra Set",
  "category": "Lingerie",
  "subcategory": "Bra sets",
  "price": 58000,
  "stock": 9,
  "badge": "New Season",
  "sizes": [
   "32C",
   "34C",
   "34D",
   "36D"
  ],
  "image": null
 },
 {
  "slug": "amethyst-sheer-lace-baby-doll",
  "name": "Amethyst Sheer Lace Baby Doll",
  "category": "Lingerie",
  "subcategory": "Baby dolls",
  "price": 48500,
  "stock": 11,
  "badge": "Signature",
  "sizes": [
   "S",
   "M",
   "L",
   "XL"
  ],
  "image": null
 },
 {
  "slug": "champagne-lace-high-waist-panties",
  "name": "Champagne High-Waist Panties",
  "category": "Lingerie",
  "subcategory": "Panties",
  "price": 18000,
  "stock": 22,
  "badge": "Pure Silk",
  "sizes": [
   "S",
   "M",
   "L",
   "XL"
  ],
  "image": null
 },
 {
  "slug": "seamless-silk-panty-set",
  "name": "Seamless Silk 3-Pack Panty Set",
  "category": "Lingerie",
  "subcategory": "Panty sets",
  "price": 26500,
  "stock": 18,
  "badge": "3-Piece Set",
  "sizes": [
   "XS",
   "S",
   "M",
   "L"
  ],
  "image": null
 },
 {
  "slug": "french-seam-lace-top-hosiery",
  "name": "French Seam Lace-Top Stockings",
  "category": "Lingerie",
  "subcategory": "Hosiery",
  "price": 16500,
  "stock": 25,
  "badge": "Hosiery",
  "sizes": [
   "S",
   "M",
   "L"
  ],
  "image": null
 },
 {
  "slug": "velvet-boudoir-dress-up-corset",
  "name": "Velvet Boudoir Dress-Up Corset",
  "category": "Lingerie",
  "subcategory": "Dress ups",
  "price": 62000,
  "stock": 7,
  "badge": "Limited",
  "sizes": [
   "S",
   "M",
   "L"
  ],
  "image": null
 },
 {
  "slug": "sculpting-seamless-bodysuit-shaper",
  "name": "Seamless High-Compression Bodysuit",
  "category": "Shapewear",
  "subcategory": "",
  "price": 39000,
  "stock": 16,
  "badge": "Core Sculpt",
  "sizes": [
   "S",
   "M",
   "L",
   "XL",
   "XXL"
  ],
  "image": null
 },
 {
  "slug": "ivory-couture-bridal-slip",
  "name": "Ivory Bridal Slip Nightdress",
  "category": "Nightwear",
  "subcategory": "",
  "price": 64000,
  "stock": 8,
  "badge": "Bridal Suite",
  "sizes": [
   "XS",
   "S",
   "M",
   "L"
  ],
  "image": null
 },
 {
  "slug": "noir-silk-camisole-tap-shorts-set",
  "name": "Noir Silk Sleep Cami Set",
  "category": "Nightwear",
  "subcategory": "",
  "price": 52000,
  "stock": 15,
  "badge": "Bestseller",
  "sizes": [
   "S",
   "M",
   "L",
   "XL"
  ],
  "image": null
 },
 {
  "slug": "plum-cutout-resort-one-piece",
  "name": "Royal Plum Cutout One-Piece Swimsuit",
  "category": "Swimwear",
  "subcategory": "",
  "price": 49500,
  "stock": 10,
  "badge": "Resort Edit",
  "sizes": [
   "XS",
   "S",
   "M",
   "L",
   "XL"
  ],
  "image": null
 },
 {
  "slug": "mens-modal-trunks-boxers-pack",
  "name": "Luxury Modal Boxers (3-Pack)",
  "category": "Men’s wear",
  "subcategory": "Boxers",
  "price": 28000,
  "stock": 20,
  "badge": "Comfort Fit",
  "sizes": [
   "M",
   "L",
   "XL",
   "XXL"
  ],
  "image": null
 },
 {
  "slug": "mens-satin-pyjamas-lounge-set",
  "name": "Men’s Tailored Satin Pyjamas",
  "category": "Men’s wear",
  "subcategory": "Pyjamas",
  "price": 65000,
  "stock": 9,
  "badge": "Executive",
  "sizes": [
   "M",
   "L",
   "XL",
   "XXL"
  ],
  "image": null
 },
 {
  "slug": "mens-plush-velour-lounge-robe",
  "name": "Men’s Plush Lounge Robe",
  "category": "Men’s wear",
  "subcategory": "Robes",
  "price": 75000,
  "stock": 6,
  "badge": "Luxury",
  "sizes": [
   "One Size"
  ],
  "image": null
 },
 {
  "slug": "velvet-orchid-eau-de-parfum",
  "name": "Velvet Orchid Signature Perfume",
  "category": "Bath and Body",
  "subcategory": "Perfumes",
  "price": 55000,
  "stock": 15,
  "badge": "Eau de Parfum",
  "sizes": [
   "100ml"
  ],
  "image": null
 },
 {
  "slug": "golden-shimmer-botanical-body-oil",
  "name": "Golden Shimmer Botanical Body Oil",
  "category": "Bath and Body",
  "subcategory": "Body oils",
  "price": 24000,
  "stock": 19,
  "badge": "Glow Formula",
  "sizes": [
   "200ml"
  ],
  "image": null
 },
 {
  "slug": "rose-sugar-exfoliating-body-scrub",
  "name": "Damask Rose Sugar Body Scrub",
  "category": "Bath and Body",
  "subcategory": "Body scrubs",
  "price": 21500,
  "stock": 14,
  "badge": "Spa Care",
  "sizes": [
   "250ml"
  ],
  "image": null
 },
 {
  "slug": "girls-pastel-cotton-nightwear-set",
  "name": "Girls Pastel Satin Nightwear",
  "category": "Kids wear",
  "subcategory": "Girls nightwear",
  "price": 22000,
  "stock": 14,
  "badge": "Girls",
  "sizes": [
   "4-5Y",
   "6-7Y",
   "8-9Y",
   "10-12Y"
  ],
  "image": null
 },
 {
  "slug": "boys-cotton-pyjamas-sleep-set",
  "name": "Boys Soft Cotton Pyjamas",
  "category": "Kids wear",
  "subcategory": "Boys pyjamas",
  "price": 21000,
  "stock": 16,
  "badge": "Boys",
  "sizes": [
   "4-5Y",
   "6-7Y",
   "8-9Y",
   "10-12Y"
  ],
  "image": null
 },
 {
  "slug": "signature-purple-canvas-tote-bag",
  "name": "Signature LH Canvas Tote Bag",
  "category": "Accessories",
  "subcategory": "Tote bags",
  "price": 25000,
  "stock": 17,
  "badge": "Everyday",
  "sizes": [
   "Large"
  ],
  "image": null
 },
 {
  "slug": "quilted-satin-makeup-bag",
  "name": "Quilted Satin Vanity Makeup Bag",
  "category": "Accessories",
  "subcategory": "Makeup bags",
  "price": 16000,
  "stock": 21,
  "badge": "Travel",
  "sizes": [
   "Standard"
  ],
  "image": null
 },
 {
  "slug": "art-of-confidence-coffee-table-book",
  "name": "The Art of Confidence — Hardcover Book",
  "category": "Accessories",
  "subcategory": "Books",
  "price": 19500,
  "stock": 12,
  "badge": "Curated Read",
  "sizes": [
   "One Size"
  ],
  "image": null
 }
]$seed$::jsonb)
    as x(slug text, name text, category text, subcategory text, price int, stock int, badge text, sizes jsonb, image text)
), ins as (
  insert into public.products (slug, name, category, subcategory, price_ngn, badge, image_url)
  select slug, name, category, subcategory, price, nullif(badge, ''), image from data
  on conflict (slug) do nothing
  returning id, slug
)
insert into public.product_variants (product_id, size, stock)
select ins.id, s.size, d.stock
  from ins join data d using (slug)
  cross join lateral jsonb_array_elements_text(d.sizes) as s(size)
on conflict do nothing;

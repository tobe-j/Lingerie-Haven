import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

// Minimal stand-ins for what Supabase provides (roles, auth schema, storage tables).
const SUPABASE_SHIM = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean);
  create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;
  grant usage on schema public, auth, storage to anon, authenticated, service_role;
  -- NOTE: deliberately NO automatic table grants for anon/authenticated: some Supabase projects work this way, and
  -- tests must not depend on grants that migration 0003 is responsible for.
  grant all on all tables in schema public to service_role;
  alter default privileges in schema public grant all on tables to service_role;
  grant all on all tables in schema storage to anon, authenticated, service_role;
  grant select on auth.users to anon, authenticated, service_role;
`;

let db: PGlite;
const ADMIN = "11111111-1111-1111-1111-111111111111";
const SHOPPER = "22222222-2222-2222-2222-222222222222";

async function as<T>(role: string, sub: string | null, fn: () => Promise<T>): Promise<T> {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${sub ?? ""}', false); set role ${role};`);
  try {
    return await fn();
  } finally {
    await db.exec("reset role");
  }
}

let n = 0;
/** Creates an isolated product with the given size → stock map and returns its id. */
async function product(stock: Record<string, number>, price = 10000, active = true): Promise<string> {
  const slug = `t-${++n}-${Math.random().toString(36).slice(2, 7)}`;
  const { rows } = await db.query<{ id: string }>(
    "insert into products (slug, name, category, price_ngn, active) values ($1, $2, 'Lingerie', $3, $4) returning id",
    [slug, `Test ${slug}`, price, active],
  );
  for (const [size, s] of Object.entries(stock)) {
    await db.query("insert into product_variants (product_id, size, stock) values ($1, $2, $3)", [rows[0].id, size, s]);
  }
  return rows[0].id;
}
const stockOf = async (pid: string, size: string) =>
  (await db.query<{ stock: number }>("select stock from product_variants where product_id=$1 and size=$2", [pid, size]))
    .rows[0].stock;

const createOrder = (items: unknown[]) =>
  db.query<{ o_id: string; o_reference: string; o_token: string; o_total: number }>(
    "select * from create_order('a@b.ng','Ada','08012345678','1 Aba Rd','Port Harcourt',$1::jsonb)",
    [JSON.stringify(items)],
  );
const asServer = <T>(fn: () => Promise<T>) => as("service_role", null, fn);
const pay = (ref: string, kobo: number, cur = "NGN") =>
  asServer(
    async () => (await db.query<{ s: string }>("select mark_order_paid($1,$2,$3) as s", [ref, kobo, cur])).rows[0].s,
  );

const beforeGrants: Record<string, string> = {};

beforeAll(async () => {
  db = new PGlite();
  await db.exec(SUPABASE_SHIM);
  await db.exec(read("../supabase/migrations/0001_init.sql"));
  await db.exec(read("../supabase/migrations/0002_orders_emails_ratelimit.sql"));
  await db.query("insert into auth.users (id, email) values ($1,'admin@x.ng'), ($2,'shopper@x.ng')", [ADMIN, SHOPPER]);
  await db.query("insert into admins (user_id) values ($1)", [ADMIN]);

  // Reproduce what a project WITHOUT table grants does, before applying 0003.
  for (const [name, role, sql] of [
    ["merchantOrders", "authenticated", "select count(*) from orders"],
    ["shopperProducts", "anon", "select count(*) from products"],
    ["merchantProducts", "authenticated", "select count(*) from products"],
  ] as const) {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${ADMIN}', false); set role ${role};`);
    try {
      await db.query(sql);
      beforeGrants[name] = "ok";
    } catch (e) {
      beforeGrants[name] = String((e as Error).message);
    }
    await db.exec("reset role");
  }

  await db.exec(read("../supabase/migrations/0003_table_permissions.sql"));
  await db.exec(read("../supabase/migrations/0004_color_variants_and_bulk_products.sql"));
  await db.exec(read("../supabase/seed.sql"));
});

/** Either way is "no access": the database refuses outright, or row-level security returns nothing. */
async function noAccess(run: Promise<{ rows: unknown[] }>) {
  try {
    expect((await run).rows).toHaveLength(0);
  } catch (e) {
    expect(String((e as Error).message ?? e)).toMatch(/permission denied/);
  }
}

describe("seed", () => {
  it("loads all 22 original products with their sizes", async () => {
    const p = await db.query<{ c: number }>("select count(*)::int c from products where slug not like 't-%'");
    expect(p.rows[0].c).toBe(22);
    const v = await db.query<{ c: number }>(
      "select count(*)::int c from product_variants v join products p on p.id=v.product_id where p.slug not like 't-%'",
    );
    expect(v.rows[0].c).toBeGreaterThan(22);
  });

  describe("0004: colour variants and product imports", () => {
    it("creates and updates products by slug while setting provided variant stock and preserving omitted variants", async () => {
      const input = {
        slug: "bulk-import-color-test",
        name: "Bulk Import Test",
        brand: "LH",
        category: "Lingerie",
        subcategory: "Bras",
        price_ngn: 30000,
        badge: "New",
        active: true,
        variants: [
          { size: "34B", color: "black", stock: 5 },
          { size: "34B", color: "ivory", stock: 3 },
          { size: "36B", color: "black", stock: 2 },
        ],
      };
      const created = await as("authenticated", ADMIN, () =>
        db.query<{ id: string }>("select admin_upsert_product($1::jsonb) as id", [JSON.stringify(input)]),
      );
      const productId = created.rows[0].id;
      const updated = await as("authenticated", ADMIN, () =>
        db.query<{ id: string }>("select admin_upsert_product($1::jsonb) as id", [
          JSON.stringify({
            ...input,
            name: "Updated Bulk Import Test",
            price_ngn: 35000,
            variants: [{ size: "34B", color: "black", stock: 7 }],
          }),
        ]),
      );
      expect(updated.rows[0].id).toBe(productId);
      const productRow = await db.query<{ name: string; price_ngn: number }>(
        "select name, price_ngn from products where id=$1",
        [productId],
      );
      expect(productRow.rows[0]).toEqual({ name: "Updated Bulk Import Test", price_ngn: 35000 });
      const variants = await db.query<{ size: string; color: string; stock: number }>(
        "select size, color, stock from product_variants where product_id=$1 order by size, color",
        [productId],
      );
      expect(variants.rows).toEqual([
        { size: "34B", color: "black", stock: 7 },
        { size: "34B", color: "ivory", stock: 3 },
        { size: "36B", color: "black", stock: 2 },
      ]);
    });

    it("rolls back a product update when any variant in that product is invalid", async () => {
      const pid = await product({ M: 4 }, 15000);
      const { rows } = await db.query<{ slug: string }>("select slug from products where id=$1", [pid]);
      await expect(
        as("authenticated", ADMIN, () =>
          db.query("select admin_upsert_product($1::jsonb)", [
            JSON.stringify({
              slug: rows[0].slug,
              name: "Must Roll Back",
              category: "Lingerie",
              price_ngn: 50000,
              variants: [{ size: "M", color: "", stock: -1 }],
            }),
          ]),
        ),
      ).rejects.toThrow(/INVALID_STOCK/);
      const after = await db.query<{ name: string; price_ngn: number }>(
        "select name, price_ngn from products where id=$1",
        [pid],
      );
      expect(after.rows[0]).toEqual({ name: `Test ${rows[0].slug}`, price_ngn: 15000 });
      expect(await stockOf(pid, "M")).toBe(4);
    });

    it("blocks non-admin product upserts and adjusts stock only for the selected colour", async () => {
      await expect(
        as("authenticated", SHOPPER, () =>
          db.query("select admin_upsert_product($1::jsonb)", [
            JSON.stringify({ slug: "forbidden", variants: [{ size: "M", stock: 1 }] }),
          ]),
        ),
      ).rejects.toThrow(/FORBIDDEN/);
      const pid = await product({ M: 4 });
      await db.query("insert into product_variants (product_id,size,color,stock) values ($1,'M','black',6)", [pid]);
      const updated = await as("authenticated", ADMIN, () =>
        db.query<{ stock: number }>("select admin_adjust_variant_stock($1,'M','black',2) as stock", [pid]),
      );
      expect(updated.rows[0].stock).toBe(8);
      expect(await stockOf(pid, "M")).toBe(4);
    });

    it("snapshots colour on the order line and enforces stock for that exact variant", async () => {
      const pid = await product({});
      await db.query(
        "insert into product_variants (product_id,size,color,stock) values ($1,'M','black',2),($1,'M','ivory',5)",
        [pid],
      );
      const { rows } = await asServer(() =>
        createOrder([{ product_id: pid, size: "M", color: "black", qty: 2 }]),
      );
      const item = await db.query<{ color: string; qty: number }>(
        "select color, qty from order_items where order_id=$1",
        [rows[0].o_id],
      );
      expect(item.rows[0]).toEqual({ color: "black", qty: 2 });
      await expect(asServer(() => createOrder([{ product_id: pid, size: "M", color: "black", qty: 3 }]))).rejects.toThrow(
        /INSUFFICIENT_STOCK/,
      );
      const otherColor = await asServer(() =>
        createOrder([{ product_id: pid, size: "M", color: "ivory", qty: 1 }]),
      );
      expect(otherColor.rows[0].o_total).toBe(10000);
    });
  });
});

describe("create_order (server-side validation)", () => {
  it("prices the order from the database and snapshots the items; stock is untouched until paid", async () => {
    const pid = await product({ "32B": 5, "34C": 5 }, 25000);
    const { rows } = await asServer(() =>
      createOrder([{ product_id: pid, size: "32B", qty: 2, price: 1 /* client price must be ignored */ }]),
    );
    expect(rows[0].o_total).toBe(50000);
    expect(rows[0].o_reference).toMatch(/^LH-[a-f0-9]{32}$/);
    const items = await db.query<{ unit_price_ngn: number; size: string; qty: number; product_name: string }>(
      "select * from order_items where order_id=$1",
      [rows[0].o_id],
    );
    expect(items.rows).toHaveLength(1);
    expect(items.rows[0]).toMatchObject({ unit_price_ngn: 25000, size: "32B", qty: 2 });
    expect(await stockOf(pid, "32B")).toBe(5);
  });

  it("rejects a size that does not exist for the product", async () => {
    const pid = await product({ "32B": 5 });
    await expect(asServer(() => createOrder([{ product_id: pid, size: "40HH", qty: 1 }]))).rejects.toThrow(
      /INVALID_ITEM/,
    );
  });

  it("rejects an unknown product and an inactive product", async () => {
    const dead = await product({ M: 5 }, 10000, false);
    await expect(asServer(() => createOrder([{ product_id: dead, size: "M", qty: 1 }]))).rejects.toThrow(
      /INVALID_ITEM/,
    );
    await expect(
      asServer(() => createOrder([{ product_id: "99999999-9999-9999-9999-999999999999", size: "M", qty: 1 }])),
    ).rejects.toThrow(/INVALID_ITEM/);
  });

  it("rejects bad quantities and empty carts", async () => {
    const pid = await product({ M: 50 });
    for (const qty of [0, -1, 21, "2", null]) {
      await expect(asServer(() => createOrder([{ product_id: pid, size: "M", qty }]))).rejects.toThrow(
        /INVALID_QUANTITY/,
      );
    }
    await expect(asServer(() => createOrder([]))).rejects.toThrow(/EMPTY_CART/);
  });

  it("rejects more than is in stock, including duplicate lines that add up", async () => {
    const pid = await product({ M: 3 });
    await expect(asServer(() => createOrder([{ product_id: pid, size: "M", qty: 4 }]))).rejects.toThrow(
      /INSUFFICIENT_STOCK/,
    );
    await expect(
      asServer(() =>
        createOrder([
          { product_id: pid, size: "M", qty: 2 },
          { product_id: pid, size: "M", qty: 2 },
        ]),
      ),
    ).rejects.toThrow(/INSUFFICIENT_STOCK/);
  });

  it("leaves no half-created order behind when it fails", async () => {
    const before = (await db.query<{ c: number }>("select count(*)::int c from orders")).rows[0].c;
    const pid = await product({ M: 1 });
    await expect(asServer(() => createOrder([{ product_id: pid, size: "M", qty: 5 }]))).rejects.toThrow();
    const after = (await db.query<{ c: number }>("select count(*)::int c from orders")).rows[0].c;
    expect(after).toBe(before);
  });
});

describe("mark_order_paid (after Paystack confirms)", () => {
  it("marks paid and deducts exactly the purchased quantity", async () => {
    const pid = await product({ "34C": 5 }, 20000);
    const o = (await asServer(() => createOrder([{ product_id: pid, size: "34C", qty: 2 }]))).rows[0];
    expect(await pay(o.o_reference, 4000000)).toBe("paid");
    expect(await stockOf(pid, "34C")).toBe(3);
  });

  it("is idempotent: a repeated webhook never deducts stock twice", async () => {
    const pid = await product({ M: 5 });
    const o = (await asServer(() => createOrder([{ product_id: pid, size: "M", qty: 2 }]))).rows[0];
    await pay(o.o_reference, o.o_total * 100);
    expect(await pay(o.o_reference, o.o_total * 100)).toBe("paid");
    expect(await pay(o.o_reference, o.o_total * 100)).toBe("paid");
    expect(await stockOf(pid, "M")).toBe(3);
  });

  it("flags a wrong amount and does not deduct stock", async () => {
    const pid = await product({ M: 5 }, 10000);
    const o = (await asServer(() => createOrder([{ product_id: pid, size: "M", qty: 1 }]))).rows[0];
    expect(await pay(o.o_reference, 100)).toBe("payment_mismatch");
    expect(await stockOf(pid, "M")).toBe(5);
    const st = await db.query<{ status: string }>("select status from orders where id=$1", [o.o_id]);
    expect(st.rows[0].status).toBe("payment_mismatch");
  });

  it("flags a wrong currency", async () => {
    const pid = await product({ M: 5 }, 10000);
    const o = (await asServer(() => createOrder([{ product_id: pid, size: "M", qty: 1 }]))).rows[0];
    expect(await pay(o.o_reference, 1000000, "USD")).toBe("payment_mismatch");
    expect(await stockOf(pid, "M")).toBe(5);
  });

  it("marks failed orders without deducting stock", async () => {
    const pid = await product({ M: 5 }, 10000);
    const o = (await asServer(() => createOrder([{ product_id: pid, size: "M", qty: 1 }]))).rows[0];
    await asServer(() => db.query("select mark_order_failed($1)", [o.o_reference]));

    const status = await db.query<{ status: string }>("select status from orders where id=$1", [o.o_id]);
    expect(status.rows[0].status).toBe("failed");
    expect(await stockOf(pid, "M")).toBe(5);
  });

  it("handles two shoppers paying for the last unit: second is flagged for refund, stock never goes negative", async () => {
    const pid = await product({ M: 1 }, 10000);
    const a = (await asServer(() => createOrder([{ product_id: pid, size: "M", qty: 1 }]))).rows[0];
    const b = (await asServer(() => createOrder([{ product_id: pid, size: "M", qty: 1 }]))).rows[0];
    expect(await pay(a.o_reference, 1000000)).toBe("paid");
    expect(await pay(b.o_reference, 1000000)).toBe("paid_needs_review");
    expect(await stockOf(pid, "M")).toBe(0);
  });

  it("rolls back partial deductions when one line of a multi-item order conflicts", async () => {
    const p1 = await product({ M: 5 }, 10000);
    const p2 = await product({ M: 1 }, 10000);
    const big = (
      await asServer(() =>
        createOrder([
          { product_id: p1, size: "M", qty: 2 },
          { product_id: p2, size: "M", qty: 1 },
        ]),
      )
    ).rows[0];
    const small = (await asServer(() => createOrder([{ product_id: p2, size: "M", qty: 1 }]))).rows[0];
    await pay(small.o_reference, 1000000); // takes the last p2
    expect(await pay(big.o_reference, 3000000)).toBe("paid_needs_review");
    expect(await stockOf(p1, "M")).toBe(5); // p1 deduction rolled back
  });

  it("returns not_found for an unknown reference", async () => {
    expect(await pay("LH-doesnotexist", 100)).toBe("not_found");
  });
});

describe("row level security", () => {
  it("shoppers (anon) can read live products and variants but not inactive ones", async () => {
    const live = await product({ M: 2 });
    const dead = await product({ M: 2 }, 10000, false);
    await as("anon", null, async () => {
      const p = await db.query<{ id: string }>("select id from products where id = any($1::uuid[])", [[live, dead]]);
      expect(p.rows.map((r) => r.id)).toEqual([live]);
      const v = await db.query("select 1 from product_variants where product_id = $1", [dead]);
      expect(v.rows).toHaveLength(0);
    });
  });

  it("shoppers cannot write products, variants or stock", async () => {
    const pid = await product({ M: 2 });
    await as("anon", null, async () => {
      await expect(
        db.query("insert into products (slug,name,category,price_ngn) values ('x','x','x',1)"),
      ).rejects.toThrow();
      await noAccess(db.query("update product_variants set stock = 999 where product_id = $1 returning 1", [pid]));
      await noAccess(db.query("delete from products where id = $1 returning 1", [pid]));
    });
    expect(await stockOf(pid, "M")).toBe(2);
  });

  it("signed-in non-merchants are treated like shoppers", async () => {
    await as("authenticated", SHOPPER, async () => {
      await expect(
        db.query("insert into products (slug,name,category,price_ngn) values ('y','y','y',1)"),
      ).rejects.toThrow();
      await expect(
        db.query("select admin_adjust_stock($1, 'M', 5)", ["99999999-9999-9999-9999-999999999999"]),
      ).rejects.toThrow(/FORBIDDEN/);
    });
  });

  it("shoppers cannot read or create orders, or call the order functions directly", async () => {
    const pid = await product({ M: 2 });
    const o = (await asServer(() => createOrder([{ product_id: pid, size: "M", qty: 1 }]))).rows[0];
    for (const role of ["anon", "authenticated"]) {
      await as(role, SHOPPER, async () => {
        await noAccess(db.query("select * from orders"));
        await noAccess(db.query("select * from order_items"));
        await expect(
          db.query(
            "insert into orders (email,customer_name,phone,address,city,total_ngn) values ('a','a','a','a','a',1)",
          ),
        ).rejects.toThrow();
        await expect(db.query("select * from create_order('a@b.ng','A','1','a','c','[]'::jsonb)")).rejects.toThrow(
          /permission denied/,
        );
        await expect(db.query("select mark_order_paid($1, 1, 'NGN')", [o.o_reference])).rejects.toThrow(
          /permission denied/,
        );
      });
    }
  });

  it("a merchant can manage the catalogue, adjust stock per size and read orders", async () => {
    const pid = await product({ "32B": 2 });
    await as("authenticated", ADMIN, async () => {
      const ins = await db.query<{ id: string }>(
        "insert into products (slug,name,category,price_ngn) values ('adm-new','New','Lingerie',5000) returning id",
      );
      expect(ins.rows).toHaveLength(1);
      const r = await db.query<{ s: number }>("select admin_adjust_stock($1,'32B',5) as s", [pid]);
      expect(r.rows[0].s).toBe(7);
      const floor = await db.query<{ s: number }>("select admin_adjust_stock($1,'32B',-100) as s", [pid]);
      expect(floor.rows[0].s).toBe(0);
      const orders = await db.query("select * from orders");
      expect(orders.rows.length).toBeGreaterThan(0);
    });
  });
});

describe("0002: delivery progress", () => {
  it("orders start as 'new'; a merchant can move them along; shoppers and non-merchants cannot", async () => {
    const pid = await product({ M: 5 });
    const o = (await asServer(() => createOrder([{ product_id: pid, size: "M", qty: 1 }]))).rows[0];
    const fulfilment = async () =>
      (await db.query<{ fulfilment: string }>("select fulfilment from orders where id=$1", [o.o_id])).rows[0]
        .fulfilment;
    expect(await fulfilment()).toBe("new");

    await as("authenticated", ADMIN, async () => {
      await db.query("select admin_set_fulfilment($1, 'dispatched')", [o.o_id]);
      await expect(db.query("select admin_set_fulfilment($1, 'teleported')", [o.o_id])).rejects.toThrow(
        /INVALID_STATUS/,
      );
    });
    expect(await fulfilment()).toBe("dispatched");

    await as("authenticated", SHOPPER, async () => {
      await expect(db.query("select admin_set_fulfilment($1, 'delivered')", [o.o_id])).rejects.toThrow(/FORBIDDEN/);
    });
    await as("anon", null, async () => {
      await expect(db.query("select admin_set_fulfilment($1, 'delivered')", [o.o_id])).rejects.toThrow(
        /permission denied/,
      );
    });
    expect(await fulfilment()).toBe("dispatched");
  });

  it("a merchant cannot edit orders directly (only through the function)", async () => {
    const pid = await product({ M: 5 });
    const o = (await asServer(() => createOrder([{ product_id: pid, size: "M", qty: 1 }]))).rows[0];
    await as("authenticated", ADMIN, async () => {
      await noAccess(db.query("update orders set total_ngn = 1 where id = $1 returning 1", [o.o_id]));
    });
  });
});

describe("0002: order emails are sent once each", () => {
  type Claim = {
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
    items: { name: string; size: string; qty: number; price: number }[];
  } | null;
  const claim = (ref: string, kind: string) =>
    asServer(async () => (await db.query<{ r: Claim }>("select claim_order_email($1,$2) as r", [ref, kind])).rows[0].r);
  const release = (ref: string, kind: string) =>
    asServer(() => db.query("select release_order_email($1,$2)", [ref, kind]));

  it("returns nothing for an unpaid order", async () => {
    const pid = await product({ M: 5 });
    const o = (await asServer(() => createOrder([{ product_id: pid, size: "M", qty: 1 }]))).rows[0];
    expect(await claim(o.o_reference, "customer")).toBeNull();
    expect(await claim(o.o_reference, "merchant")).toBeNull();
  });

  it("gives the order details to the first caller only", async () => {
    const pid = await product({ M: 5 }, 12000);
    const o = (await asServer(() => createOrder([{ product_id: pid, size: "M", qty: 2 }]))).rows[0];
    await pay(o.o_reference, o.o_total * 100);
    const first = await claim(o.o_reference, "customer");
    expect(first).toMatchObject({
      id: o.o_id,
      token: o.o_token,
      name: "Ada",
      email: "a@b.ng",
      total: 24000,
      status: "paid",
      city: "Port Harcourt",
    });
    expect(first?.items).toEqual([expect.objectContaining({ size: "M", qty: 2, price: 12000 })]);
    expect(await claim(o.o_reference, "customer")).toBeNull();
    expect(await claim(o.o_reference, "customer")).toBeNull();
  });

  it("customer and merchant emails are tracked separately", async () => {
    const pid = await product({ M: 5 });
    const o = (await asServer(() => createOrder([{ product_id: pid, size: "M", qty: 1 }]))).rows[0];
    await pay(o.o_reference, o.o_total * 100);
    expect(await claim(o.o_reference, "customer")).not.toBeNull();
    expect(await claim(o.o_reference, "merchant")).not.toBeNull(); // not blocked by the customer claim
    expect(await claim(o.o_reference, "merchant")).toBeNull();
  });

  it("a released claim can be retried (failed send), and only that kind is released", async () => {
    const pid = await product({ M: 5 });
    const o = (await asServer(() => createOrder([{ product_id: pid, size: "M", qty: 1 }]))).rows[0];
    await pay(o.o_reference, o.o_total * 100);
    await claim(o.o_reference, "customer");
    await claim(o.o_reference, "merchant");
    await release(o.o_reference, "customer");
    expect(await claim(o.o_reference, "customer")).not.toBeNull();
    expect(await claim(o.o_reference, "merchant")).toBeNull();
  });

  it("still emails a paid order flagged for review, but never a payment mismatch", async () => {
    const pid = await product({ M: 1 }, 10000);
    const a = (await asServer(() => createOrder([{ product_id: pid, size: "M", qty: 1 }]))).rows[0];
    const b = (await asServer(() => createOrder([{ product_id: pid, size: "M", qty: 1 }]))).rows[0];
    await pay(a.o_reference, 1000000);
    await pay(b.o_reference, 1000000); // last unit already taken -> paid_needs_review
    expect((await claim(b.o_reference, "merchant"))?.status).toBe("paid_needs_review");

    const pid2 = await product({ M: 5 }, 10000);
    const c = (await asServer(() => createOrder([{ product_id: pid2, size: "M", qty: 1 }]))).rows[0];
    await pay(c.o_reference, 5); // wrong amount
    expect(await claim(c.o_reference, "customer")).toBeNull();
  });

  it("rejects an unknown kind, and the functions are not callable by shoppers", async () => {
    await expect(claim("LH-x", "everyone")).rejects.toThrow(/INVALID_KIND/);
    for (const role of ["anon", "authenticated"]) {
      await as(role, SHOPPER, async () => {
        await expect(db.query("select claim_order_email('LH-x','customer')")).rejects.toThrow(/permission denied/);
        await expect(db.query("select release_order_email('LH-x','customer')")).rejects.toThrow(/permission denied/);
      });
    }
  });
});

describe("0002: rate limiting", () => {
  const hit = (key: string, limit = 3, secs = 600) =>
    asServer(
      async () =>
        (await db.query<{ ok: boolean }>("select check_rate_limit($1,$2,$3) as ok", [key, limit, secs])).rows[0].ok,
    );

  it("allows up to the limit, then blocks; other keys are unaffected", async () => {
    const results = [];
    for (let i = 0; i < 5; i++) results.push(await hit("rl-a"));
    expect(results).toEqual([true, true, true, false, false]);
    expect(await hit("rl-b")).toBe(true);
  });

  it("a new time window starts a fresh count", async () => {
    await db.query("insert into rate_limits (key, window_start, hits) values ('rl-c', to_timestamp(0), 99)");
    expect(await hit("rl-c")).toBe(true);
  });

  it("removes that key's day-old counters", async () => {
    await db.query("insert into rate_limits (key, window_start, hits) values ('rl-d', now() - interval '3 days', 99)");
    await hit("rl-d");
    const old = await db.query(
      "select 1 from rate_limits where key='rl-d' and window_start < now() - interval '1 day'",
    );
    expect(old.rows).toHaveLength(0);
  });

  it("rejects nonsense limits, and shoppers can neither call it nor read the counters", async () => {
    await expect(hit("rl-e", 0)).rejects.toThrow(/INVALID_LIMIT/);
    for (const role of ["anon", "authenticated"]) {
      await as(role, SHOPPER, async () => {
        await expect(db.query("select check_rate_limit('x', 1, 60)")).rejects.toThrow(/permission denied/);
        await noAccess(db.query("select * from rate_limits"));
      });
    }
  });
});

describe("0003: table permissions", () => {
  it("reproduces the real-world error before 0003: a signed-in merchant cannot read orders at all", () => {
    expect(beforeGrants.merchantOrders).toMatch(/permission denied for table orders/);
    expect(beforeGrants.shopperProducts).toMatch(/permission denied for table products/);
    expect(beforeGrants.merchantProducts).toMatch(/permission denied for table products/);
  });

  it("after 0003 a merchant can read orders and their items", async () => {
    const pid = await product({ M: 5 });
    await asServer(() => createOrder([{ product_id: pid, size: "M", qty: 1 }]));
    await as("authenticated", ADMIN, async () => {
      const o = await db.query<{ n: number }>("select count(*)::int n from orders");
      expect(o.rows[0].n).toBeGreaterThan(0);
      const i = await db.query<{ n: number }>("select count(*)::int n from order_items");
      expect(i.rows[0].n).toBeGreaterThan(0);
    });
  });

  it("after 0003 shoppers can browse products, and signed-in non-merchants still see no orders", async () => {
    await as("anon", null, async () => {
      const r = await db.query<{ n: number }>("select count(*)::int n from products");
      expect(r.rows[0].n).toBeGreaterThan(0);
    });
    await as("authenticated", SHOPPER, async () => {
      const r = await db.query("select * from orders");
      expect(r.rows).toHaveLength(0); // allowed to query, but row-level security shows them nothing
    });
  });

  it("is safe to run twice, and never exposes the rate-limit counters or lets shoppers write", async () => {
    await db.exec(read("../supabase/migrations/0003_table_permissions.sql"));
    await as("authenticated", SHOPPER, async () => {
      await expect(db.query("select * from rate_limits")).rejects.toThrow(/permission denied/);
    });
    await as("anon", null, async () => {
      await expect(
        db.query("insert into products (slug,name,category,price_ngn) values ('z','z','z',1)"),
      ).rejects.toThrow(/permission denied/);
    });
  });
});

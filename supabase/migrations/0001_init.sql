-- Lingerie Haven Intimates — Supabase schema, security rules and order/payment functions.
-- Run in the Supabase SQL Editor (or `supabase db push`). Safe to read top to bottom.

-- ============================================================ TABLES
create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  brand text,
  category text not null,
  subcategory text,
  price_ngn integer not null check (price_ngn > 0),
  badge text,
  image_url text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Stock is tracked per size (variant).
create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  size text not null,
  stock integer not null default 0 check (stock >= 0),
  unique (product_id, size)
);

-- Users listed here are merchants (can manage the catalogue).
create table public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  reference text unique not null default ('LH-' || replace(gen_random_uuid()::text, '-', '')),
  access_token text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  status text not null default 'pending'
    check (status in ('pending', 'paid', 'paid_needs_review', 'payment_mismatch', 'failed')),
  email text not null,
  customer_name text not null,
  phone text not null,
  address text not null,
  city text not null,
  total_ngn integer not null default 0,
  paid_amount_kobo bigint,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

-- Snapshot of what was bought, so later catalogue edits never change old orders.
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null,
  brand text,
  size text not null,
  unit_price_ngn integer not null,
  qty integer not null check (qty > 0)
);

create index on public.product_variants (product_id);
create index on public.order_items (order_id);

-- ============================================================ SECURITY
create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.admins enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Shoppers can read live products; merchants can read and change everything.
create policy "read live products" on public.products for select using (active or public.is_admin());
create policy "merchant manages products" on public.products for all
  using (public.is_admin()) with check (public.is_admin());

create policy "read live variants" on public.product_variants for select using (
  public.is_admin() or exists (select 1 from public.products p where p.id = product_id and p.active)
);
create policy "merchant manages variants" on public.product_variants for all
  using (public.is_admin()) with check (public.is_admin());

create policy "read own admin row" on public.admins for select using (user_id = auth.uid());

-- Orders: no policy lets shoppers read or write them. Orders are created and updated only by the
-- server (service role) through the functions below. Merchants can read them.
create policy "merchant reads orders" on public.orders for select using (public.is_admin());
create policy "merchant reads order items" on public.order_items for select using (public.is_admin());

-- ============================================================ FUNCTIONS
-- Creates a pending order. PRICES COME FROM THE DATABASE, never from the browser.
-- Rejects unknown/inactive products, sizes that do not exist, bad quantities and insufficient stock.
create function public.create_order(
  p_email text, p_name text, p_phone text, p_address text, p_city text, p_items jsonb
) returns table (o_id uuid, o_reference text, o_token text, o_total integer)
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid; v_ref text; v_token text; v_total integer := 0;
  v_item jsonb; v_row record; v_qty integer; v_already integer;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'EMPTY_CART';
  end if;
  if jsonb_array_length(p_items) > 50 then
    raise exception 'TOO_MANY_ITEMS';
  end if;

  insert into orders (email, customer_name, phone, address, city)
  values (p_email, p_name, p_phone, p_address, p_city)
  returning id, reference, access_token into v_id, v_ref, v_token;

  for v_item in select * from jsonb_array_elements(p_items) loop
    if jsonb_typeof(v_item->'qty') <> 'number' then raise exception 'INVALID_QUANTITY'; end if;
    v_qty := (v_item->>'qty')::integer;
    if v_qty < 1 or v_qty > 20 then raise exception 'INVALID_QUANTITY'; end if;

    select v.id as variant_id, v.stock, v.size, p.name, p.brand, p.price_ngn
      into v_row
      from product_variants v join products p on p.id = v.product_id
     where p.id = (v_item->>'product_id')::uuid and v.size = (v_item->>'size') and p.active;
    if not found then raise exception 'INVALID_ITEM'; end if;

    select coalesce(sum(qty), 0) into v_already
      from order_items where order_id = v_id and variant_id = v_row.variant_id;
    if v_already + v_qty > v_row.stock then
      raise exception 'INSUFFICIENT_STOCK' using detail = v_row.name || ' (' || v_row.size || ')';
    end if;

    insert into order_items (order_id, variant_id, product_name, brand, size, unit_price_ngn, qty)
    values (v_id, v_row.variant_id, v_row.name, v_row.brand, v_row.size, v_row.price_ngn, v_qty);
    v_total := v_total + v_row.price_ngn * v_qty;
  end loop;

  update orders set total_ngn = v_total where id = v_id;
  return query select v_id, v_ref, v_token, v_total;
end $$;

-- Called by the server ONLY after Paystack has confirmed the transaction.
-- Idempotent: calling it twice never deducts stock twice. Returns the order's resulting status.
create function public.mark_order_paid(p_reference text, p_paid_kobo bigint, p_currency text)
returns text
language plpgsql security definer set search_path = public as $$
declare v_order orders%rowtype; v_item record;
begin
  select * into v_order from orders where reference = p_reference for update;
  if not found then return 'not_found'; end if;
  if v_order.status in ('paid', 'paid_needs_review') then return v_order.status; end if;

  if p_currency <> 'NGN' or p_paid_kobo <> v_order.total_ngn::bigint * 100 then
    update orders set status = 'payment_mismatch', paid_amount_kobo = p_paid_kobo where id = v_order.id;
    return 'payment_mismatch';
  end if;

  begin
    for v_item in select variant_id, qty from order_items where order_id = v_order.id loop
      update product_variants set stock = stock - v_item.qty
       where id = v_item.variant_id and stock >= v_item.qty;
      if not found then raise exception 'STOCK_CONFLICT'; end if;
    end loop;
    update orders set status = 'paid', paid_at = now(), paid_amount_kobo = p_paid_kobo where id = v_order.id;
    return 'paid';
  exception when raise_exception then
    -- Money was received but we cannot fulfil in full (someone else bought the last unit first).
    -- Deductions above are rolled back; the merchant must refund or restock.
    update orders set status = 'paid_needs_review', paid_at = now(), paid_amount_kobo = p_paid_kobo
     where id = v_order.id;
    return 'paid_needs_review';
  end;
end $$;

create function public.mark_order_failed(p_reference text) returns void
language sql security definer set search_path = public as
$$ update orders set status = 'failed' where reference = p_reference and status = 'pending' $$;

-- Merchant stock adjustment for one size, done in a single atomic statement.
create function public.admin_adjust_stock(p_product uuid, p_size text, p_delta integer)
returns integer
language plpgsql security definer set search_path = public as $$
declare v_new integer;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  update product_variants set stock = greatest(0, stock + p_delta)
   where product_id = p_product and size = p_size returning stock into v_new;
  return v_new;
end $$;

-- Order functions are callable by the server (service_role) only — never from the browser.
revoke all on function public.create_order(text, text, text, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.mark_order_paid(text, bigint, text) from public, anon, authenticated;
revoke all on function public.mark_order_failed(text) from public, anon, authenticated;
grant execute on function public.create_order(text, text, text, text, text, jsonb) to service_role;
grant execute on function public.mark_order_paid(text, bigint, text) to service_role;
grant execute on function public.mark_order_failed(text) to service_role;
revoke all on function public.admin_adjust_stock(uuid, text, integer) from public, anon;
grant execute on function public.admin_adjust_stock(uuid, text, integer) to authenticated;

-- ============================================================ IMAGE STORAGE
insert into storage.buckets (id, name, public) values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy "public reads product images" on storage.objects for select using (bucket_id = 'product-images');
create policy "merchant uploads product images" on storage.objects for insert
  with check (bucket_id = 'product-images' and public.is_admin());
create policy "merchant updates product images" on storage.objects for update
  using (bucket_id = 'product-images' and public.is_admin());
create policy "merchant deletes product images" on storage.objects for delete
  using (bucket_id = 'product-images' and public.is_admin());

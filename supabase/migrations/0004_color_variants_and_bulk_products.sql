-- Add colour as part of a sellable inventory variant and provide an atomic merchant product upsert.
alter table public.product_variants
  add column color text not null default '';

alter table public.product_variants
  drop constraint product_variants_product_id_size_key,
  add constraint product_variants_product_id_size_color_key unique (product_id, size, color),
  add constraint product_variants_color_length check (length(color) <= 40);

alter table public.order_items
  add column color text not null default '';

create or replace function public.create_order(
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

    select v.id as variant_id, v.stock, v.size, v.color, p.name, p.brand, p.price_ngn
      into v_row
      from product_variants v join products p on p.id = v.product_id
     where p.id = (v_item->>'product_id')::uuid
       and v.size = trim(v_item->>'size')
       and v.color = lower(trim(coalesce(v_item->>'color', '')))
       and p.active;
    if not found then raise exception 'INVALID_ITEM'; end if;

    select coalesce(sum(qty), 0) into v_already
      from order_items where order_id = v_id and variant_id = v_row.variant_id;
    if v_already + v_qty > v_row.stock then
      raise exception 'INSUFFICIENT_STOCK' using detail = v_row.name || ' (' || v_row.size ||
        case when v_row.color = '' then '' else ', ' || v_row.color end || ')';
    end if;

    insert into order_items (order_id, variant_id, product_name, brand, size, color, unit_price_ngn, qty)
    values (v_id, v_row.variant_id, v_row.name, v_row.brand, v_row.size, v_row.color, v_row.price_ngn, v_qty);
    v_total := v_total + v_row.price_ngn * v_qty;
  end loop;

  update orders set total_ngn = v_total where id = v_id;
  return query select v_id, v_ref, v_token, v_total;
end $$;

create or replace function public.admin_adjust_stock(p_product uuid, p_size text, p_delta integer)
returns integer
language plpgsql security definer set search_path = public as $$
begin
  return public.admin_adjust_variant_stock(p_product, p_size, '', p_delta);
end $$;

create function public.admin_adjust_variant_stock(p_product uuid, p_size text, p_color text, p_delta integer)
returns integer
language plpgsql security definer set search_path = public as $$
declare v_new integer;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  update product_variants
     set stock = greatest(0, stock + p_delta)
   where product_id = p_product
     and size = trim(p_size)
     and color = lower(trim(coalesce(p_color, '')))
   returning stock into v_new;
  if not found then raise exception 'INVALID_VARIANT'; end if;
  return v_new;
end $$;

create function public.admin_upsert_product(p_product jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_slug text; v_name text; v_category text; v_subcategory text; v_brand text;
  v_badge text; v_image_url text; v_price integer; v_active boolean;
  v_product_id uuid; v_variant jsonb; v_size text; v_color text; v_stock integer;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  if p_product is null or jsonb_typeof(p_product) <> 'object' then raise exception 'INVALID_PRODUCT'; end if;

  v_slug := lower(trim(coalesce(p_product->>'slug', '')));
  v_name := trim(coalesce(p_product->>'name', ''));
  v_category := trim(coalesce(p_product->>'category', ''));
  v_subcategory := nullif(trim(coalesce(p_product->>'subcategory', '')), '');
  v_brand := nullif(trim(coalesce(p_product->>'brand', '')), '');
  v_badge := nullif(trim(coalesce(p_product->>'badge', '')), '');
  v_image_url := nullif(trim(coalesce(p_product->>'image_url', '')), '');
  v_price := (p_product->>'price_ngn')::integer;
  v_active := coalesce((p_product->>'active')::boolean, true);

  if v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(v_slug) > 120 then raise exception 'INVALID_SKU'; end if;
  if v_name = '' or length(v_name) > 160 then raise exception 'INVALID_NAME'; end if;
  if v_brand is not null and length(v_brand) > 120 then raise exception 'INVALID_BRAND'; end if;
  if v_badge is not null and length(v_badge) > 60 then raise exception 'INVALID_BADGE'; end if;
  if v_price is null or v_price < 1 then raise exception 'INVALID_PRICE'; end if;
  if v_category not in (
    'Lingerie', 'Shapewear', 'Nightwear', 'Swimwear', 'Men’s wear',
    'Bath and Body', 'Kids wear', 'Accessories'
  ) then raise exception 'INVALID_CATEGORY'; end if;
  if v_subcategory is not null and not (
    (v_category = 'Lingerie' and v_subcategory in ('Bras', 'Bra sets', 'Baby dolls', 'Panties', 'Panty sets', 'Hosiery', 'Dress ups')) or
    (v_category = 'Men’s wear' and v_subcategory in ('Boxers', 'Inner shirts', 'Pyjamas', 'Singlets', 'Sock', 'Robes')) or
    (v_category = 'Bath and Body' and v_subcategory in ('Body washes', 'Body sprays', 'Perfumes', 'Body oils', 'Body scrubs', 'Body lotions')) or
    (v_category = 'Kids wear' and v_subcategory in ('Girls nightwear', 'Girls panty set', 'Girls swim', 'Boys boxers', 'Boys pyjamas', 'Boys swim')) or
    (v_category = 'Accessories' and v_subcategory in ('Tote bags', 'Toiletry bags', 'Makeup bags', 'Bags', 'Books'))
  ) then raise exception 'INVALID_SUBCATEGORY'; end if;
  if v_image_url is not null and length(v_image_url) > 2048 then raise exception 'INVALID_IMAGE_URL'; end if;
  if jsonb_typeof(p_product->'variants') is distinct from 'array'
     or jsonb_array_length(p_product->'variants') = 0
     or jsonb_array_length(p_product->'variants') > 120 then
    raise exception 'INVALID_VARIANTS';
  end if;
  if exists (
    select 1
      from jsonb_array_elements(p_product->'variants') as variant
     group by lower(trim(variant->>'size')), lower(trim(coalesce(variant->>'color', '')))
    having count(*) > 1
  ) then raise exception 'DUPLICATE_VARIANT'; end if;

  insert into products (slug, name, brand, category, subcategory, price_ngn, badge, image_url, active)
  values (v_slug, v_name, v_brand, v_category, v_subcategory, v_price, v_badge, v_image_url, v_active)
  on conflict (slug) do update set
    name = excluded.name,
    brand = excluded.brand,
    category = excluded.category,
    subcategory = excluded.subcategory,
    price_ngn = excluded.price_ngn,
    badge = excluded.badge,
    image_url = coalesce(excluded.image_url, products.image_url),
    active = case when p_product ? 'active' then excluded.active else products.active end
  returning id into v_product_id;

  for v_variant in select * from jsonb_array_elements(p_product->'variants') loop
    v_size := trim(coalesce(v_variant->>'size', ''));
    v_color := lower(trim(coalesce(v_variant->>'color', '')));
    v_stock := (v_variant->>'stock')::integer;
    if v_size = '' or length(v_size) > 20 then raise exception 'INVALID_SIZE'; end if;
    if length(v_color) > 40 then raise exception 'INVALID_COLOR'; end if;
    if jsonb_typeof(v_variant->'stock') <> 'number' or v_stock is null or v_stock < 0 then
      raise exception 'INVALID_STOCK';
    end if;

    insert into product_variants (product_id, size, color, stock)
    values (v_product_id, v_size, v_color, v_stock)
    on conflict (product_id, size, color) do update set stock = excluded.stock;
  end loop;

  return v_product_id;
end $$;

create or replace function public.claim_order_email(p_reference text, p_kind text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v orders%rowtype;
begin
  if p_kind = 'customer' then
    update orders set customer_emailed_at = now()
     where reference = p_reference and status in ('paid', 'paid_needs_review') and customer_emailed_at is null
    returning * into v;
  elsif p_kind = 'merchant' then
    update orders set merchant_emailed_at = now()
     where reference = p_reference and status in ('paid', 'paid_needs_review') and merchant_emailed_at is null
    returning * into v;
  else
    raise exception 'INVALID_KIND';
  end if;
  if not found then return null; end if;

  return jsonb_build_object(
    'id', v.id, 'token', v.access_token, 'reference', v.reference, 'status', v.status,
    'name', v.customer_name, 'email', v.email, 'phone', v.phone, 'address', v.address, 'city', v.city,
    'total', v.total_ngn,
    'items', (select coalesce(jsonb_agg(jsonb_build_object(
                'name', product_name, 'brand', brand, 'size', size, 'color', color, 'qty', qty,
                'price', unit_price_ngn)), '[]'::jsonb)
                from order_items where order_id = v.id));
end $$;

revoke all on function public.admin_adjust_variant_stock(uuid, text, text, integer) from public, anon;
grant execute on function public.admin_adjust_variant_stock(uuid, text, text, integer) to authenticated;

revoke all on function public.admin_upsert_product(jsonb) from public, anon;
grant execute on function public.admin_upsert_product(jsonb) to authenticated;

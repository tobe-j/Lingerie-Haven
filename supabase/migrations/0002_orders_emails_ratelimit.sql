-- 0002: merchant orders screen, once-only order emails, checkout rate limiting.
-- Run AFTER 0001_init.sql, once, in the Supabase SQL Editor.

-- ============================================================ DELIVERY PROGRESS + EMAIL FLAGS
alter table public.orders
  add column fulfilment text not null default 'new'
    check (fulfilment in ('new', 'processing', 'dispatched', 'delivered', 'cancelled')),
  add column customer_emailed_at timestamptz,
  add column merchant_emailed_at timestamptz;

-- Merchants change delivery progress through this function (they only have read access to the table itself).
create function public.admin_set_fulfilment(p_order uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  if p_status not in ('new', 'processing', 'dispatched', 'delivered', 'cancelled') then
    raise exception 'INVALID_STATUS';
  end if;
  update orders set fulfilment = p_status where id = p_order;
end $$;

revoke all on function public.admin_set_fulfilment(uuid, text) from public, anon;
grant execute on function public.admin_set_fulfilment(uuid, text) to authenticated;

-- ============================================================ ORDER EMAILS (sent exactly once each)
-- Atomically claims the right to send one kind of email ('customer' or 'merchant') for a PAID order.
-- It returns the order details the FIRST time, and NULL every time after (or if the order is not paid / is a
-- payment mismatch). So the webhook and the return page confirming at the same moment can never send duplicates.
create function public.claim_order_email(p_reference text, p_kind text) returns jsonb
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
                'name', product_name, 'brand', brand, 'size', size, 'qty', qty, 'price', unit_price_ngn)), '[]'::jsonb)
                from order_items where order_id = v.id));
end $$;

-- If sending fails, the server gives the claim back so a later attempt can retry.
create function public.release_order_email(p_reference text, p_kind text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_kind = 'customer' then update orders set customer_emailed_at = null where reference = p_reference;
  elsif p_kind = 'merchant' then update orders set merchant_emailed_at = null where reference = p_reference;
  else raise exception 'INVALID_KIND';
  end if;
end $$;

-- ============================================================ RATE LIMITING
create table public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits integer not null default 0,
  primary key (key, window_start)
);
alter table public.rate_limits enable row level security;  -- no policies: only the server (service role) can use it

-- Fixed-window counter shared by every server instance. Returns true while the caller is within the limit.
create function public.check_rate_limit(p_key text, p_limit integer, p_window_seconds integer) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_window timestamptz; v_hits integer;
begin
  if p_limit < 1 or p_window_seconds < 1 then raise exception 'INVALID_LIMIT'; end if;
  v_window := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);

  delete from rate_limits where key = p_key and window_start < now() - interval '1 day';
  if random() < 0.01 then
    delete from rate_limits where window_start < now() - interval '1 day';
  end if;

  insert into rate_limits (key, window_start, hits) values (p_key, v_window, 1)
  on conflict (key, window_start) do update set hits = rate_limits.hits + 1
  returning hits into v_hits;
  return v_hits <= p_limit;
end $$;

-- These three are for the server (service_role) only — never callable from the browser.
revoke all on function public.claim_order_email(text, text) from public, anon, authenticated;
revoke all on function public.release_order_email(text, text) from public, anon, authenticated;
revoke all on function public.check_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.claim_order_email(text, text) to service_role;
grant execute on function public.release_order_email(text, text) to service_role;
grant execute on function public.check_rate_limit(text, integer, integer) to service_role;

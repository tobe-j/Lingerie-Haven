-- 0003: explicit table permissions. Run once, AFTER 0001 and 0002. Safe to run again (GRANTs are repeatable).
--
-- Why this exists: Postgres checks TWO things. (1) Is this database role allowed to touch the table at all?
-- (GRANT). (2) Which rows may it see or change? (row-level security, set up in 0001.) Some Supabase projects do
-- not grant table access automatically, which shows up as "permission denied for table ...". These grants give each
-- role only what it needs; the row-level security rules still decide who may do what to which rows.

grant usage on schema public to anon, authenticated, service_role;

-- Shoppers and signed-in users can read the catalogue (inactive products stay hidden by row-level security).
grant select on public.products, public.product_variants to anon, authenticated;

-- Merchants sign in as "authenticated". These writes only succeed for users listed in the admins table.
grant insert, update, delete on public.products, public.product_variants to authenticated;

-- A signed-in user can check their own merchant row; merchants can read orders (row-level security: merchants only).
grant select on public.admins to authenticated;
grant select on public.orders, public.order_items to authenticated;

-- The server (service role) can use everything, including the rate-limit counters.
grant all on all tables in schema public to service_role;

-- The rate-limit counters are server-only.
revoke all on public.rate_limits from anon, authenticated;

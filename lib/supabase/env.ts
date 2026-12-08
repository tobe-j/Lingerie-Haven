/** True when the Supabase URL and public key are configured. Otherwise the app runs in local demo mode. */
export const supabaseConfigured = () =>
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

/** True when online payments can run: Supabase for orders + server keys + Paystack secret. */
export const paymentsConfigured = () =>
  supabaseConfigured() && Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.PAYSTACK_SECRET_KEY);

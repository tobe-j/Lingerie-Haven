import "server-only";
import { createClient } from "@supabase/supabase-js";
import { INITIAL_PRODUCTS } from "./data";
import { mapProductRow, PRODUCT_SELECT, type ProductRow } from "./mapProducts";
import { supabaseConfigured } from "./supabase/env";
import type { Product } from "./types";

/** Loads the catalogue on the server: from Supabase when configured, otherwise the bundled demo data. */
export async function getProducts(): Promise<Product[]> {
  if (!supabaseConfigured()) return INITIAL_PRODUCTS;
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
  const { data, error } = await db
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("active", true)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Could not load products from Supabase: ${error.message}`);
  return (data as unknown as ProductRow[]).map(mapProductRow);
}

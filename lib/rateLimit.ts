import { createHash } from "node:crypto";

interface RpcClient {
  rpc(fn: string, args: Record<string, unknown>): PromiseLike<{ data: unknown; error: { message: string } | null }>;
}

/** One-way hash so raw IPs and email addresses are not stored in the counters table. */
export const hashKey = (value: string) => createHash("sha256").update(value).digest("hex").slice(0, 32);

/**
 * Identifies the caller by IP, hashed so raw addresses are not stored. On Vercel the platform sets these headers
 * itself. If you put another proxy in front of the site, make sure it passes the real client IP through.
 */
export function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = request.headers.get("x-real-ip")?.trim() || forwarded || "unknown";
  return hashKey(ip);
}

/**
 * Counts one hit against `key` and returns whether the caller is still within `limit` per `windowSeconds`.
 * The counter lives in the database (migration 0002), so it is shared across all server instances.
 * If the limiter itself fails (for example migration 0002 has not been run yet) it fails OPEN: checkout keeps
 * working and the problem is logged.
 */
export async function withinRateLimit(
  db: RpcClient,
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<boolean> {
  try {
    const { data, error } = await db.rpc("check_rate_limit", {
      p_key: key,
      p_limit: limit,
      p_window_seconds: windowSeconds,
    });
    if (error) {
      console.error("Rate limiter unavailable (is migration 0002 applied?):", error.message);
      return true;
    }
    return data !== false;
  } catch (e) {
    console.error("Rate limiter failed:", e);
    return true;
  }
}

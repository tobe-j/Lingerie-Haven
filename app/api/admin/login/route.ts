import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const digest = (value: string) => createHash("sha256").update(value).digest();
const safeEqual = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

/**
 * Merchant portal credential check, performed on the server so the password is never
 * shipped in the browser bundle. Credentials come from ADMIN_EMAIL / ADMIN_PASSWORD
 * (see .env.example). If they are not configured, login is refused.
 */
export async function POST(request: Request) {
  const expectedEmail = process.env.ADMIN_EMAIL;
  const expectedPassword = process.env.ADMIN_PASSWORD;
  if (!expectedEmail || !expectedPassword) {
    return NextResponse.json({ ok: false, error: "Admin login is not configured." }, { status: 503 });
  }

  let email = "";
  let password = "";
  try {
    const body = (await request.json()) as { email?: unknown; password?: unknown };
    email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    password = typeof body.password === "string" ? body.password.trim() : "";
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const valid = safeEqual(email, expectedEmail.trim().toLowerCase()) && safeEqual(password, expectedPassword.trim());
  return valid ? NextResponse.json({ ok: true }) : NextResponse.json({ ok: false }, { status: 401 });
}

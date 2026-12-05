import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, sqlMain } from "../../../../lib/db";
import { hashPassword, hashToken } from "../../../../lib/crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const token = String(body?.token ?? "");
  const password = String(body?.password ?? "");
  if (!token) return NextResponse.json({ ok: false, error: "Missing setup token" }, { status: 400 });
  if (password.length < 8) return NextResponse.json({ ok: false, error: "Password must be at least 8 characters" }, { status: 400 });
  await ensureSchema();
  const sql = sqlMain();
  const rows = await sql`SELECT id, user_id, expires_at, used_at FROM setup_tokens WHERE token_hash = ${hashToken(token)}`;
  const t = rows[0];
  if (!t || t.used_at) return NextResponse.json({ ok: false, error: "This setup link is invalid or already used. Ask the admin for a new one." }, { status: 400 });
  if (new Date(t.expires_at).getTime() < Date.now()) return NextResponse.json({ ok: false, error: "This setup link has expired. Ask the admin for a new one." }, { status: 400 });
  await sql`UPDATE users SET password_hash = ${hashPassword(password)} WHERE id = ${t.user_id}`;
  await sql`UPDATE setup_tokens SET used_at = now() WHERE id = ${t.id}`;
  return NextResponse.json({ ok: true });
}

// Validate a token without consuming it (for the set-password page).
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") ?? "";
  if (!token) return NextResponse.json({ ok: false, error: "Missing token" }, { status: 400 });
  await ensureSchema();
  const sql = sqlMain();
  const rows = await sql`
    SELECT t.expires_at, t.used_at, u.username, u.display_name
    FROM setup_tokens t JOIN users u ON u.id = t.user_id
    WHERE t.token_hash = ${hashToken(token)}`;
  const t = rows[0];
  if (!t || t.used_at || new Date(t.expires_at).getTime() < Date.now()) {
    return NextResponse.json({ ok: false, error: "This setup link is invalid, expired, or already used." }, { status: 400 });
  }
  return NextResponse.json({ ok: true, username: t.username, display_name: t.display_name });
}

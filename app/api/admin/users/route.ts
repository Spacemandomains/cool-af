import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../../../../lib/auth";
import { ensureSchema, sqlMain } from "../../../../lib/db";
import { hashToken, randomToken } from "../../../../lib/crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ ok: false, error: "Admin only" }, { status: 403 });
  await ensureSchema();
  const sql = sqlMain();
  const rows = await sql`
    SELECT u.id, u.username, u.display_name, u.role, u.is_active, u.created_at,
           (u.password_hash IS NOT NULL) AS has_password
    FROM users u ORDER BY u.created_at ASC`;
  return NextResponse.json({ ok: true, users: rows });
}

export async function POST(req: NextRequest) {
  if (!(await requireAdmin())) return NextResponse.json({ ok: false, error: "Admin only" }, { status: 403 });
  const body = await req.json().catch(() => null);
  const username = String(body?.username ?? "").trim().toLowerCase().replace(/[^a-z0-9_.-]/g, "");
  const displayName = String(body?.display_name ?? "").trim().slice(0, 80);
  if (!username || username.length < 3) return NextResponse.json({ ok: false, error: "Username must be at least 3 characters (letters, numbers, _ . -)" }, { status: 400 });
  await ensureSchema();
  const sql = sqlMain();
  const existing = await sql`SELECT id FROM users WHERE username = ${username}`;
  if (existing.length) return NextResponse.json({ ok: false, error: "That username is already taken" }, { status: 409 });

  const created = await sql`INSERT INTO users (username, display_name, role) VALUES (${username}, ${displayName}, 'creator') RETURNING id, username, display_name`;
  const token = randomToken(32);
  const expires = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
  await sql`INSERT INTO setup_tokens (user_id, token_hash, expires_at) VALUES (${created[0].id}, ${hashToken(token)}, ${expires})`;

  const origin = req.headers.get("origin") || req.nextUrl.origin;
  return NextResponse.json({
    ok: true,
    user: created[0],
    setup_url: `${origin}/set-password?token=${token}`,
    expires_at: expires,
    note: "Send this one-time link to the user. They open it and create their own password. It expires in 7 days and works once.",
  });
}

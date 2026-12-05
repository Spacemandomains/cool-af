import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, sqlMain } from "../../../../lib/db";
import { verifyPassword } from "../../../../lib/crypto";
import { setSessionCookie } from "../../../../lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const username = String(body?.username ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");
  if (!username || !password) return NextResponse.json({ ok: false, error: "Username and password required" }, { status: 400 });
  await ensureSchema();
  const sql = sqlMain();
  const rows = await sql`SELECT id, username, password_hash, is_active FROM users WHERE username = ${username}`;
  const user = rows[0];
  if (!user || !user.password_hash || !user.is_active || !verifyPassword(password, user.password_hash)) {
    return NextResponse.json({ ok: false, error: "Invalid username or password. If you haven't set your password yet, use your setup link." }, { status: 401 });
  }
  await setSessionCookie({ uid: Number(user.id), username: user.username, role: "creator" });
  return NextResponse.json({ ok: true, username: user.username });
}

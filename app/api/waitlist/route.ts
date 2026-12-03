import { neon } from "@neondatabase/serverless";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function dbUrl() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL || "";
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: NextRequest) {
  const url = dbUrl();
  if (!url) return NextResponse.json({ ok: false, error: "Database not configured" }, { status: 503 });

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 }); }

  const email = String(body.email ?? "").trim().toLowerCase();
  const name = String(body.name ?? "").trim().slice(0, 80);
  if (!EMAIL_RE.test(email)) return NextResponse.json({ ok: false, error: "Enter a valid email" }, { status: 400 });

  const sql = neon(url);
  await sql`
    CREATE TABLE IF NOT EXISTS waitlist (
      id BIGSERIAL PRIMARY KEY,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      email TEXT NOT NULL UNIQUE,
      name TEXT,
      discount_pct INTEGER NOT NULL DEFAULT 80,
      source TEXT DEFAULT 'cool-af-waitlist'
    )`;

  const rows = await sql`
    INSERT INTO waitlist (email, name, discount_pct)
    VALUES (${email}, ${name || null}, 80)
    ON CONFLICT (email) DO UPDATE SET email = EXCLUDED.email
    RETURNING id, created_at, (xmax = 0) AS is_new`;

  const countRows = await sql`SELECT COUNT(*)::int AS total FROM waitlist`;

  return NextResponse.json({
    ok: true,
    id: rows[0].id,
    is_new: rows[0].is_new,
    position: Number(countRows[0].total),
    discount_pct: 80,
    code: "COOLAF80",
  });
}

export async function GET() {
  const url = dbUrl();
  if (!url) return NextResponse.json({ ok: false, error: "Database not configured" }, { status: 503 });
  const sql = neon(url);
  await sql`
    CREATE TABLE IF NOT EXISTS waitlist (
      id BIGSERIAL PRIMARY KEY,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      email TEXT NOT NULL UNIQUE,
      name TEXT,
      discount_pct INTEGER NOT NULL DEFAULT 80,
      source TEXT DEFAULT 'cool-af-waitlist'
    )`;
  const rows = await sql`SELECT COUNT(*)::int AS total FROM waitlist`;
  return NextResponse.json({ ok: true, total: Number(rows[0].total) });
}

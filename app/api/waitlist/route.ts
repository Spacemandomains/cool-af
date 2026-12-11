import { neon } from "@neondatabase/serverless";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const FOUNDING_CAP = 100;
const SPOTS_PER_REFERRAL = 10;

function dbUrl() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL || "";
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

async function ensure(sql: any) {
  await sql`
    CREATE TABLE IF NOT EXISTS waitlist (
      id BIGSERIAL PRIMARY KEY,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      email TEXT NOT NULL UNIQUE,
      name TEXT,
      discount_pct INTEGER NOT NULL DEFAULT 80,
      source TEXT DEFAULT 'cool-af-waitlist'
    )`;
  await sql`ALTER TABLE waitlist ADD COLUMN IF NOT EXISTS ref_code TEXT`;
  await sql`ALTER TABLE waitlist ADD COLUMN IF NOT EXISTS referred_by TEXT`;
  await sql`CREATE UNIQUE INDEX IF NOT EXISTS waitlist_ref_code_idx ON waitlist (ref_code) WHERE ref_code IS NOT NULL`;
}

async function standing(sql: any, id: number) {
  const rows = await sql`
    WITH ranked AS (
      SELECT w.id, w.ref_code,
        (SELECT COUNT(*)::int FROM waitlist r WHERE r.referred_by = w.ref_code AND w.ref_code IS NOT NULL) AS referrals,
        ROW_NUMBER() OVER (
          ORDER BY (w.id - ${SPOTS_PER_REFERRAL} * (SELECT COUNT(*) FROM waitlist r WHERE r.referred_by = w.ref_code AND w.ref_code IS NOT NULL)) ASC, w.id ASC
        ) AS position
      FROM waitlist w
    )
    SELECT position, referrals, ref_code,
      (SELECT COUNT(*)::int FROM waitlist) AS total
    FROM ranked WHERE id = ${id}`;
  return rows[0];
}

export async function POST(req: NextRequest) {
  const url = dbUrl();
  if (!url) return NextResponse.json({ ok: false, error: "Database not configured" }, { status: 503 });

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 }); }

  const email = String(body.email ?? "").trim().toLowerCase();
  const name = String(body.name ?? "").trim().slice(0, 80);
  const ref = String(body.ref ?? "").trim().slice(0, 40) || null;
  if (!EMAIL_RE.test(email)) return NextResponse.json({ ok: false, error: "Enter a valid email" }, { status: 400 });

  const sql = neon(url);
  await ensure(sql);

  // Only honor a referral code that belongs to someone already on the list.
  let referredBy: string | null = null;
  if (ref) {
    const owner = await sql`SELECT email FROM waitlist WHERE ref_code = ${ref}`;
    if (owner.length && owner[0].email !== email) referredBy = ref;
  }

  const rows = await sql`
    INSERT INTO waitlist (email, name, discount_pct, referred_by)
    VALUES (${email}, ${name || null}, 80, ${referredBy})
    ON CONFLICT (email) DO UPDATE SET email = EXCLUDED.email
    RETURNING id, (xmax = 0) AS is_new`;
  const id = Number(rows[0].id);

  await sql`
    UPDATE waitlist
    SET ref_code = 'caf' || id::text || substr(md5(email), 1, 4)
    WHERE id = ${id} AND ref_code IS NULL`;

  const s = await standing(sql, id);
  const position = Number(s.position);
  return NextResponse.json({
    ok: true,
    is_new: rows[0].is_new,
    position,
    total: Number(s.total),
    referrals: Number(s.referrals),
    founding: position <= FOUNDING_CAP,
    founding_cap: FOUNDING_CAP,
    founding_spots_left: Math.max(0, FOUNDING_CAP - Number(s.total)),
    spots_per_referral: SPOTS_PER_REFERRAL,
    ref_link: `https://coolafapp.vercel.app/?ref=${s.ref_code}`,
    discount_pct: 80,
    invite_wave: "Friday, January 15, 2027",
  });
}

export async function GET() {
  const url = dbUrl();
  if (!url) return NextResponse.json({ ok: false, error: "Database not configured" }, { status: 503 });
  const sql = neon(url);
  await ensure(sql);
  const rows = await sql`SELECT COUNT(*)::int AS total FROM waitlist`;
  const total = Number(rows[0].total);
  return NextResponse.json({
    ok: true,
    total,
    founding_cap: FOUNDING_CAP,
    founding_spots_left: Math.max(0, FOUNDING_CAP - total),
    invite_wave: "Friday, January 15, 2027",
  });
}

import { neon } from "@neondatabase/serverless";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Central x402 payment log: every paid endpoint across Wilfred's services
// reports here so a payment can be matched to the exact endpoint that
// earned it (all services share one payout wallet, so the chain alone
// cannot attribute a payment).
// Endpoint names are "<agent>/<route-or-tool>". Allow any route/tool under a
// known agent prefix so wiring a new paid route never needs a log deploy.
const KNOWN_AGENT_PREFIXES = [
  "webreader", "crypto-intel", "library", "verdictx",
  "hawaii-conditions", "nyc-conditions", "new-york-state-conditions",
  "california-conditions", "agent-menu", "cleaner-contacts", "first-call",
  "instagram-mcp", "top-gun", "mcp-registry-search", "theaiwilf",
];
const ENDPOINT_RE = new RegExp(
  `^(${KNOWN_AGENT_PREFIXES.join("|")})/[a-z0-9][a-z0-9_-]{0,60}$`,
);
const ADDR_RE = /^0x[0-9a-fA-F]{40}$/;

function dbUrl() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL || "";
}

async function ensure(sql: any) {
  await sql`
    CREATE TABLE IF NOT EXISTS payment_log (
      id BIGSERIAL PRIMARY KEY,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      endpoint TEXT NOT NULL,
      amount_usdc NUMERIC NOT NULL,
      payer TEXT,
      network TEXT
    )`;
}

export async function POST(req: NextRequest) {
  const url = dbUrl();
  if (!url) return NextResponse.json({ ok: false }, { status: 503 });
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false }, { status: 400 }); }

  const endpoint = String(body.endpoint ?? "");
  const amount = Number(body.amount_usdc);
  const payer = String(body.payer ?? "");
  const network = String(body.network ?? "").slice(0, 40);
  if (!ENDPOINT_RE.test(endpoint) || !(amount > 0 && amount <= 10) || !ADDR_RE.test(payer)) {
    return NextResponse.json({ ok: false, error: "unrecognized payment record" }, { status: 400 });
  }

  const sql = neon(url);
  await ensure(sql);
  await sql`INSERT INTO payment_log (endpoint, amount_usdc, payer, network)
            VALUES (${endpoint}, ${amount}, ${payer.toLowerCase()}, ${network || null})`;
  return NextResponse.json({ ok: true });
}

export async function GET() {
  const url = dbUrl();
  if (!url) return NextResponse.json({ ok: false }, { status: 503 });
  const sql = neon(url);
  await ensure(sql);
  const rows = await sql`
    SELECT endpoint, COUNT(*)::int AS payments,
           COALESCE(SUM(amount_usdc),0)::float AS total_usdc,
           MAX(created_at) AS last_payment_at
    FROM payment_log GROUP BY endpoint ORDER BY total_usdc DESC`;
  const recent = await sql`
    SELECT endpoint, amount_usdc::float AS amount_usdc, payer, created_at
    FROM payment_log ORDER BY id DESC LIMIT 20`;
  return NextResponse.json({ ok: true, by_endpoint: rows, recent });
}

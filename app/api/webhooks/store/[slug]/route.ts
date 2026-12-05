import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, sqlMain } from "../../../../../lib/db";
import { insertSaleReport, normalizeSaleReport } from "../../../../../lib/sales";
import { getOwnerStripe, reportFromCheckoutSession, verifyStripeSignature } from "../../../../../lib/stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Store webhook endpoint. Point the store owner's Stripe webhook here:
//   POST /api/webhooks/store/<slug>   (event: checkout.session.completed)
//
// When a checkout.session.completed event arrives, the ops sale report is
// created from the session (image/colour/fabric from the saved design, size
// from session metadata, buyer email + shipping from Stripe) and de-duplicated
// by Stripe session id — /api/checkout/verify may race this safely.
//
// Signature verification: if the owner saved a Stripe webhook secret in
// /settings/stripe, the Stripe-Signature header is verified and bad
// signatures are rejected. Without a saved secret, payloads are accepted
// (documented MVP limitation — add the secret to turn verification on).
// Non-checkout (flat / Stripe-like test) payloads still create a report,
// as before, for manual integrations.
export async function POST(req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const raw = await req.text();
  let body: Record<string, unknown> | null = null;
  try { body = JSON.parse(raw); } catch { /* handled below */ }
  if (!body) return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });

  await ensureSchema();
  const sql = sqlMain();
  const rows = await sql`SELECT * FROM stores WHERE slug = ${slug}`;
  if (!rows[0]) return NextResponse.json({ ok: false, error: "Store not found" }, { status: 404 });
  const store = rows[0];

  // Optional-but-enforced-when-configured signature verification.
  const stripe = await getOwnerStripe(Number(store.user_id));
  if (stripe?.webhookSecret) {
    const okSig = verifyStripeSignature(raw, req.headers.get("stripe-signature"), stripe.webhookSecret);
    if (!okSig) return NextResponse.json({ ok: false, error: "Invalid Stripe signature" }, { status: 400 });
  }

  if (body.type === "checkout.session.completed") {
    const session = (body.data as Record<string, unknown>)?.object as Record<string, unknown> | undefined;
    if (!session) return NextResponse.json({ ok: false, error: "Missing session object" }, { status: 400 });
    const reportId = await reportFromCheckoutSession(session, { id: Number(store.id), slug });
    return NextResponse.json({ ok: true, report_id: reportId, duplicate: reportId == null });
  }

  // Fallback: flat sale payload (manual integrations / stub tests).
  const data = (body.data as Record<string, unknown>)?.object as Record<string, unknown> | undefined;
  const report = normalizeSaleReport(data ?? body, "webhook-stub");
  report.store_id = Number(store.id);
  report.store_slug = slug;
  const id = await insertSaleReport(report);
  return NextResponse.json({ ok: true, id, stub: true });
}

import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, sqlMain } from "../../../../lib/db";
import { getOwnerStripe, reportFromCheckoutSession, retrieveCheckoutSession } from "../../../../lib/stripe";
import { saleReportExistsForSession } from "../../../../lib/sales";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Called by the store page after Stripe redirects back (?paid=1&session_id=…).
// Retrieves the session with the owner's keys and, if paid, files the ops
// sale report (de-duplicated by session id — the webhook may also do this).
export async function GET(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get("session_id") ?? "";
  const slug = req.nextUrl.searchParams.get("slug") ?? "";
  if (!sessionId || !slug) return NextResponse.json({ ok: false, error: "session_id and slug required" }, { status: 400 });

  await ensureSchema();
  const sql = sqlMain();
  const stores = await sql`SELECT * FROM stores WHERE slug = ${slug}`;
  const store = stores[0];
  if (!store) return NextResponse.json({ ok: false, error: "Store not found" }, { status: 404 });

  if (await saleReportExistsForSession(sessionId)) {
    return NextResponse.json({ ok: true, paid: true, reported: true, already: true });
  }
  const stripe = await getOwnerStripe(Number(store.user_id));
  if (!stripe) return NextResponse.json({ ok: false, error: "Store owner has no Stripe keys saved" }, { status: 409 });

  try {
    const session = await retrieveCheckoutSession(stripe.secretKey, sessionId);
    const paid = session.payment_status === "paid";
    let reportId: number | null = null;
    if (paid) reportId = await reportFromCheckoutSession(session, { id: Number(store.id), slug });
    return NextResponse.json({ ok: true, paid, reported: reportId != null, report_id: reportId });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : "Could not verify checkout" }, { status: 502 });
  }
}

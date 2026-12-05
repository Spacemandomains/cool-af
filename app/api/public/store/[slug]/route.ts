import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, sqlMain } from "../../../../../lib/db";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(_req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  await ensureSchema();
  const sql = sqlMain();
  const stores = await sql`SELECT id, user_id, name, slug, bio, created_at FROM stores WHERE slug = ${slug}`;
  if (!stores[0]) return NextResponse.json({ ok: false, error: "Store not found" }, { status: 404 });
  const items = await sql`
    SELECT d.id, d.title, d.gender, d.category, d.region, d.season, d.fabric, d.colours,
           COALESCE(sd.sizes, d.sizes) AS sizes, d.mockup_image_url, sd.price, sd.currency
    FROM store_designs sd JOIN designs d ON d.id = sd.design_id
    WHERE sd.store_id = ${stores[0].id} ORDER BY d.created_at DESC`;
  // Checkout availability = the owner saved their own Stripe secret key.
  const keys = await sql`SELECT secret_key_enc FROM user_stripe_keys WHERE user_id = ${stores[0].user_id}`;
  const hasCheckout = !!keys[0]?.secret_key_enc;
  const { user_id: _omit, ...publicStore } = stores[0];
  return NextResponse.json({ ok: true, store: publicStore, items, has_checkout: hasCheckout });
}

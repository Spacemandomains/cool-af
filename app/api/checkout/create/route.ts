import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, sqlMain } from "../../../../lib/db";
import { createCheckoutSession, getOwnerStripe } from "../../../../lib/stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Public: a buyer starts checkout for a design in a creator's store.
// The Checkout Session is created with the STORE OWNER's own Stripe keys.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const slug = String(body?.store_slug ?? "");
  const designId = Number(body?.design_id);
  const size = String(body?.size ?? "").trim().slice(0, 40);
  if (!slug || !designId) return NextResponse.json({ ok: false, error: "Missing store or product" }, { status: 400 });
  if (!size) return NextResponse.json({ ok: false, error: "Pick a size first" }, { status: 400 });

  await ensureSchema();
  const sql = sqlMain();
  const stores = await sql`SELECT * FROM stores WHERE slug = ${slug}`;
  const store = stores[0];
  if (!store) return NextResponse.json({ ok: false, error: "Store not found" }, { status: 404 });
  const items = await sql`
    SELECT d.title, d.mockup_image_url, sd.price, sd.currency
    FROM store_designs sd JOIN designs d ON d.id = sd.design_id
    WHERE sd.store_id = ${store.id} AND sd.design_id = ${designId}`;
  const item = items[0];
  if (!item) return NextResponse.json({ ok: false, error: "That design isn't listed in this store" }, { status: 404 });
  if (item.price == null) return NextResponse.json({ ok: false, error: "This design has no price set yet", code: "no_price" }, { status: 409 });

  const stripe = await getOwnerStripe(Number(store.user_id));
  if (!stripe) {
    return NextResponse.json({ ok: false, error: "Checkout is not set up yet — this creator hasn't added their Stripe keys.", code: "checkout_not_setup" }, { status: 409 });
  }

  try {
    const session = await createCheckoutSession({
      secretKey: stripe.secretKey,
      origin: req.headers.get("origin") || req.nextUrl.origin,
      storeSlug: slug,
      storeId: Number(store.id),
      designId,
      designTitle: item.title,
      imageUrl: item.mockup_image_url,
      price: Number(item.price),
      currency: item.currency || "USD",
      size,
    });
    return NextResponse.json({ ok: true, url: session.url, session_id: session.id });
  } catch (e) {
    return NextResponse.json({ ok: false, error: `Stripe checkout failed: ${e instanceof Error ? e.message : "unknown error"}`, code: "stripe_error" }, { status: 502 });
  }
}

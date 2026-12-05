import { NextRequest, NextResponse } from "next/server";
import { requireCreator } from "../../../lib/auth";
import { ensureSchema, sqlMain } from "../../../lib/db";
import { randomToken } from "../../../lib/crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function slugify(t: string) {
  return t.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}

export async function GET() {
  const s = await requireCreator();
  if (!s) return NextResponse.json({ ok: false, error: "Login required" }, { status: 401 });
  await ensureSchema();
  const sql = sqlMain();
  const stores = await sql`SELECT * FROM stores WHERE user_id = ${s.uid}`;
  const store = stores[0] ?? null;
  let items: unknown[] = [];
  if (store) {
    items = await sql`
      SELECT d.*, sd.price, sd.currency, sd.sizes AS store_sizes FROM store_designs sd JOIN designs d ON d.id = sd.design_id
      WHERE sd.store_id = ${store.id} ORDER BY d.created_at DESC`;
  }
  const designs = await sql`SELECT id, title, category, mockup_image_url FROM designs WHERE user_id = ${s.uid} ORDER BY created_at DESC`;
  return NextResponse.json({ ok: true, store, items, designs });
}

export async function POST(req: NextRequest) {
  const s = await requireCreator();
  if (!s) return NextResponse.json({ ok: false, error: "Login required" }, { status: 401 });
  const body = await req.json().catch(() => null);
  await ensureSchema();
  const sql = sqlMain();

  if (body?.action === "add_design") {
    const stores = await sql`SELECT * FROM stores WHERE user_id = ${s.uid}`;
    if (!stores[0]) return NextResponse.json({ ok: false, error: "Create your store first" }, { status: 400 });
    const designId = Number(body.design_id);
    const price = body.price === "" || body.price == null ? null : Number(body.price);
    const sizes = String(body.sizes ?? "").trim().slice(0, 200) || null;
    const owned = await sql`SELECT id FROM designs WHERE id = ${designId} AND user_id = ${s.uid}`;
    if (!owned.length) return NextResponse.json({ ok: false, error: "Design not found" }, { status: 404 });
    await sql`
      INSERT INTO store_designs (store_id, design_id, price, currency, sizes)
      VALUES (${stores[0].id}, ${designId}, ${Number.isFinite(price as number) ? price : null}, ${String(body.currency || "USD").slice(0, 8)}, ${sizes})
      ON CONFLICT (store_id, design_id) DO UPDATE SET price = EXCLUDED.price, currency = EXCLUDED.currency, sizes = COALESCE(EXCLUDED.sizes, store_designs.sizes)`;
    return NextResponse.json({ ok: true });
  }
  if (body?.action === "remove_design") {
    const stores = await sql`SELECT id FROM stores WHERE user_id = ${s.uid}`;
    if (stores[0]) await sql`DELETE FROM store_designs WHERE store_id = ${stores[0].id} AND design_id = ${Number(body.design_id)}`;
    return NextResponse.json({ ok: true });
  }

  // Create / update the store itself (one per user in the MVP).
  const name = String(body?.name ?? "").trim().slice(0, 80);
  const bio = String(body?.bio ?? "").trim().slice(0, 500);
  if (!name) return NextResponse.json({ ok: false, error: "Give your store a name" }, { status: 400 });
  let slug = slugify(String(body?.slug || name));
  if (!slug) return NextResponse.json({ ok: false, error: "Store name needs letters or numbers for its URL" }, { status: 400 });
  const clash = await sql`SELECT user_id FROM stores WHERE slug = ${slug}`;
  if (clash.length && Number(clash[0].user_id) !== s.uid) {
    slug = `${slug}-${s.uid}`;
  }
  const rows = await sql`
    INSERT INTO stores (user_id, name, slug, bio, report_token)
    VALUES (${s.uid}, ${name}, ${slug}, ${bio}, ${randomToken(24)})
    ON CONFLICT (user_id) DO UPDATE SET name = EXCLUDED.name, slug = EXCLUDED.slug, bio = EXCLUDED.bio
    RETURNING *`;
  return NextResponse.json({ ok: true, store: rows[0] });
}

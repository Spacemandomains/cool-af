import { NextRequest, NextResponse } from "next/server";
import { getSession } from "../../../../lib/auth";
import { ensureSchema, sqlMain } from "../../../../lib/db";
import { insertSaleReport, normalizeSaleReport } from "../../../../lib/sales";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Accepts either a logged-in creator session OR a per-store report token
// (header: x-report-token, or body field report_token) so a store's checkout
// automation can post reports without a browser session.
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });

  const session = await getSession();
  const token = req.headers.get("x-report-token") || String(body.report_token ?? "");
  let store: Record<string, unknown> | null = null;

  await ensureSchema();
  const sql = sqlMain();
  if (token) {
    const rows = await sql`SELECT * FROM stores WHERE report_token = ${token}`;
    if (!rows[0]) return NextResponse.json({ ok: false, error: "Invalid report token" }, { status: 401 });
    store = rows[0];
  } else if (session?.role === "creator") {
    const rows = await sql`SELECT * FROM stores WHERE user_id = ${session.uid}`;
    store = rows[0] ?? null;
    if (!store && !body.store_slug) return NextResponse.json({ ok: false, error: "Create your store first, or include store_slug" }, { status: 400 });
  } else if (session?.role === "admin") {
    // admin may post on behalf of any store by slug
    if (body.store_slug) {
      const rows = await sql`SELECT * FROM stores WHERE slug = ${String(body.store_slug)}`;
      store = rows[0] ?? null;
    }
  } else {
    return NextResponse.json({ ok: false, error: "Login or a store report token is required" }, { status: 401 });
  }

  const report = normalizeSaleReport(body, token ? "api-token" : "manual");
  if (store) {
    report.store_id = Number(store.id);
    report.store_slug = String(store.slug);
    // Fill design facts from the saved design when only an id is given.
    if (report.design_id && (!report.design_title || !report.image_url)) {
      const d = await sql`SELECT title, mockup_image_url, colours, sizes, fabric FROM designs WHERE id = ${report.design_id}`;
      if (d[0]) {
        report.design_title ??= d[0].title;
        report.image_url ??= d[0].mockup_image_url;
        report.colour ??= d[0].colours;
        report.sizes ??= d[0].sizes;
        report.fabric ??= d[0].fabric;
      }
    }
  }
  const id = await insertSaleReport(report);
  return NextResponse.json({ ok: true, id });
}

import { ensureReportsSchema, saleReportsTable, sqlReports } from "./db";

export type SaleReportInput = {
  store_id?: number | null;
  store_slug?: string | null;
  design_id?: number | null;
  design_title?: string | null;
  image_url?: string | null;
  colour?: string | null;
  sizes?: string | null;
  fabric?: string | null;
  price?: number | null;
  currency?: string | null;
  buyer_email?: string | null;
  ship_name?: string | null;
  ship_address?: string | null;
  ship_city?: string | null;
  ship_state?: string | null;
  ship_zip?: string | null;
  ship_country?: string | null;
  source?: string;
  stripe_session_id?: string | null;
};

const s = (v: unknown) => {
  const t = String(v ?? "").trim();
  return t ? t.slice(0, 500) : null;
};

export function normalizeSaleReport(body: Record<string, unknown>, source: string): SaleReportInput {
  const ship = (body.shipping ?? body.customer_shipping ?? {}) as Record<string, unknown>;
  const num = (v: unknown) => {
    const n = Number(v);
    return Number.isFinite(n) && v !== "" && v != null ? n : null;
  };
  const int = (v: unknown) => {
    const n = Number(v);
    return Number.isInteger(n) ? n : null;
  };
  return {
    store_id: int(body.store_id),
    store_slug: s(body.store_slug),
    design_id: int(body.design_id),
    design_title: s(body.design_title ?? body.design),
    image_url: s(body.image_url ?? body.image),
    colour: s(body.colour ?? body.color),
    sizes: s(body.sizes ?? body.size),
    fabric: s(body.fabric ?? body.fabric_used),
    price: num(body.price ?? body.amount),
    currency: s(body.currency) ?? "USD",
    buyer_email: s(body.buyer_email ?? body.customer_email),
    ship_name: s(body.ship_name ?? ship.name),
    ship_address: s(body.ship_address ?? ship.address ?? ship.line1),
    ship_city: s(body.ship_city ?? ship.city),
    ship_state: s(body.ship_state ?? ship.state),
    ship_zip: s(body.ship_zip ?? ship.zip ?? ship.postal_code),
    ship_country: s(body.ship_country ?? ship.country),
    source,
  };
}

export async function insertSaleReport(r: SaleReportInput): Promise<number> {
  await ensureReportsSchema();
  const sql = sqlReports();
  const table = saleReportsTable();
  const rows = await sql.query(
    `INSERT INTO ${table} (store_id, store_slug, design_id, design_title, image_url, colour, sizes, fabric, price, currency, buyer_email, ship_name, ship_address, ship_city, ship_state, ship_zip, ship_country, source, stripe_session_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19) RETURNING id`,
    [
      r.store_id ?? null, r.store_slug ?? null, r.design_id ?? null, r.design_title ?? null,
      r.image_url ?? null, r.colour ?? null, r.sizes ?? null, r.fabric ?? null,
      r.price ?? null, r.currency ?? "USD", r.buyer_email ?? null, r.ship_name ?? null,
      r.ship_address ?? null, r.ship_city ?? null, r.ship_state ?? null, r.ship_zip ?? null,
      r.ship_country ?? null, r.source ?? "manual", r.stripe_session_id ?? null,
    ],
  );
  return Number(rows[0].id);
}

export async function saleReportExistsForSession(sessionId: string): Promise<boolean> {
  await ensureReportsSchema();
  const sql = sqlReports();
  const table = saleReportsTable();
  const rows = await sql.query(`SELECT id FROM ${table} WHERE stripe_session_id = $1 LIMIT 1`, [sessionId]);
  return rows.length > 0;
}

export async function listSaleReports(limit = 200) {
  await ensureReportsSchema();
  const sql = sqlReports();
  const table = saleReportsTable();
  return sql.query(`SELECT * FROM ${table} ORDER BY created_at DESC LIMIT $1`, [limit]);
}

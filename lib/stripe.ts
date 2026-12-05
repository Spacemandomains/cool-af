import crypto from "crypto";
import { decryptSecret } from "./crypto";
import { ensureSchema, sqlMain } from "./db";
import { insertSaleReport, saleReportExistsForSession, type SaleReportInput } from "./sales";

// Countries offered in Stripe Checkout shipping_address_collection.
const SHIP_COUNTRIES = ["US", "CA", "GB", "AU", "NG", "GH", "KE", "ZA", "DE", "FR", "ES", "IT", "NL", "IE", "SE", "NO", "DK", "IN", "PH", "TH", "VN", "ID", "MY", "SG", "JP", "KR", "BR", "MX", "AE", "NZ", "CH", "BE", "AT", "PT", "PL"];

export type OwnerStripe = {
  secretKey: string;
  publishableKey: string | null;
  webhookSecret: string | null;
};

/** Load + decrypt a store owner's own Stripe keys. Returns null when unset. */
export async function getOwnerStripe(userId: number): Promise<OwnerStripe | null> {
  await ensureSchema();
  const sql = sqlMain();
  const rows = await sql`SELECT publishable_key, secret_key_enc, webhook_secret_enc FROM user_stripe_keys WHERE user_id = ${userId}`;
  const row = rows[0];
  if (!row?.secret_key_enc) return null;
  const secretKey = decryptSecret(row.secret_key_enc);
  if (!secretKey) return null;
  return {
    secretKey,
    publishableKey: row.publishable_key ?? null,
    webhookSecret: row.webhook_secret_enc ? decryptSecret(row.webhook_secret_enc) : null,
  };
}

function formEncode(obj: Record<string, string>): string {
  return Object.entries(obj).map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join("&");
}

async function stripeFetch(secretKey: string, path: string, init: RequestInit = {}): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
  const res = await fetch(`https://api.stripe.com${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${secretKey}`, "Content-Type": "application/x-www-form-urlencoded", ...(init.headers ?? {}) },
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { ok: res.ok, status: res.status, data };
}

export async function createCheckoutSession(args: {
  secretKey: string;
  origin: string;
  storeSlug: string;
  storeId: number;
  designId: number;
  designTitle: string;
  imageUrl?: string | null;
  price: number;
  currency: string;
  size: string;
}): Promise<{ url: string; id: string }> {
  const params: Record<string, string> = {
    mode: "payment",
    success_url: `${args.origin}/s/${args.storeSlug}?paid=1&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${args.origin}/s/${args.storeSlug}?cancelled=1`,
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": args.currency.toLowerCase(),
    "line_items[0][price_data][unit_amount]": String(Math.round(args.price * 100)),
    "line_items[0][price_data][product_data][name]": `${args.designTitle} (Size: ${args.size})`,
    "metadata[design_id]": String(args.designId),
    "metadata[store_id]": String(args.storeId),
    "metadata[store_slug]": args.storeSlug,
    "metadata[size]": args.size,
  };
  if (args.imageUrl && /^https?:\/\//.test(args.imageUrl)) {
    params["line_items[0][price_data][product_data][images][0]"] = args.imageUrl;
  }
  SHIP_COUNTRIES.forEach((c, i) => {
    params[`shipping_address_collection[allowed_countries][${i}]`] = c;
  });

  const { ok, status, data } = await stripeFetch(args.secretKey, "/v1/checkout/sessions", { method: "POST", body: formEncode(params) });
  if (!ok || !data.url) {
    const err = (data.error as { message?: string } | undefined)?.message || `Stripe returned HTTP ${status}`;
    throw new Error(err);
  }
  return { url: String(data.url), id: String(data.id) };
}

export async function retrieveCheckoutSession(secretKey: string, sessionId: string): Promise<Record<string, unknown>> {
  const { ok, status, data } = await stripeFetch(secretKey, `/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, { method: "GET", headers: { "Content-Type": "application/x-www-form-urlencoded" } });
  if (!ok) {
    const err = (data.error as { message?: string } | undefined)?.message || `Stripe returned HTTP ${status}`;
    throw new Error(err);
  }
  return data;
}

/** Verify a Stripe webhook signature (when the owner saved a webhook secret). */
export function verifyStripeSignature(rawBody: string, sigHeader: string | null, secret: string, toleranceSec = 300): boolean {
  if (!sigHeader) return false;
  const parts = Object.fromEntries(sigHeader.split(",").map((p) => { const i = p.indexOf("="); return [p.slice(0, i), p.slice(i + 1)]; }));
  const t = parts["t"];
  const v1 = parts["v1"];
  if (!t || !v1) return false;
  if (Math.abs(Date.now() / 1000 - Number(t)) > toleranceSec) return false;
  const expected = crypto.createHmac("sha256", secret).update(`${t}.${rawBody}`).digest("hex");
  const a = Buffer.from(v1);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

type StripeAddress = { line1?: string; line2?: string; city?: string; state?: string; postal_code?: string; country?: string };
type ShippingDetails = { name?: string; address?: StripeAddress };

/**
 * Build + insert the ops sale report for a completed Checkout Session.
 * De-duplicated by Stripe session id. Returns the report id, or null when
 * the session isn't paid or a report already exists.
 */
export async function reportFromCheckoutSession(session: Record<string, unknown>, store: { id: number; slug: string }): Promise<number | null> {
  const sessionId = String(session.id ?? "");
  if (!sessionId) return null;
  if (session.payment_status !== "paid" && session.status !== "complete") return null;
  if (await saleReportExistsForSession(sessionId)) return null;

  const metadata = (session.metadata ?? {}) as Record<string, string>;
  const collected = (session.collected_information ?? {}) as { shipping_details?: ShippingDetails };
  const shipping: ShippingDetails =
    (session.shipping_details as ShippingDetails) ?? collected.shipping_details ?? {};
  const addr = shipping.address ?? {};
  const customer = (session.customer_details ?? {}) as { email?: string };
  const designId = Number(metadata.design_id) || null;

  const report: SaleReportInput = {
    store_id: store.id,
    store_slug: store.slug,
    design_id: designId,
    price: session.amount_total != null ? Number(session.amount_total) / 100 : null,
    currency: String(session.currency ?? "usd").toUpperCase(),
    buyer_email: customer.email ?? (session.customer_email as string) ?? null,
    sizes: metadata.size ?? null,
    ship_name: shipping.name ?? null,
    ship_address: [addr.line1, addr.line2].filter(Boolean).join(", ") || null,
    ship_city: addr.city ?? null,
    ship_state: addr.state ?? null,
    ship_zip: addr.postal_code ?? null,
    ship_country: addr.country ?? null,
    source: "stripe-checkout",
    stripe_session_id: sessionId,
  };

  // Fill design facts (image / fabric / colours / title) from the saved design.
  if (designId) {
    await ensureSchema();
    const sql = sqlMain();
    const d = await sql`SELECT title, mockup_image_url, colours, fabric FROM designs WHERE id = ${designId}`;
    if (d[0]) {
      report.design_title = d[0].title;
      report.image_url = d[0].mockup_image_url;
      report.colour = d[0].colours;
      report.fabric = d[0].fabric;
    }
  }

  try {
    return await insertSaleReport(report);
  } catch (e) {
    // Unique index race: another delivery of the same event got there first.
    if (await saleReportExistsForSession(sessionId)) return null;
    throw e;
  }
}

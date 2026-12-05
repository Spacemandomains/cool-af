import { NextRequest, NextResponse } from "next/server";
import { requireCreator } from "../../../../lib/auth";
import { ensureSchema, sqlMain } from "../../../../lib/db";
import { encryptSecret, last4 } from "../../../../lib/crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const s = await requireCreator();
  if (!s) return NextResponse.json({ ok: false, error: "Login required" }, { status: 401 });
  await ensureSchema();
  const sql = sqlMain();
  const rows = await sql`SELECT publishable_key, secret_key_last4, webhook_secret_last4, updated_at FROM user_stripe_keys WHERE user_id = ${s.uid}`;
  return NextResponse.json({ ok: true, stripe: rows[0] ?? null });
}

export async function POST(req: NextRequest) {
  const s = await requireCreator();
  if (!s) return NextResponse.json({ ok: false, error: "Login required" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const publishable = String(body?.publishable_key ?? "").trim().slice(0, 200);
  const secret = String(body?.secret_key ?? "").trim();
  const webhookSecret = String(body?.webhook_secret ?? "").trim();
  if (!publishable && !secret && !webhookSecret) return NextResponse.json({ ok: false, error: "Paste at least one key" }, { status: 400 });
  if (publishable && !publishable.startsWith("pk_")) return NextResponse.json({ ok: false, error: "Publishable key should start with pk_" }, { status: 400 });
  if (secret && !(secret.startsWith("sk_") || secret.startsWith("rk_"))) return NextResponse.json({ ok: false, error: "Secret key should start with sk_ or rk_" }, { status: 400 });
  if (webhookSecret && !webhookSecret.startsWith("whsec_")) return NextResponse.json({ ok: false, error: "Webhook secret should start with whsec_" }, { status: 400 });
  await ensureSchema();
  const sql = sqlMain();

  // Make sure a row exists, then update only the fields that were provided.
  await sql`
    INSERT INTO user_stripe_keys (user_id, updated_at) VALUES (${s.uid}, now())
    ON CONFLICT (user_id) DO NOTHING`;
  if (publishable) {
    await sql`UPDATE user_stripe_keys SET publishable_key = ${publishable}, updated_at = now() WHERE user_id = ${s.uid}`;
  }
  if (secret) {
    await sql`UPDATE user_stripe_keys SET secret_key_enc = ${encryptSecret(secret)}, secret_key_last4 = ${last4(secret)}, updated_at = now() WHERE user_id = ${s.uid}`;
  }
  if (webhookSecret) {
    await sql`UPDATE user_stripe_keys SET webhook_secret_enc = ${encryptSecret(webhookSecret)}, webhook_secret_last4 = ${last4(webhookSecret)}, updated_at = now() WHERE user_id = ${s.uid}`;
  }
  const rows = await sql`SELECT publishable_key, secret_key_last4, webhook_secret_last4, updated_at FROM user_stripe_keys WHERE user_id = ${s.uid}`;
  return NextResponse.json({ ok: true, stripe: rows[0] });
}

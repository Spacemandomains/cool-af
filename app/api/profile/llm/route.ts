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
  const rows = await sql`SELECT provider, model, base_url, api_key_last4, updated_at FROM user_llm_profiles WHERE user_id = ${s.uid}`;
  return NextResponse.json({ ok: true, profile: rows[0] ?? null });
}

export async function POST(req: NextRequest) {
  const s = await requireCreator();
  if (!s) return NextResponse.json({ ok: false, error: "Login required" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const provider = String(body?.provider ?? "").trim();
  const model = String(body?.model ?? "").trim().slice(0, 120);
  const baseUrl = String(body?.base_url ?? "").trim().slice(0, 300) || null;
  const apiKey = String(body?.api_key ?? "").trim();
  if (!provider) return NextResponse.json({ ok: false, error: "Pick a provider" }, { status: 400 });
  await ensureSchema();
  const sql = sqlMain();
  if (apiKey) {
    // Key is encrypted at rest; only provider/model/last4 are ever returned.
    await sql`
      INSERT INTO user_llm_profiles (user_id, provider, model, base_url, api_key_enc, api_key_last4, updated_at)
      VALUES (${s.uid}, ${provider}, ${model}, ${baseUrl}, ${encryptSecret(apiKey)}, ${last4(apiKey)}, now())
      ON CONFLICT (user_id) DO UPDATE SET provider = EXCLUDED.provider, model = EXCLUDED.model, base_url = EXCLUDED.base_url, api_key_enc = EXCLUDED.api_key_enc, api_key_last4 = EXCLUDED.api_key_last4, updated_at = now()`;
  } else {
    // Update provider/model only, keep the stored key.
    await sql`
      INSERT INTO user_llm_profiles (user_id, provider, model, base_url, api_key_enc, api_key_last4, updated_at)
      SELECT ${s.uid}, ${provider}, ${model}, ${baseUrl}, api_key_enc, api_key_last4, now() FROM user_llm_profiles WHERE user_id = ${s.uid}
      ON CONFLICT (user_id) DO UPDATE SET provider = EXCLUDED.provider, model = EXCLUDED.model, base_url = EXCLUDED.base_url, updated_at = now()`;
    const check = await sql`SELECT user_id FROM user_llm_profiles WHERE user_id = ${s.uid}`;
    if (!check.length) return NextResponse.json({ ok: false, error: "Paste your API key to save your LLM profile" }, { status: 400 });
  }
  const rows = await sql`SELECT provider, model, base_url, api_key_last4, updated_at FROM user_llm_profiles WHERE user_id = ${s.uid}`;
  return NextResponse.json({ ok: true, profile: rows[0] });
}

export async function DELETE() {
  const s = await requireCreator();
  if (!s) return NextResponse.json({ ok: false, error: "Login required" }, { status: 401 });
  await ensureSchema();
  const sql = sqlMain();
  await sql`DELETE FROM user_llm_profiles WHERE user_id = ${s.uid}`;
  return NextResponse.json({ ok: true });
}

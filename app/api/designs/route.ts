import { NextRequest, NextResponse } from "next/server";
import { requireCreator } from "../../../lib/auth";
import { ensureSchema, sqlMain } from "../../../lib/db";
import { decryptSecret } from "../../../lib/crypto";
import { generateBrief } from "../../../lib/llm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const s = await requireCreator();
  if (!s) return NextResponse.json({ ok: false, error: "Login required" }, { status: 401 });
  await ensureSchema();
  const sql = sqlMain();
  const rows = await sql`SELECT * FROM designs WHERE user_id = ${s.uid} ORDER BY created_at DESC`;
  return NextResponse.json({ ok: true, designs: rows });
}

export async function POST(req: NextRequest) {
  const s = await requireCreator();
  if (!s) return NextResponse.json({ ok: false, error: "Login required" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const input = {
    prompt: String(body?.prompt ?? "").trim().slice(0, 1000),
    gender: String(body?.gender ?? "").trim().slice(0, 40),
    category: String(body?.category ?? "").trim().slice(0, 40),
    region: String(body?.region ?? "").trim().slice(0, 120),
    season: String(body?.season ?? "").trim().slice(0, 40),
  };
  const pastedImage = String(body?.mockup_image_url ?? "").trim().slice(0, 1000);
  if (!input.prompt) return NextResponse.json({ ok: false, error: "Describe the piece you want to design" }, { status: 400 });

  await ensureSchema();
  const sql = sqlMain();
  const profRows = await sql`SELECT provider, model, base_url, api_key_enc FROM user_llm_profiles WHERE user_id = ${s.uid}`;
  let profile = null;
  if (profRows[0]) {
    const key = decryptSecret(profRows[0].api_key_enc);
    if (key) profile = { provider: profRows[0].provider, model: profRows[0].model, base_url: profRows[0].base_url, apiKey: key };
  }

  const brief = await generateBrief(profile, input);
  const mockup = pastedImage || `${req.nextUrl.origin}/api/mockup?title=${encodeURIComponent(brief.title)}&category=${encodeURIComponent(input.category)}`;

  const rows = await sql`
    INSERT INTO designs (user_id, title, prompt, gender, category, region, season, fabric, colours, sizes, mockup_image_url, brief, source)
    VALUES (${s.uid}, ${brief.title}, ${input.prompt}, ${input.gender}, ${input.category}, ${input.region}, ${input.season}, ${brief.fabric}, ${brief.colours}, ${brief.sizes}, ${mockup}, ${brief.brief}, ${brief.source})
    RETURNING *`;
  return NextResponse.json({ ok: true, design: rows[0], generated_by: brief.source });
}

import { NextResponse } from "next/server";
import { getSession, getUserById } from "../../../../lib/auth";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  const s = await getSession();
  if (!s) return NextResponse.json({ ok: false }, { status: 401 });
  if (s.role === "admin") return NextResponse.json({ ok: true, role: "admin", username: s.username });
  const user = await getUserById(s.uid).catch(() => null);
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  return NextResponse.json({ ok: true, role: "creator", username: user.username, display_name: user.display_name });
}

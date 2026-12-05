import { NextRequest, NextResponse } from "next/server";
import { isAdminCredentials, setSessionCookie, adminUsername } from "../../../../lib/auth";
export const runtime = "nodejs";
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const username = String(body?.username ?? "");
  const password = String(body?.password ?? "");
  if (!isAdminCredentials(username, password)) {
    return NextResponse.json({ ok: false, error: "Invalid admin credentials" }, { status: 401 });
  }
  await setSessionCookie({ uid: 0, username: adminUsername(), role: "admin" });
  return NextResponse.json({ ok: true });
}

import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// DEPRECATED (2026-12-15): the central x402 payment ledger moved to the
// wilfredleeagentslive project (dedicated Neon DB agents-payment-ledger).
// This route is now a proxy shim so any agent still posting to the old
// coolafapp URL keeps attributing payments in the new ledger. The old
// cool-af-db history is untouched and no longer read or written here.
const NEW_LEDGER_URL =
  "https://wilfredleeagentslive.vercel.app/api/payment-log";

async function proxy(init?: RequestInit): Promise<NextResponse> {
  let upstream: Response;
  try {
    upstream = await fetch(NEW_LEDGER_URL, { ...init, cache: "no-store" });
  } catch {
    return NextResponse.json(
      { ok: false, error: "ledger upstream unreachable" },
      { status: 502, headers: { "x-ledger-moved": NEW_LEDGER_URL } },
    );
  }
  const body = await upstream.text();
  return new NextResponse(body, {
    status: upstream.status,
    headers: {
      "content-type":
        upstream.headers.get("content-type") ?? "application/json",
      "x-ledger-moved": NEW_LEDGER_URL,
      Deprecation: "true",
    },
  });
}

export async function GET() {
  return proxy();
}

export async function POST(req: NextRequest) {
  const body = await req.text();
  return proxy({
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
  });
}

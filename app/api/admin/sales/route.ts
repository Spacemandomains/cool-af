import { NextResponse } from "next/server";
import { requireAdmin } from "../../../../lib/auth";
import { listSaleReports } from "../../../../lib/sales";
import { usingSeparateReportsDb } from "../../../../lib/db";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ ok: false, error: "Admin only" }, { status: 403 });
  const reports = await listSaleReports();
  return NextResponse.json({ ok: true, reports, separate_db: usingSeparateReportsDb() });
}

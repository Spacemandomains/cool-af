"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { pageStyle, wrapStyle, cardStyle, btnGhost, errStyle, mutedStyle } from "../../../lib/ui";

type Report = Record<string, string | number | null>;

export default function AdminSalesPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [separateDb, setSeparateDb] = useState<boolean | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/sales").then(async (r) => {
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ok) { setError(d.error || "Admin login required"); return; }
      setReports(d.reports); setSeparateDb(d.separate_db);
    }).catch(() => setError("Could not load reports"));
  }, []);

  return (
    <div style={pageStyle}><main style={wrapStyle}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <h1 style={{ fontSize: 30, fontWeight: 900, margin: 0 }}>Sale reports (ops)</h1>
        <Link href="/admin" style={btnGhost}>← Admin</Link>
      </div>
      <p style={mutedStyle}>
        Reports land in the {separateDb ? "separate ops Neon database (REPORTS_DATABASE_URL)" : "ops schema of the main database (set REPORTS_DATABASE_URL to split them into their own Neon DB)"}.
      </p>
      {error ? <p style={errStyle}>{error} — <Link href="/admin">log in at /admin</Link></p> : null}
      {reports.length === 0 && !error ? <p style={mutedStyle}>No sale reports yet.</p> : reports.map((r) => (
        <article key={String(r.id)} style={cardStyle}>
          <strong>{String(r.design_title || "Untitled item")}</strong> — {r.price != null ? `${r.currency || "USD"} ${r.price}` : "price n/a"} · store: {String(r.store_slug || "—")} · via {String(r.source || "manual")}
          <div style={{ fontSize: 14, marginTop: 8, lineHeight: 1.7 }}>
            {r.image_url ? <div>Image: <a href={String(r.image_url)} target="_blank" rel="noreferrer">{String(r.image_url)}</a></div> : null}
            <div>Colour: {String(r.colour || "—")} · Sizes: {String(r.sizes || "—")} · Fabric: {String(r.fabric || "—")}</div>
            <div>Buyer: {String(r.buyer_email || "—")}</div>
            <div>Ship to: {[r.ship_name, r.ship_address, r.ship_city, r.ship_state, r.ship_zip, r.ship_country].filter(Boolean).join(", ") || "—"}</div>
            <div style={{ color: "#8a8071", fontSize: 12 }}>{String(r.created_at || "")}</div>
          </div>
        </article>
      ))}
    </main></div>
  );
}

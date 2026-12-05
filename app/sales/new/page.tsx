"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Nav from "../../components/Nav";
import { pageStyle, wrapStyle, cardStyle, inputStyle, labelStyle, btnStyle, errStyle, mutedStyle } from "../../../lib/ui";

const FIELDS: Array<[string, string, string?]> = [
  ["design_title", "Clothing item / design title"],
  ["image_url", "Image URL of the clothing"],
  ["colour", "Colour"],
  ["sizes", "Size(s) sold", "e.g. M, L"],
  ["fabric", "Fabric used"],
  ["price", "Price", "e.g. 85.00"],
  ["currency", "Currency", "USD"],
  ["buyer_email", "Buyer email"],
  ["ship_name", "Customer name (shipping)"],
  ["ship_address", "Shipping address"],
  ["ship_city", "Shipping city"],
  ["ship_state", "Shipping state"],
  ["ship_zip", "Shipping ZIP / postcode"],
  ["ship_country", "Shipping country"],
];

export default function NewSalePage() {
  const router = useRouter();
  const [me, setMe] = useState("");
  const [form, setForm] = useState<Record<string, string>>({ currency: "USD" });
  const [error, setError] = useState("");
  const [done, setDone] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [designs, setDesigns] = useState<Array<{ id: number; title: string }>>([]);
  const [designId, setDesignId] = useState("");

  useEffect(() => {
    fetch("/api/auth/me").then(async (r) => { if (!r.ok) router.push("/login"); else { const d = await r.json(); setMe(d.username); } }).catch(() => router.push("/login"));
    fetch("/api/designs").then((r) => r.json()).then((d) => { if (d.ok) setDesigns(d.designs); }).catch(() => {});
  }, [router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setDone(null);
    const payload: Record<string, unknown> = { ...form, price: form.price ? Number(form.price) : null };
    if (designId) payload.design_id = Number(designId);
    const res = await fetch("/api/sales/report", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok || !d.ok) { setError(d.error || "Could not submit report"); return; }
    setDone(d.id);
    setForm({ currency: "USD" }); setDesignId("");
  }

  return (
    <div style={pageStyle}><main style={wrapStyle}>
      <Nav username={me} />
      <h1 style={{ fontSize: 32, fontWeight: 900, margin: "4px 0" }}>Report a sale 📦</h1>
      <p style={mutedStyle}>After each sale, send Cool AF ops the report: the clothing image, colour, sizes, fabric used, and the customer's shipping details. It goes to the separate ops database — not your store database.</p>
      <form onSubmit={submit} style={cardStyle}>
        {designs.length ? (
          <>
            <label style={labelStyle}>Link to a saved design (auto-fills image / colour / sizes / fabric)</label>
            <select style={inputStyle} value={designId} onChange={(e) => setDesignId(e.target.value)}>
              <option value="">None — type it in below</option>
              {designs.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
            </select>
          </>
        ) : null}
        {FIELDS.map(([key, label, ph]) => (
          <div key={key}>
            <label style={labelStyle}>{label}</label>
            <input style={inputStyle} value={form[key] || ""} onChange={(e) => setForm({ ...form, [key]: e.target.value })} placeholder={ph || ""} type={key === "price" ? "number" : key === "buyer_email" ? "email" : "text"} step={key === "price" ? "0.01" : undefined} min={key === "price" ? "0" : undefined} />
          </div>
        ))}
        {error ? <p style={errStyle}>{error}</p> : null}
        {done ? <p style={{ color: "#1a7f37", fontWeight: 700, fontSize: 14 }}>Report sent to ops ✓ (report #{done})</p> : null}
        <button style={btnStyle} disabled={busy}>{busy ? "Sending…" : "Send sale report"}</button>
      </form>
    </main></div>
  );
}

"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Nav from "../components/Nav";
import { pageStyle, wrapStyle, cardStyle, inputStyle, labelStyle, btnStyle, btnGhost, errStyle, mutedStyle } from "../../lib/ui";

type Store = { id: number; name: string; slug: string; bio: string; report_token: string };
type Item = { id: number; title: string; category: string; mockup_image_url: string | null; price: number | null; currency: string; store_sizes: string | null; sizes: string };
type DesignOption = { id: number; title: string; category: string };

export default function StorePage() {
  const router = useRouter();
  const [me, setMe] = useState("");
  const [store, setStore] = useState<Store | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [designs, setDesigns] = useState<DesignOption[]>([]);
  const [form, setForm] = useState({ name: "", slug: "", bio: "" });
  const [pick, setPick] = useState("");
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [sizesOffered, setSizesOffered] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await fetch("/api/store");
    if (!r.ok) { router.push("/login"); return; }
    const d = await r.json();
    setStore(d.store); setItems(d.items); setDesigns(d.designs);
    if (d.store) setForm({ name: d.store.name, slug: d.store.slug, bio: d.store.bio });
  }, [router]);

  useEffect(() => {
    fetch("/api/auth/me").then(async (r) => { if (!r.ok) router.push("/login"); else { const d = await r.json(); setMe(d.username); } }).catch(() => router.push("/login"));
    load();
  }, [load, router]);

  async function saveStore(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    const res = await fetch("/api/store", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok || !d.ok) { setError(d.error || "Could not save store"); return; }
    load();
  }

  async function act(action: string, design_id: number, extra: Record<string, unknown> = {}) {
    await fetch("/api/store", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, design_id, ...extra }) });
    load();
  }

  return (
    <div style={pageStyle}><main style={wrapStyle}>
      <Nav username={me} />
      <h1 style={{ fontSize: 32, fontWeight: 900, margin: "4px 0" }}>My Store 🛍️</h1>
      <p style={mutedStyle}>One store per creator in the MVP. Add your saved designs, set prices, and share your public link.</p>

      <form onSubmit={saveStore} style={cardStyle}>
        <h2 style={{ marginTop: 0 }}>{store ? "Store settings" : "Create your store"}</h2>
        <label style={labelStyle}>Store name</label>
        <input style={inputStyle} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Maya's Fits" required />
        <label style={labelStyle}>Store URL slug</label>
        <input style={inputStyle} value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="e.g. mayas-fits (blank = from name)" />
        <label style={labelStyle}>Bio</label>
        <textarea style={{ ...inputStyle, minHeight: 60 }} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="What do you sell, and who is it for?" />
        {error ? <p style={errStyle}>{error}</p> : null}
        <button style={btnStyle} disabled={busy}>{busy ? "Saving…" : store ? "Save store" : "Create store"}</button>
        {store ? <p style={{ marginTop: 14, fontSize: 14 }}>Public page: <Link href={`/s/${store.slug}`} style={{ fontWeight: 800 }}>/s/{store.slug}</Link></p> : null}
      </form>

      {store ? (
        <>
          <section style={cardStyle}>
            <h2 style={{ marginTop: 0 }}>Add a design</h2>
            {designs.length === 0 ? <p style={mutedStyle}>No designs yet — create one in the <Link href="/design">Design Studio</Link> first.</p> : (
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <select style={{ ...inputStyle, flex: "2 1 200px", marginBottom: 0 }} value={pick} onChange={(e) => setPick(e.target.value)}>
                  <option value="">Pick a design…</option>
                  {designs.map((d) => <option key={d.id} value={d.id}>{d.title} ({d.category})</option>)}
                </select>
                <input style={{ ...inputStyle, flex: "1 1 110px", marginBottom: 0 }} type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Price" />
                <input style={{ ...inputStyle, flex: "0 1 80px", marginBottom: 0 }} value={currency} onChange={(e) => setCurrency(e.target.value.toUpperCase().slice(0, 3))} placeholder="USD" aria-label="Currency" />
                <input style={{ ...inputStyle, flex: "2 1 180px", marginBottom: 0 }} value={sizesOffered} onChange={(e) => setSizesOffered(e.target.value)} placeholder="Sizes offered, e.g. S, M, L, XL" aria-label="Sizes offered" />
                <button style={btnStyle} onClick={() => { if (pick) act("add_design", Number(pick), { price: price === "" ? null : Number(price), currency, sizes: sizesOffered }); }}>Add to store</button>
              </div>
            )}
          </section>

          <section style={cardStyle}>
            <h2 style={{ marginTop: 0 }}>In your store ({items.length})</h2>
            {items.length === 0 ? <p style={mutedStyle}>Nothing listed yet.</p> : items.map((d) => (
              <div key={d.id} style={{ display: "flex", gap: 12, alignItems: "center", padding: "8px 0", borderBottom: "1px solid #eee3d0", flexWrap: "wrap" }}>
                {d.mockup_image_url ? <img src={d.mockup_image_url} alt={d.title} style={{ width: 52, height: 52, objectFit: "cover", borderRadius: 10, border: "2px solid #17130e" }} /> : null}
                <span style={{ flex: 1 }}><strong>{d.title}</strong> — {d.price != null ? `${d.currency} ${d.price}` : "no price set"} · sizes: {d.store_sizes || d.sizes || "—"}</span>
                <button style={btnGhost} onClick={() => act("remove_design", d.id)}>Remove</button>
              </div>
            ))}
          </section>

          <section style={cardStyle}>
            <h2 style={{ marginTop: 0 }}>Sale report token</h2>
            <p style={mutedStyle}>Automations can post a sale report to <code>POST /api/sales/report</code> with header <code>x-report-token</code> set to this value — no login needed. Keep it private.</p>
            <code style={{ wordBreak: "break-all", fontSize: 13, background: "#FFF8EE", padding: "8px 10px", borderRadius: 8, display: "block", border: "2px solid #17130e" }}>{store.report_token}</code>
          </section>
        </>
      ) : null}
    </main></div>
  );
}

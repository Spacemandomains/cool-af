"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Nav from "../components/Nav";
import { pageStyle, wrapStyle, cardStyle, inputStyle, labelStyle, btnStyle, errStyle, mutedStyle } from "../../lib/ui";

type Design = {
  id: number; title: string; prompt: string; gender: string; category: string; region: string; season: string;
  fabric: string; colours: string; sizes: string; mockup_image_url: string | null; brief: string; source: string; created_at: string;
};

const CATEGORIES = ["streetwear", "leisure", "summer wear", "formal", "active", "outerwear", "other"];
const GENDERS = ["women", "men", "unisex", "kids"];
const SEASONS = ["spring", "summer", "autumn", "winter", "year-round"];

export default function DesignPage() {
  const router = useRouter();
  const [me, setMe] = useState("");
  const [designs, setDesigns] = useState<Design[]>([]);
  const [form, setForm] = useState({ prompt: "", gender: "unisex", category: "streetwear", region: "", season: "summer", mockup_image_url: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [hasLlm, setHasLlm] = useState(false);

  const load = useCallback(async () => {
    const r = await fetch("/api/designs");
    if (!r.ok) { router.push("/login"); return; }
    const d = await r.json();
    setDesigns(d.designs);
  }, [router]);

  useEffect(() => {
    fetch("/api/auth/me").then(async (r) => { if (!r.ok) router.push("/login"); else { const d = await r.json(); setMe(d.username); } }).catch(() => router.push("/login"));
    load();
    fetch("/api/profile/llm").then((r) => r.json()).then((d) => setHasLlm(!!d.profile)).catch(() => {});
  }, [load, router]);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function generate(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setNotice("");
    const res = await fetch("/api/designs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok || !d.ok) { setError(d.error || "Generation failed"); return; }
    setNotice(d.generated_by === "llm" ? "Brief written by your connected LLM ✓" : "Brief built from the Cool AF template (connect your LLM in Settings for AI-written briefs).");
    setForm((f) => ({ ...f, prompt: "", mockup_image_url: "" }));
    load();
  }

  return (
    <div style={pageStyle}><main style={wrapStyle}>
      <Nav username={me} />
      <h1 style={{ fontSize: 32, fontWeight: 900, margin: "4px 0" }}>Design Studio 🎨</h1>
      <p style={mutedStyle}>Describe the piece. Cool AF picks fabric for the region and season you're selling in, colours, and sizes — {hasLlm ? "using your connected LLM." : "using the built-in template until you connect your own LLM in Settings."}</p>

      <form onSubmit={generate} style={cardStyle}>
        <label style={labelStyle}>What are you designing?</label>
        <textarea style={{ ...inputStyle, minHeight: 80 }} value={form.prompt} onChange={set("prompt")} placeholder="e.g. Oversized graphic hoodie with a sunset palm print for beach towns" required />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10 }}>
          <div><label style={labelStyle}>Gender</label>
            <select style={inputStyle} value={form.gender} onChange={set("gender")}>{GENDERS.map((g) => <option key={g}>{g}</option>)}</select></div>
          <div><label style={labelStyle}>Category</label>
            <select style={inputStyle} value={form.category} onChange={set("category")}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
          <div><label style={labelStyle}>Season</label>
            <select style={inputStyle} value={form.season} onChange={set("season")}>{SEASONS.map((s) => <option key={s}>{s}</option>)}</select></div>
        </div>
        <label style={labelStyle}>Selling region / country</label>
        <input style={inputStyle} value={form.region} onChange={set("region")} placeholder="e.g. Lagos, Nigeria · Miami, USA · London, UK" />
        <label style={labelStyle}>Mockup image URL (optional)</label>
        <input style={inputStyle} value={form.mockup_image_url} onChange={set("mockup_image_url")} placeholder="Paste an image link, or leave blank for a generated placeholder" />
        {error ? <p style={errStyle}>{error}</p> : null}
        {notice ? <p style={{ color: "#1a7f37", fontWeight: 700, fontSize: 14 }}>{notice}</p> : null}
        <button style={btnStyle} disabled={busy}>{busy ? "Designing…" : "Generate design brief"}</button>
      </form>

      <h2 style={{ fontSize: 22, fontWeight: 900 }}>Your designs ({designs.length})</h2>
      {designs.length === 0 ? <p style={mutedStyle}>Nothing yet — generate your first piece above.</p> : designs.map((d) => (
        <article key={d.id} style={cardStyle}>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            {d.mockup_image_url ? <img src={d.mockup_image_url} alt={d.title} style={{ width: 140, height: 140, objectFit: "cover", borderRadius: 14, border: "2px solid #17130e" }} /> : null}
            <div style={{ flex: "1 1 260px" }}>
              <h3 style={{ margin: "0 0 4px" }}>{d.title}</h3>
              <p style={{ ...mutedStyle, margin: "0 0 6px" }}>{d.gender} · {d.category} · {d.region} · {d.season} · brief source: <strong>{d.source}</strong></p>
              <p style={{ fontSize: 14, margin: "0 0 4px" }}><strong>Fabric:</strong> {d.fabric}</p>
              <p style={{ fontSize: 14, margin: "0 0 4px" }}><strong>Colours:</strong> {d.colours}</p>
              <p style={{ fontSize: 14, margin: 0 }}><strong>Sizes:</strong> {d.sizes}</p>
            </div>
          </div>
          <details style={{ marginTop: 12 }}>
            <summary style={{ fontWeight: 700, cursor: "pointer" }}>Full brief</summary>
            <pre style={{ whiteSpace: "pre-wrap", fontFamily: "inherit", fontSize: 14, lineHeight: 1.6 }}>{d.brief}</pre>
          </details>
        </article>
      ))}
    </main></div>
  );
}

"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Nav from "../../components/Nav";
import { pageStyle, wrapStyle, cardStyle, inputStyle, labelStyle, btnStyle, btnGhost, errStyle, mutedStyle } from "../../../lib/ui";
import { LLM_PROVIDERS } from "../../../lib/llm";

type Profile = { provider: string; model: string; base_url: string | null; api_key_last4: string; updated_at: string };

export default function LlmSettingsPage() {
  const router = useRouter();
  const [me, setMe] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [form, setForm] = useState({ provider: "openai", model: "", base_url: "", api_key: "" });
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me").then(async (r) => { if (!r.ok) router.push("/login"); else { const d = await r.json(); setMe(d.username); } }).catch(() => router.push("/login"));
    fetch("/api/profile/llm").then((r) => r.json()).then((d) => {
      if (d.ok && d.profile) { setProfile(d.profile); setForm((f) => ({ ...f, provider: d.profile.provider, model: d.profile.model, base_url: d.profile.base_url || "" })); }
    }).catch(() => {});
  }, [router]);

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setSaved(false);
    const res = await fetch("/api/profile/llm", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok || !d.ok) { setError(d.error || "Could not save"); return; }
    setProfile(d.profile); setForm((f) => ({ ...f, api_key: "" })); setSaved(true);
  }

  async function remove() {
    await fetch("/api/profile/llm", { method: "DELETE" });
    setProfile(null); setForm({ provider: "openai", model: "", base_url: "", api_key: "" });
  }

  const selected = LLM_PROVIDERS.find((p) => p.id === form.provider);

  return (
    <div style={pageStyle}><main style={wrapStyle}>
      <Nav username={me} />
      <h1 style={{ fontSize: 32, fontWeight: 900, margin: "4px 0" }}>My LLM 🤖</h1>
      <p style={mutedStyle}>Use <strong>any AI you choose</strong> to design your clothes. Paste your own API key — it's stored encrypted, we only ever show the last 4 characters, and it's never logged. No key? The Design Studio still works in template mode.</p>

      {profile ? (
        <div style={cardStyle}>
          <strong>Connected:</strong> {LLM_PROVIDERS.find((p) => p.id === profile.provider)?.label || profile.provider} · model: {profile.model || "default"} · key: ••••{profile.api_key_last4}
          <div style={{ marginTop: 10 }}><button style={btnGhost} onClick={remove}>Disconnect</button></div>
        </div>
      ) : null}

      <form onSubmit={save} style={cardStyle}>
        <label style={labelStyle}>Provider</label>
        <select style={inputStyle} value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value, model: LLM_PROVIDERS.find((p) => p.id === e.target.value)?.defaultModel || "" })}>
          {LLM_PROVIDERS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
        </select>
        <label style={labelStyle}>Model name</label>
        <input style={inputStyle} value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} placeholder={selected?.defaultModel || "e.g. my-model-name"} />
        {(form.provider === "custom" || form.provider === "meta") ? (
          <>
            <label style={labelStyle}>Base URL (OpenAI-compatible endpoint)</label>
            <input style={inputStyle} value={form.base_url} onChange={(e) => setForm({ ...form, base_url: e.target.value })} placeholder="e.g. https://api.together.xyz/v1" />
          </>
        ) : null}
        <label style={labelStyle}>Your API key {profile ? "(leave blank to keep the saved key)" : ""}</label>
        <input style={inputStyle} type="password" value={form.api_key} onChange={(e) => setForm({ ...form, api_key: e.target.value })} placeholder="sk-…" autoComplete="off" />
        {error ? <p style={errStyle}>{error}</p> : null}
        {saved ? <p style={{ color: "#1a7f37", fontWeight: 700, fontSize: 14 }}>Saved ✓ Your key is encrypted at rest.</p> : null}
        <button style={btnStyle} disabled={busy}>{busy ? "Saving…" : "Save LLM profile"}</button>
      </form>
    </main></div>
  );
}

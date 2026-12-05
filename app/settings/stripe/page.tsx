"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Nav from "../../components/Nav";
import { pageStyle, wrapStyle, cardStyle, inputStyle, labelStyle, btnStyle, errStyle, mutedStyle } from "../../../lib/ui";

type StripeInfo = { publishable_key: string | null; secret_key_last4: string | null; webhook_secret_last4: string | null; updated_at: string };

export default function StripeSettingsPage() {
  const router = useRouter();
  const [me, setMe] = useState("");
  const [info, setInfo] = useState<StripeInfo | null>(null);
  const [form, setForm] = useState({ publishable_key: "", secret_key: "", webhook_secret: "" });
  const [storeSlug, setStoreSlug] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me").then(async (r) => { if (!r.ok) router.push("/login"); else { const d = await r.json(); setMe(d.username); } }).catch(() => router.push("/login"));
    fetch("/api/settings/stripe").then((r) => r.json()).then((d) => { if (d.ok) setInfo(d.stripe); }).catch(() => {});
    fetch("/api/store").then((r) => r.json()).then((d) => { if (d.ok && d.store) setStoreSlug(d.store.slug); }).catch(() => {});
  }, [router]);

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setSaved(false);
    const res = await fetch("/api/settings/stripe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok || !d.ok) { setError(d.error || "Could not save"); return; }
    setInfo(d.stripe); setForm({ publishable_key: "", secret_key: "", webhook_secret: "" }); setSaved(true);
  }

  return (
    <div style={pageStyle}><main style={wrapStyle}>
      <Nav username={me} />
      <h1 style={{ fontSize: 32, fontWeight: 900, margin: "4px 0" }}>My Stripe keys 💳</h1>
      <p style={mutedStyle}>Add <strong>your own</strong> Stripe keys so when your clothes sell, the money goes to <strong>you</strong>. Cool AF never charges through its own Stripe in this MVP. Your secret key is stored encrypted and only its last 4 characters are ever shown.</p>

      {info ? (
        <div style={cardStyle}>
          <div><strong>Publishable key:</strong> {info.publishable_key || "not set"}</div>
          <div style={{ marginTop: 6 }}><strong>Secret key:</strong> {info.secret_key_last4 ? `••••${info.secret_key_last4}` : "not set"}</div>
          <div style={{ marginTop: 6 }}><strong>Webhook secret:</strong> {info.webhook_secret_last4 ? `••••${info.webhook_secret_last4}` : "not set (webhook signatures won't be verified)"}</div>
        </div>
      ) : null}

      <form onSubmit={save} style={cardStyle}>
        <label style={labelStyle}>Stripe publishable key (pk_…)</label>
        <input style={inputStyle} value={form.publishable_key} onChange={(e) => setForm({ ...form, publishable_key: e.target.value })} placeholder="pk_live_… or pk_test_…" autoComplete="off" />
        <label style={labelStyle}>Stripe secret key (sk_…)</label>
        <input style={inputStyle} type="password" value={form.secret_key} onChange={(e) => setForm({ ...form, secret_key: e.target.value })} placeholder="sk_live_… or sk_test_…" autoComplete="off" />
        <label style={labelStyle}>Webhook secret (whsec_…, optional but recommended)</label>
        <input style={inputStyle} type="password" value={form.webhook_secret} onChange={(e) => setForm({ ...form, webhook_secret: e.target.value })} placeholder="whsec_…" autoComplete="off" />
        <p style={mutedStyle}>
          In your Stripe Dashboard, add a webhook endpoint for <strong>checkout.session.completed</strong> pointing at{" "}
          <code>{typeof window !== "undefined" ? window.location.origin : ""}/api/webhooks/store/{storeSlug || "your-store-slug"}</code>{" "}
          and paste its signing secret above — then sale reports are signature-verified automatically.
        </p>
        {error ? <p style={errStyle}>{error}</p> : null}
        {saved ? <p style={{ color: "#1a7f37", fontWeight: 700, fontSize: 14 }}>Saved ✓</p> : null}
        <button style={btnStyle} disabled={busy}>{busy ? "Saving…" : "Save Stripe keys"}</button>
      </form>
    </main></div>
  );
}

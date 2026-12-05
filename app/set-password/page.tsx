"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { pageStyle, wrapStyle, cardStyle, inputStyle, labelStyle, btnStyle, errStyle, mutedStyle } from "../../lib/ui";

function Inner() {
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get("token") || "";
  const [info, setInfo] = useState<{ username: string; display_name: string } | null>(null);
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!token) { setError("This link is missing its setup token."); return; }
    fetch(`/api/auth/set-password?token=${encodeURIComponent(token)}`)
      .then(async (r) => { const d = await r.json(); if (!r.ok || !d.ok) throw new Error(d.error || "Invalid link"); setInfo(d); })
      .catch((e) => setError(e.message));
  }, [token]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) { setError("Passwords don't match"); return; }
    setBusy(true); setError("");
    const res = await fetch("/api/auth/set-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, password }) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok || !data.ok) { setError(data.error || "Could not set password"); return; }
    setDone(true);
    setTimeout(() => router.push("/login"), 1200);
  }

  return (
    <div style={pageStyle}><main style={{ ...wrapStyle, maxWidth: 480 }}>
      <h1 style={{ fontSize: 36, fontWeight: 900, margin: "10px 0" }}>Create your password</h1>
      {done ? <div style={cardStyle}><p style={{ fontWeight: 800 }}>Password set 🔥 Taking you to login…</p></div> : info ? (
        <>
          <p style={mutedStyle}>Welcome{info.display_name ? `, ${info.display_name}` : ""}. Your username is <strong>@{info.username}</strong> — you create your own password below. Nobody else knows it.</p>
          <form onSubmit={submit} style={cardStyle}>
            <label style={labelStyle}>New password (8+ characters)</label>
            <input style={inputStyle} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required minLength={8} />
            <label style={labelStyle}>Confirm password</label>
            <input style={inputStyle} type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" required minLength={8} />
            {error ? <p style={errStyle}>{error}</p> : null}
            <button style={btnStyle} disabled={busy}>{busy ? "Saving…" : "Set password & continue"}</button>
          </form>
        </>
      ) : error ? <div style={cardStyle}><p style={errStyle}>{error}</p><p style={mutedStyle}>Ask the admin to send you a fresh setup link.</p></div>
      : <p style={mutedStyle}>Checking your setup link…</p>}
    </main></div>
  );
}

export default function SetPasswordPage() {
  return <Suspense fallback={<div style={pageStyle} />}><Inner /></Suspense>;
}

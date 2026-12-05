"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { pageStyle, wrapStyle, cardStyle, inputStyle, labelStyle, btnStyle, errStyle, mutedStyle } from "../../lib/ui";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const res = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok || !data.ok) { setError(data.error || "Login failed"); return; }
    router.push("/dashboard");
  }

  return (
    <div style={pageStyle}><main style={{ ...wrapStyle, maxWidth: 480 }}>
      <h1 style={{ fontSize: 40, fontWeight: 900, margin: "10px 0" }}>COOL AF — Log in</h1>
      <p style={mutedStyle}>Accounts are created by the admin for the first rollout — there is no public signup. If you got a setup link, open it first to create your password.</p>
      <form onSubmit={submit} style={cardStyle}>
        <label style={labelStyle}>Username</label>
        <input style={inputStyle} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
        <label style={labelStyle}>Password</label>
        <input style={inputStyle} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        {error ? <p style={errStyle}>{error}</p> : null}
        <button style={btnStyle} disabled={busy}>{busy ? "Logging in…" : "Log in"}</button>
      </form>
      <p style={mutedStyle}>Admin? <Link href="/admin">Go to /admin</Link> · <Link href="/">Back to home</Link></p>
    </main></div>
  );
}

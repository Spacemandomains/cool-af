"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { pageStyle, wrapStyle, cardStyle, inputStyle, labelStyle, btnStyle, btnGhost, errStyle, mutedStyle, ink } from "../../lib/ui";

type UserRow = { id: number; username: string; display_name: string; has_password: boolean; is_active: boolean; created_at: string };

export default function AdminPage() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [users, setUsers] = useState<UserRow[]>([]);
  const [newUsername, setNewUsername] = useState("");
  const [newName, setNewName] = useState("");
  const [setupUrl, setSetupUrl] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const loadUsers = useCallback(async () => {
    const res = await fetch("/api/admin/users");
    if (res.ok) { const d = await res.json(); setUsers(d.users); setAuthed(true); }
    else setAuthed(false);
  }, []);

  useEffect(() => { loadUsers(); }, [loadUsers]);

  async function login(e: React.FormEvent) {
    e.preventDefault(); setLoginError("");
    const res = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) });
    const d = await res.json().catch(() => ({}));
    if (!res.ok || !d.ok) { setLoginError(d.error || "Login failed"); return; }
    setAuthed(true); loadUsers();
  }

  async function createUser(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setSetupUrl("");
    const res = await fetch("/api/admin/users", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: newUsername, display_name: newName }) });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok || !d.ok) { setError(d.error || "Could not create user"); return; }
    setSetupUrl(d.setup_url);
    setNewUsername(""); setNewName("");
    loadUsers();
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    setAuthed(false);
  }

  if (authed === null) return <div style={pageStyle}><main style={wrapStyle}><p style={mutedStyle}>Loading…</p></main></div>;

  if (!authed) return (
    <div style={pageStyle}><main style={{ ...wrapStyle, maxWidth: 480 }}>
      <h1 style={{ fontSize: 34, fontWeight: 900 }}>Admin login</h1>
      <p style={mutedStyle}>Admin credentials come from the server environment (ADMIN_USERNAME / ADMIN_PASSWORD).</p>
      <form onSubmit={login} style={cardStyle}>
        <label style={labelStyle}>Admin username</label>
        <input style={inputStyle} value={username} onChange={(e) => setUsername(e.target.value)} required />
        <label style={labelStyle}>Admin password</label>
        <input style={inputStyle} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {loginError ? <p style={errStyle}>{loginError}</p> : null}
        <button style={btnStyle}>Log in as admin</button>
      </form>
    </main></div>
  );

  return (
    <div style={pageStyle}><main style={wrapStyle}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <h1 style={{ fontSize: 32, fontWeight: 900, margin: 0 }}>Admin — onboard creators</h1>
        <div style={{ display: "flex", gap: 8 }}>
          <Link href="/admin/sales" style={btnGhost}>Sale reports</Link>
          <button onClick={logout} style={btnGhost}>Log out</button>
        </div>
      </div>
      <p style={mutedStyle}>First rollout: 10–25 people, no payment gate, no self-signup. Create a username here, then send the one-time setup link — the user opens it and creates their own password.</p>

      <form onSubmit={createUser} style={cardStyle}>
        <h2 style={{ marginTop: 0 }}>Create a user</h2>
        <label style={labelStyle}>Username</label>
        <input style={inputStyle} value={newUsername} onChange={(e) => setNewUsername(e.target.value)} placeholder="e.g. maya_designs" required />
        <label style={labelStyle}>Display name</label>
        <input style={inputStyle} value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Maya Johnson" />
        {error ? <p style={errStyle}>{error}</p> : null}
        <button style={btnStyle} disabled={busy}>{busy ? "Creating…" : "Create user + setup link"}</button>
        {setupUrl ? (
          <div style={{ marginTop: 16, background: "#FFF3D6", border: `2px solid ${ink}`, borderRadius: 12, padding: 14 }}>
            <strong>Send this one-time setup link to the user</strong> (expires in 7 days, works once):
            <div style={{ wordBreak: "break-all", marginTop: 8, fontFamily: "monospace", fontSize: 13 }}>{setupUrl}</div>
          </div>
        ) : null}
      </form>

      <section style={cardStyle}>
        <h2 style={{ marginTop: 0 }}>Users ({users.length})</h2>
        {users.length === 0 ? <p style={mutedStyle}>No users yet.</p> : users.map((u) => (
          <div key={u.id} style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 6, padding: "8px 0", borderBottom: "1px solid #eee3d0" }}>
            <span><strong>@{u.username}</strong> {u.display_name ? `— ${u.display_name}` : ""}</span>
            <span style={{ fontSize: 13, fontWeight: 700, color: u.has_password ? "#1a7f37" : "#d92c4f" }}>{u.has_password ? "Password set ✓" : "Waiting on setup link"}</span>
          </div>
        ))}
      </section>
    </main></div>
  );
}

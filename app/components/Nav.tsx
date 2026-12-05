"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { NAV_LINKS, ink } from "../../lib/ui";

export default function Nav({ username }: { username?: string }) {
  const router = useRouter();
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.push("/login");
  }
  return (
    <header style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", justifyContent: "space-between", marginBottom: 22 }}>
      <Link href="/dashboard" style={{ fontWeight: 900, fontSize: 24, color: ink, textDecoration: "none", letterSpacing: -0.5 }}>
        COOL <span style={{ background: "linear-gradient(92deg,#ff3d7f,#ff8a3d)", color: "#fff", padding: "0 8px", borderRadius: 8, border: `2px solid ${ink}` }}>AF</span>
      </Link>
      <nav style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        {NAV_LINKS.map(([href, label]) => (
          <Link key={href} href={href} style={{ color: ink, fontWeight: 700, fontSize: 13, textDecoration: "none", background: "#fff", border: `2px solid ${ink}`, borderRadius: 999, padding: "6px 12px" }}>
            {label}
          </Link>
        ))}
        {username ? <span style={{ fontSize: 13, fontWeight: 700 }}>@{username}</span> : null}
        <button onClick={logout} style={{ fontWeight: 700, fontSize: 13, background: ink, color: "#FFF8EE", border: `2px solid ${ink}`, borderRadius: 999, padding: "6px 12px", cursor: "pointer" }}>
          Log out
        </button>
      </nav>
    </header>
  );
}

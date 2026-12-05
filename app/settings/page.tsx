"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Nav from "../components/Nav";
import { pageStyle, wrapStyle, cardStyle, mutedStyle } from "../../lib/ui";

export default function SettingsPage() {
  const router = useRouter();
  const [me, setMe] = useState("");
  useEffect(() => {
    fetch("/api/auth/me").then(async (r) => { if (!r.ok) router.push("/login"); else { const d = await r.json(); setMe(d.username); } }).catch(() => router.push("/login"));
  }, [router]);
  return (
    <div style={pageStyle}><main style={wrapStyle}>
      <Nav username={me} />
      <h1 style={{ fontSize: 32, fontWeight: 900 }}>Settings ⚙️</h1>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16 }}>
        <Link href="/settings/llm" style={{ ...cardStyle, background: "#F1E8FF", textDecoration: "none", color: "#17130e", marginBottom: 0 }}>
          <h3 style={{ margin: "0 0 6px" }}>🤖 My LLM</h3>
          <p style={{ margin: 0, ...mutedStyle }}>Choose any AI provider and save your own API key (encrypted, never shown back).</p>
        </Link>
        <Link href="/settings/stripe" style={{ ...cardStyle, background: "#FFF3D6", textDecoration: "none", color: "#17130e", marginBottom: 0 }}>
          <h3 style={{ margin: "0 0 6px" }}>💳 My Stripe keys</h3>
          <p style={{ margin: 0, ...mutedStyle }}>Your own Stripe keys, so your sales pay out to you.</p>
        </Link>
        <Link href="/store" style={{ ...cardStyle, background: "#E4F0FF", textDecoration: "none", color: "#17130e", marginBottom: 0 }}>
          <h3 style={{ margin: "0 0 6px" }}>🛍️ Store + report token</h3>
          <p style={{ margin: 0, ...mutedStyle }}>Store settings and the token automations use to post sale reports.</p>
        </Link>
      </div>
    </main></div>
  );
}

"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Nav from "../components/Nav";
import { pageStyle, wrapStyle, cardStyle, mutedStyle } from "../../lib/ui";

const TILES: Array<[string, string, string, string]> = [
  ["/design", "🎨 Design Studio", "Design a piece with your own AI — fabric, colours and sizing for the region you're selling in.", "#FFE3EE"],
  ["/store", "🛍️ My Store", "Build your store, list your designs, and share your public store link.", "#E4F0FF"],
  ["/settings/llm", "🤖 My LLM", "Connect any AI you want — OpenAI, Claude, Gemini, Grok, Meta, OpenRouter, or custom — with your own key.", "#F1E8FF"],
  ["/settings/stripe", "💳 Stripe Keys", "Add your own Stripe keys so money from your sales goes to you.", "#FFF3D6"],
  ["/sales/new", "📦 Report a Sale", "Send a sale report (item, colour, sizes, fabric, customer shipping) to Cool AF ops.", "#E6FBEA"],
];

export default function DashboardPage() {
  const router = useRouter();
  const [me, setMe] = useState<{ username: string; display_name?: string } | null>(null);
  const [stats, setStats] = useState<{ designs: number; hasStore: boolean; hasLlm: boolean }>({ designs: 0, hasStore: false, hasLlm: false });

  useEffect(() => {
    fetch("/api/auth/me").then(async (r) => {
      if (!r.ok) { router.push("/login"); return; }
      const d = await r.json();
      if (d.role === "admin") { router.push("/admin"); return; }
      setMe(d);
    }).catch(() => router.push("/login"));
    fetch("/api/designs").then((r) => r.json()).then((d) => { if (d.ok) setStats((s) => ({ ...s, designs: d.designs.length })); }).catch(() => {});
    fetch("/api/store").then((r) => r.json()).then((d) => { if (d.ok) setStats((s) => ({ ...s, hasStore: !!d.store })); }).catch(() => {});
    fetch("/api/profile/llm").then((r) => r.json()).then((d) => { if (d.ok) setStats((s) => ({ ...s, hasLlm: !!d.profile })); }).catch(() => {});
  }, [router]);

  if (!me) return <div style={pageStyle}><main style={wrapStyle}><p style={mutedStyle}>Loading…</p></main></div>;
  return (
    <div style={pageStyle}><main style={wrapStyle}>
      <Nav username={me.username} />
      <h1 style={{ fontSize: 34, fontWeight: 900, margin: "6px 0" }}>Hey {me.display_name || me.username} 👋</h1>
      <p style={mutedStyle}>
        {stats.designs} design{stats.designs === 1 ? "" : "s"} saved · Store: {stats.hasStore ? "live" : "not built yet"} · LLM: {stats.hasLlm ? "connected" : "not connected (template mode)"}
      </p>
      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16, marginTop: 18 }}>
        {TILES.map(([href, title, text, bg]) => (
          <Link key={href} href={href} style={{ ...cardStyle, background: bg, textDecoration: "none", color: "#17130e", marginBottom: 0 }}>
            <h3 style={{ margin: "0 0 6px", fontSize: 18 }}>{title}</h3>
            <p style={{ margin: 0, ...mutedStyle }}>{text}</p>
          </Link>
        ))}
      </section>
    </main></div>
  );
}

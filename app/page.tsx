"use client";

import { useEffect, useState } from "react";

const STEPS = [
  { icon: "🎨", title: "Design it", text: "Tell it where you're wearing it. Cool AF designs the piece and styles the full fit." },
  { icon: "🌦️", title: "Right fabric, right colours", text: "Season colours, fabric matched to the weather where you'll actually wear it." },
  { icon: "🛍️", title: "Your own store", text: "Your designs get listed in a store we build for you. Sell your fits, not just wear them." },
  { icon: "📏", title: "Scan your size", text: "Custom size scan or standard sizing when you buy. No guessing, no weird fits." },
  { icon: "🧵", title: "Fabric → tailor → you", text: "We order the exact fabric, send it to tailors who make it, then ship it to your door." },
  { icon: "↩️", title: "Fit off? Handled.", text: "Sizing help, returns, or local alterations — customer service is built in." },
];

export default function Home() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ position: number; isNew: boolean } | null>(null);
  const [error, setError] = useState("");
  const [total, setTotal] = useState<number | null>(null);

  useEffect(() => {
    fetch("/api/waitlist")
      .then((r) => r.json())
      .then((d) => { if (d && d.ok) setTotal(d.total); })
      .catch(() => {});
  }, []);

  async function join(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Something went wrong");
      setDone({ position: data.position, isNew: data.is_new });
      setTotal(data.position);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{ maxWidth: 880, margin: "0 auto", padding: "48px 20px 80px" }}>
      <div style={{ textAlign: "center", marginBottom: 8 }}>
        <span style={{ display: "inline-block", background: "linear-gradient(90deg,#ff3d7f,#ff8a3d)", color: "#fff", fontWeight: 800, fontSize: 13, letterSpacing: 1.5, padding: "6px 14px", borderRadius: 999, textTransform: "uppercase" }}>
          Waitlist open — 80% off at launch
        </span>
      </div>

      <h1 style={{ textAlign: "center", fontSize: "clamp(56px, 12vw, 110px)", lineHeight: 0.95, margin: "18px 0 6px", fontWeight: 900, letterSpacing: -2 }}>
        COOL <span style={{ background: "linear-gradient(90deg,#ff3d7f,#ffb03d)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>AF</span>
      </h1>
      <p style={{ textAlign: "center", fontSize: "clamp(18px, 3.4vw, 24px)", fontWeight: 700, margin: "6px 0 4px" }}>AI for fashion. Design it. Wear it. Sell it.</p>
      <p style={{ textAlign: "center", color: "#b9b9c7", fontSize: 16, maxWidth: 620, margin: "10px auto 0", lineHeight: 1.55 }}>
        Tell Cool AF where you&apos;re wearing it. It picks the colours for the season, the fabric for the weather,
        styles the whole fit, builds your store, scans your size, sends the fabric to a tailor, and ships the
        finished piece to your door.
      </p>

      <section style={{ background: "#14141d", border: "1px solid #262633", borderRadius: 20, padding: "26px 24px", marginTop: 34 }}>
        {done ? (
          <div style={{ textAlign: "center", padding: "10px 0" }}>
            <div style={{ fontSize: 40 }}>🔥</div>
            <h2 style={{ margin: "8px 0 6px", fontSize: 26 }}>{done.isNew ? "You're in." : "You're already in."}</h2>
            <p style={{ color: "#b9b9c7", margin: 0, lineHeight: 1.6 }}>
              You&apos;re #{done.position} on the waitlist. Your <strong style={{ color: "#fff" }}>80% off</strong> is locked in —
              code <strong style={{ color: "#ffb03d", letterSpacing: 1 }}>COOLAF80</strong> drops with your invite at launch.
            </p>
          </div>
        ) : (
          <form onSubmit={join}>
            <h2 style={{ margin: "0 0 4px", fontSize: 22 }}>Get 80% off when we launch</h2>
            <p style={{ color: "#b9b9c7", margin: "0 0 18px", fontSize: 14 }}>
              Waitlist only. No spam — one email when your invite is ready.
              {total !== null && total > 0 ? ` ${total} already in line.` : ""}
            </p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <input
                type="text"
                placeholder="Your name (optional)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{ flex: "1 1 160px", background: "#0a0a0f", border: "1px solid #333344", borderRadius: 12, padding: "14px 16px", color: "#fff", fontSize: 16, outline: "none" }}
              />
              <input
                type="email"
                required
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ flex: "2 1 220px", background: "#0a0a0f", border: "1px solid #333344", borderRadius: 12, padding: "14px 16px", color: "#fff", fontSize: 16, outline: "none" }}
              />
              <button
                type="submit"
                disabled={busy}
                style={{ flex: "0 0 auto", background: "linear-gradient(90deg,#ff3d7f,#ff8a3d)", border: "none", borderRadius: 12, padding: "14px 26px", color: "#fff", fontSize: 16, fontWeight: 800, cursor: busy ? "wait" : "pointer" }}
              >
                {busy ? "Joining…" : "Claim 80% off"}
              </button>
            </div>
            {error ? <p style={{ color: "#ff6b81", margin: "12px 0 0", fontSize: 14 }}>{error}</p> : null}
          </form>
        )}
      </section>

      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14, marginTop: 28 }}>
        {STEPS.map((s) => (
          <div key={s.title} style={{ background: "#111119", border: "1px solid #23232f", borderRadius: 16, padding: "18px 18px 14px" }}>
            <div style={{ fontSize: 26 }}>{s.icon}</div>
            <h3 style={{ margin: "8px 0 6px", fontSize: 17 }}>{s.title}</h3>
            <p style={{ margin: 0, color: "#a7a7b8", fontSize: 14, lineHeight: 1.55 }}>{s.text}</p>
          </div>
        ))}
      </section>

      <p style={{ textAlign: "center", color: "#666677", fontSize: 13, marginTop: 40 }}>
        Cool AF — built by a solo founder in Houston. Launching soon for designers and fits 15–24 and everyone who dresses like it.
      </p>
    </main>
  );
}

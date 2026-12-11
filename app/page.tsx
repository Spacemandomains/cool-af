"use client";

import { useEffect, useState } from "react";

const STEPS = [
  { icon: "🎨", title: "Design it", text: "Tell it where you're wearing it. Cool AF designs the piece and styles the full fit.", bg: "#FFE3EE" },
  { icon: "🌦️", title: "Right fabric, right colours", text: "Season colours, fabric matched to the weather where you'll actually wear it.", bg: "#FFF3D6" },
  { icon: "🛍️", title: "Your own store", text: "Your designs get listed in a store we build for you. Sell your fits, not just wear them.", bg: "#E4F0FF" },
  { icon: "📏", title: "Scan your size", text: "Custom size scan or standard sizing when you buy. No guessing, no weird fits.", bg: "#E6FBEA" },
  { icon: "🧵", title: "Fabric → tailor → you", text: "We order the exact fabric, send it to tailors who make it, then ship it to your door.", bg: "#F1E8FF" },
  { icon: "↩️", title: "Fit off? Handled.", text: "Sizing help, returns, or local alterations — customer service is built in.", bg: "#FFE9E0" },
];

const cardShadow = "6px 6px 0 #14100c";
const ink = "#17130e";

export default function Home() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ position: number; isNew: boolean; founding: boolean; refLink: string; referrals: number } | null>(null);
  const [copied, setCopied] = useState(false);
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
        body: JSON.stringify({ name, email, ref: new URLSearchParams(window.location.search).get("ref") || undefined }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Something went wrong");
      setDone({ position: data.position, isNew: data.is_new, founding: data.founding, refLink: data.ref_link, referrals: data.referrals });
      setTotal(data.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      style={{
        position: "relative",
        minHeight: "100vh",
        overflow: "hidden",
        color: ink,
        backgroundColor: "#FFF8EE",
        backgroundImage: [
          "radial-gradient(52rem 34rem at 8% -6%, rgba(255,61,127,0.28), rgba(255,61,127,0) 62%)",
          "radial-gradient(46rem 32rem at 96% 6%, rgba(255,176,61,0.34), rgba(255,176,61,0) 60%)",
          "radial-gradient(40rem 30rem at 88% 78%, rgba(124,92,255,0.20), rgba(124,92,255,0) 62%)",
          "radial-gradient(36rem 28rem at 4% 88%, rgba(46,196,182,0.20), rgba(46,196,182,0) 60%)",
          "radial-gradient(rgba(23,19,14,0.13) 1.1px, transparent 1.2px)",
        ].join(","),
        backgroundSize: "auto, auto, auto, auto, 22px 22px",
      }}
    >
      {/* floating stickers */}
      <div aria-hidden style={{ position: "absolute", top: 92, left: "4%", transform: "rotate(-10deg)", background: "#FFD93D", border: `2px solid ${ink}`, borderRadius: 999, padding: "6px 14px", fontWeight: 800, fontSize: 13, boxShadow: "3px 3px 0 #14100c" }}>EST. 2026 ✦ HOUSTON</div>
      <div aria-hidden style={{ position: "absolute", top: 210, right: "3.5%", transform: "rotate(8deg)", background: "#B8F1FF", border: `2px solid ${ink}`, borderRadius: 999, padding: "6px 14px", fontWeight: 800, fontSize: 13, boxShadow: "3px 3px 0 #14100c" }}>NO INVENTORY NEEDED</div>
      <div aria-hidden style={{ position: "absolute", top: 480, left: "2.5%", transform: "rotate(6deg)", background: "#FFC7DD", border: `2px solid ${ink}`, borderRadius: 999, padding: "6px 14px", fontWeight: 800, fontSize: 13, boxShadow: "3px 3px 0 #14100c" }}>SCAN → TAILOR → DOOR</div>

      {/* marquee */}
      <div aria-hidden style={{ background: ink, color: "#FFF8EE", transform: "rotate(-1.2deg) scale(1.03)", marginTop: 14, overflow: "hidden", whiteSpace: "nowrap", padding: "8px 0", fontWeight: 800, letterSpacing: 2, fontSize: 13 }}>
        <span>DESIGN IT ✦ STYLE IT ✦ SCAN YOUR SIZE ✦ FABRIC TO TAILOR ✦ SHIPPED TO YOUR DOOR ✦ 80% OFF AT LAUNCH ✦ DESIGN IT ✦ STYLE IT ✦ SCAN YOUR SIZE ✦ FABRIC TO TAILOR ✦ SHIPPED TO YOUR DOOR ✦ 80% OFF AT LAUNCH ✦&nbsp;</span>
      </div>

      <main style={{ position: "relative", maxWidth: 880, margin: "0 auto", padding: "44px 20px 80px" }}>
        <div style={{ textAlign: "center" }}>
          <span style={{ display: "inline-block", background: "#fff", border: `2px solid ${ink}`, color: ink, fontWeight: 800, fontSize: 13, letterSpacing: 1.5, padding: "7px 16px", borderRadius: 999, textTransform: "uppercase", boxShadow: "3px 3px 0 #14100c" }}>
            Founding 100 — 80% off at launch, waitlist only
          </span>
        </div>

        <h1 style={{ textAlign: "center", fontSize: "clamp(58px, 12vw, 112px)", lineHeight: 0.95, margin: "20px 0 6px", fontWeight: 900, letterSpacing: -2 }}>
          COOL{" "}
          <span style={{ display: "inline-block", transform: "rotate(-3deg)", background: "linear-gradient(92deg,#ff3d7f,#ff8a3d)", color: "#fff", padding: "0 18px", borderRadius: 18, border: `3px solid ${ink}`, boxShadow: cardShadow }}>AF</span>
        </h1>
        <p style={{ textAlign: "center", fontSize: "clamp(18px, 3.4vw, 24px)", fontWeight: 800, margin: "14px 0 4px" }}>AI for fashion. Design it. Wear it. Sell it.</p>
        <p style={{ textAlign: "center", color: "#5b5344", fontSize: 16, maxWidth: 620, margin: "10px auto 0", lineHeight: 1.6, fontWeight: 500 }}>
          Tell Cool AF where you&apos;re wearing it. It picks the colours for the season, the fabric for the weather,
          styles the whole fit, builds your store, scans your size, sends the fabric to a tailor, and ships the
          finished piece to your door.
        </p>

        <section style={{ background: "#ffffff", border: `2.5px solid ${ink}`, borderRadius: 22, padding: "26px 24px", marginTop: 34, boxShadow: cardShadow }}>
          {done ? (
            <div style={{ textAlign: "center", padding: "10px 0" }}>
              <div style={{ fontSize: 40 }}>🔥</div>
              <h2 style={{ margin: "8px 0 6px", fontSize: 26 }}>{done.isNew ? "You're in." : "You're already in."}</h2>
              <p style={{ color: "#5b5344", margin: 0, lineHeight: 1.6 }}>
                You&apos;re #{done.position} on the waitlist{done.founding ? " — inside the Founding 100" : ""}. Your <strong style={{ color: ink }}>80% off</strong> is locked in,
                no code needed. First invites go out <strong style={{ color: ink }}>Friday, January 15, 2027</strong>.
              </p>
              <p style={{ color: "#5b5344", margin: "14px 0 8px", lineHeight: 1.6, fontSize: 14 }}>
                Want in sooner? Every friend who joins with your link moves you <strong style={{ color: ink }}>10 spots up</strong> the line.
                {done.referrals > 0 ? ` ${done.referrals} already joined through you.` : ""}
              </p>
              <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
                <code style={{ background: "#FFF8EE", border: `2px solid ${ink}`, borderRadius: 10, padding: "10px 14px", fontSize: 13, fontWeight: 700, wordBreak: "break-all" }}>{done.refLink}</code>
                <button
                  type="button"
                  onClick={() => { navigator.clipboard?.writeText(done.refLink); setCopied(true); }}
                  style={{ background: ink, border: `2px solid ${ink}`, borderRadius: 10, padding: "10px 18px", color: "#FFF8EE", fontSize: 14, fontWeight: 800, cursor: "pointer" }}
                >
                  {copied ? "Copied ✓" : "Copy my link"}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={join}>
              <h2 style={{ margin: "0 0 4px", fontSize: 22 }}>Get 80% off when we launch</h2>
              <p style={{ color: "#5b5344", margin: "0 0 18px", fontSize: 14 }}>
                The first 100 in are the Founding 100 — first invites Friday, January 15, 2027, 80% off, no code needed.
                Every friend you bring moves you 10 spots up. No spam — one email when your invite is ready.
                {total !== null && total > 0 ? ` ${total} already in line${total < 100 ? `, ${100 - total} Founding spots left` : ""}.` : ""}
              </p>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <input
                  type="text"
                  placeholder="Your name (optional)"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  style={{ flex: "1 1 160px", background: "#FFF8EE", border: `2px solid ${ink}`, borderRadius: 12, padding: "14px 16px", color: ink, fontSize: 16, outline: "none" }}
                />
                <input
                  type="email"
                  required
                  placeholder="your@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={{ flex: "2 1 220px", background: "#FFF8EE", border: `2px solid ${ink}`, borderRadius: 12, padding: "14px 16px", color: ink, fontSize: 16, outline: "none" }}
                />
                <button
                  type="submit"
                  disabled={busy}
                  style={{ flex: "0 0 auto", background: "linear-gradient(90deg,#ff3d7f,#ff8a3d)", border: `2px solid ${ink}`, borderRadius: 12, padding: "14px 26px", color: "#fff", fontSize: 16, fontWeight: 800, cursor: busy ? "wait" : "pointer", boxShadow: "4px 4px 0 #14100c" }}
                >
                  {busy ? "Joining…" : "Claim 80% off"}
                </button>
              </div>
              {error ? <p style={{ color: "#d92c4f", margin: "12px 0 0", fontSize: 14, fontWeight: 600 }}>{error}</p> : null}
            </form>
          )}
        </section>

        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16, marginTop: 30 }}>
          {STEPS.map((s, i) => (
            <div key={s.title} style={{ background: s.bg, border: `2.5px solid ${ink}`, borderRadius: 18, padding: "18px 18px 14px", boxShadow: "5px 5px 0 #14100c", transform: `rotate(${i % 2 === 0 ? -0.6 : 0.6}deg)` }}>
              <div style={{ fontSize: 26 }}>{s.icon}</div>
              <h3 style={{ margin: "8px 0 6px", fontSize: 17 }}>{s.title}</h3>
              <p style={{ margin: 0, color: "#4d463a", fontSize: 14, lineHeight: 1.55, fontWeight: 500 }}>{s.text}</p>
            </div>
          ))}
        </section>

        <p style={{ textAlign: "center", color: "#8a8071", fontSize: 13, marginTop: 42, fontWeight: 600 }}>
          Cool AF — built by a solo founder in Houston. Launching soon for the 15–24 crowd and everyone who dresses like it.
        </p>
      </main>
    </div>
  );
}

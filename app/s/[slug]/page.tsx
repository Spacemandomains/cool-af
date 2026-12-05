"use client";
import { Suspense, useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { pageStyle, wrapStyle, cardStyle, mutedStyle, ink, btnStyle, inputStyle, errStyle } from "../../../lib/ui";

type Item = { id: number; title: string; gender: string; category: string; fabric: string; colours: string; sizes: string; mockup_image_url: string | null; price: number | null; currency: string };
type Store = { name: string; slug: string; bio: string };

function sizeList(sizes: string): string[] {
  return (sizes || "").split(",").map((s) => s.trim()).filter(Boolean);
}

function Inner() {
  const params = useParams<{ slug: string }>();
  const search = useSearchParams();
  const [store, setStore] = useState<Store | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [hasCheckout, setHasCheckout] = useState(false);
  const [error, setError] = useState("");
  const [picked, setPicked] = useState<Record<number, string>>({});
  const [busyId, setBusyId] = useState<number | null>(null);
  const [payError, setPayError] = useState("");
  const [banner, setBanner] = useState("");

  useEffect(() => {
    fetch(`/api/public/store/${encodeURIComponent(params.slug)}`)
      .then(async (r) => { const d = await r.json(); if (!r.ok || !d.ok) throw new Error(d.error || "Store not found"); setStore(d.store); setItems(d.items); setHasCheckout(!!d.has_checkout); })
      .catch((e) => setError(e.message));
  }, [params.slug]);

  // Returning from Stripe Checkout: verify + file the ops sale report.
  useEffect(() => {
    const paid = search.get("paid");
    const sessionId = search.get("session_id");
    if (search.get("cancelled")) setBanner("Checkout cancelled — no charge was made.");
    if (paid && sessionId) {
      setBanner("Payment received 🎉 Confirming your order…");
      fetch(`/api/checkout/verify?slug=${encodeURIComponent(params.slug)}&session_id=${encodeURIComponent(sessionId)}`)
        .then((r) => r.json())
        .then((d) => {
          if (d.ok && d.paid) setBanner(d.reported || d.already ? "Payment confirmed 🎉 Your order is in — the creator has your shipping details and your piece goes to the tailors." : "Payment confirmed 🎉 Your order is in.");
          else setBanner("We couldn't confirm that payment yet — if you were charged, your order report will arrive via the store's webhook.");
        })
        .catch(() => setBanner("Payment received — confirmation is still processing."));
    }
  }, [search, params.slug]);

  async function pay(item: Item) {
    const size = picked[item.id] || sizeList(item.sizes)[0] || "";
    if (!size) { setPayError("Pick a size first."); return; }
    setBusyId(item.id); setPayError("");
    try {
      const res = await fetch("/api/checkout/create", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ store_slug: params.slug, design_id: item.id, size }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d.ok || !d.url) { setPayError(d.error || "Checkout couldn't start."); setBusyId(null); return; }
      window.location.href = d.url;
    } catch {
      setPayError("Checkout couldn't start — check your connection and try again.");
      setBusyId(null);
    }
  }

  return (
    <div style={pageStyle}><main style={wrapStyle}>
      <Link href="/" style={{ fontWeight: 900, fontSize: 22, color: ink, textDecoration: "none" }}>
        COOL <span style={{ background: "linear-gradient(92deg,#ff3d7f,#ff8a3d)", color: "#fff", padding: "0 8px", borderRadius: 8, border: `2px solid ${ink}` }}>AF</span>
      </Link>
      {error ? <p style={{ marginTop: 30, fontWeight: 700 }}>{error}</p> : !store ? <p style={mutedStyle}>Loading store…</p> : (
        <>
          <h1 style={{ fontSize: 40, fontWeight: 900, margin: "18px 0 4px" }}>{store.name}</h1>
          {store.bio ? <p style={mutedStyle}>{store.bio}</p> : null}
          {banner ? <div style={{ ...cardStyle, background: "#E6FBEA", marginTop: 16 }}><strong>{banner}</strong></div> : null}
          {payError ? <p style={{ ...errStyle, marginTop: 14 }}>{payError}</p> : null}
          <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 16, marginTop: 22 }}>
            {items.length === 0 ? <p style={mutedStyle}>No designs listed yet — check back soon.</p> : items.map((d) => {
              const sizes = sizeList(d.sizes);
              return (
                <article key={d.id} style={{ ...cardStyle, marginBottom: 0 }}>
                  {d.mockup_image_url ? <img src={d.mockup_image_url} alt={d.title} style={{ width: "100%", height: 190, objectFit: "cover", borderRadius: 12, border: "2px solid #17130e" }} /> : null}
                  <h3 style={{ margin: "12px 0 4px" }}>{d.title}</h3>
                  <p style={{ ...mutedStyle, margin: "0 0 6px" }}>{d.gender} · {d.category}</p>
                  <p style={{ fontSize: 13, margin: "0 0 3px" }}><strong>Fabric:</strong> {d.fabric}</p>
                  <p style={{ fontSize: 13, margin: "0 0 3px" }}><strong>Colours:</strong> {d.colours}</p>
                  {d.price != null ? (
                    <>
                      <div style={{ fontWeight: 900, fontSize: 18, margin: "8px 0" }}>{d.currency} {Number(d.price).toFixed(2)}</div>
                      {sizes.length ? (
                        <>
                          <label style={{ display: "block", fontWeight: 700, fontSize: 12, marginBottom: 4 }}>SIZE</label>
                          <select style={{ ...inputStyle, marginBottom: 10 }} value={picked[d.id] || sizes[0]} onChange={(e) => setPicked({ ...picked, [d.id]: e.target.value })}>
                            {sizes.map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </>
                      ) : <p style={{ fontSize: 13, margin: "0 0 8px" }}><strong>Sizes:</strong> {d.sizes}</p>}
                      {hasCheckout ? (
                        <button style={{ ...btnStyle, width: "100%" }} disabled={busyId === d.id} onClick={() => pay(d)}>
                          {busyId === d.id ? "Opening secure checkout…" : "Pay / Buy now"}
                        </button>
                      ) : (
                        <div style={{ background: "#FFF3D6", border: `2px solid ${ink}`, borderRadius: 12, padding: "10px 12px", fontSize: 13, fontWeight: 700 }}>
                          Checkout not set up yet — this creator hasn't added their Stripe keys. Check back soon.
                        </div>
                      )}
                      <p style={{ fontSize: 12, color: "#8a8071", margin: "8px 0 0" }}>Secure checkout by Stripe, paid to the creator. Shipping address is collected at checkout.</p>
                    </>
                  ) : <span style={mutedStyle}>Price on request</span>}
                </article>
              );
            })}
          </section>
          <p style={{ ...mutedStyle, marginTop: 30, fontSize: 13 }}>Sold by the creator via their own Stripe. Made to order by Cool AF tailors after purchase.</p>
        </>
      )}
    </main></div>
  );
}

export default function PublicStorePage() {
  return <Suspense fallback={<div style={pageStyle} />}><Inner /></Suspense>;
}

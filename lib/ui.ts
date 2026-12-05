import type { CSSProperties } from "react";

export const ink = "#17130e";
export const cardShadow = "6px 6px 0 #14100c";

export const pageStyle: CSSProperties = {
  minHeight: "100vh",
  color: ink,
  backgroundColor: "#FFF8EE",
  backgroundImage: [
    "radial-gradient(52rem 34rem at 8% -6%, rgba(255,61,127,0.22), rgba(255,61,127,0) 62%)",
    "radial-gradient(46rem 32rem at 96% 6%, rgba(255,176,61,0.28), rgba(255,176,61,0) 60%)",
    "radial-gradient(40rem 30rem at 88% 78%, rgba(124,92,255,0.16), rgba(124,92,255,0) 62%)",
    "radial-gradient(rgba(23,19,14,0.10) 1.1px, transparent 1.2px)",
  ].join(","),
  backgroundSize: "auto, auto, auto, 22px 22px",
  fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
};

export const wrapStyle: CSSProperties = { maxWidth: 880, margin: "0 auto", padding: "28px 20px 70px" };

export const cardStyle: CSSProperties = {
  background: "#ffffff",
  border: `2.5px solid ${ink}`,
  borderRadius: 18,
  padding: "22px 20px",
  boxShadow: cardShadow,
  marginBottom: 20,
};

export const inputStyle: CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  background: "#FFF8EE",
  border: `2px solid ${ink}`,
  borderRadius: 12,
  padding: "12px 14px",
  color: ink,
  fontSize: 15,
  outline: "none",
  marginBottom: 12,
};

export const labelStyle: CSSProperties = { display: "block", fontWeight: 700, fontSize: 13, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.6 };

export const btnStyle: CSSProperties = {
  background: "linear-gradient(90deg,#ff3d7f,#ff8a3d)",
  border: `2px solid ${ink}`,
  borderRadius: 12,
  padding: "12px 22px",
  color: "#fff",
  fontSize: 15,
  fontWeight: 800,
  cursor: "pointer",
  boxShadow: "4px 4px 0 #14100c",
};

export const btnGhost: CSSProperties = {
  background: "#fff",
  border: `2px solid ${ink}`,
  borderRadius: 12,
  padding: "10px 18px",
  color: ink,
  fontSize: 14,
  fontWeight: 700,
  cursor: "pointer",
  boxShadow: "3px 3px 0 #14100c",
  textDecoration: "none",
  display: "inline-block",
};

export const errStyle: CSSProperties = { color: "#d92c4f", fontWeight: 600, fontSize: 14 };
export const mutedStyle: CSSProperties = { color: "#5b5344", fontSize: 14, lineHeight: 1.6 };

export const NAV_LINKS: Array<[string, string]> = [
  ["/dashboard", "Dashboard"],
  ["/design", "Design Studio"],
  ["/store", "My Store"],
  ["/sales/new", "Report a Sale"],
  ["/settings", "Settings"],
];

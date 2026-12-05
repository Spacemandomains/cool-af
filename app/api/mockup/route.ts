import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";

// Simple generated placeholder mockup: gradient SVG with the design title.
const PALETTES: Record<string, [string, string]> = {
  streetwear: ["#ff3d7f", "#ff8a3d"],
  leisure: ["#2ec4b6", "#ffd93d"],
  "summer wear": ["#ff8a3d", "#ffd93d"],
  formal: ["#7c5cff", "#2b2b6b"],
  active: ["#00b4d8", "#2ec4b6"],
  outerwear: ["#5b5344", "#b08968"],
};
function esc(t: string) {
  return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").slice(0, 60);
}
export async function GET(req: NextRequest) {
  const title = esc(req.nextUrl.searchParams.get("title") || "Cool AF Design");
  const category = (req.nextUrl.searchParams.get("category") || "").toLowerCase();
  const [a, b] = PALETTES[category] ?? ["#ff3d7f", "#7c5cff"];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
  <rect width="800" height="800" fill="url(#g)"/>
  <rect x="240" y="180" width="320" height="400" rx="36" fill="#FFF8EE" stroke="#17130e" stroke-width="10"/>
  <text x="400" y="370" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="44" fill="#17130e">COOL AF</text>
  <text x="400" y="430" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="26" fill="#17130e">${title}</text>
  <text x="400" y="640" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="22" fill="#FFF8EE">${esc(category || "design")} · placeholder mockup</text>
</svg>`;
  return new NextResponse(svg, { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=3600" } });
}

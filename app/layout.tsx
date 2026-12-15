import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  metadataBase: new URL("https://coolafapp.vercel.app"),
  title: "COOL AF — AI for Fashion | Waitlist: 80% Off",
  description:
    "Tell Cool AF where you're wearing it. It designs the fit, picks season colours and fabric for the weather, builds your store, scans your size, routes fabric to tailors, and ships it to your door. Join the waitlist for 80% off at launch.",
  openGraph: {
    type: "website",
    siteName: "Cool AF",
    title: "COOL AF — AI for Fashion | Waitlist: 80% Off",
    description:
      "AI for fashion. Design it. Wear it. Sell it. Join the waitlist for 80% off at launch — first invites January 15, 2027.",
    url: "https://coolafapp.vercel.app/",
    images: [
      {
        url: "https://coolafapp.vercel.app/og-image.png",
        width: 1200,
        height: 630,
        alt: "Cool AF — AI for fashion. Design it. Wear it. Sell it.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "COOL AF — AI for Fashion | Waitlist: 80% Off",
    description:
      "AI for fashion. Design it. Wear it. Sell it. Join the waitlist for 80% off at launch — first invites January 15, 2027.",
    images: ["https://coolafapp.vercel.app/og-image.png"],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif", background: "#FFF8EE", color: "#17130e" }}>
        {children}
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "COOL AF — AI for Fashion | Waitlist: 80% Off",
  description:
    "Tell Cool AF where you're wearing it. It designs the fit, picks season colours and fabric for the weather, builds your store, scans your size, routes fabric to tailors, and ships it to your door. Join the waitlist for 80% off at launch.",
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

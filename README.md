# Cool AF — AI for Fashion

Tell Cool AF where you're wearing it. It designs the piece, picks season colours and
fabric for the weather, styles the full fit, builds your store and lists your designs,
scans your size (or standard sizing) when someone buys, orders the exact fabric from
your selected vendor, routes it to tailors who make it, ships it to the customer's door,
and handles sizing issues, returns, and local alterations.

**Waitlist:** join on the landing page for **80% off at launch** (code `COOLAF80`).

## Stack

- Next.js (App Router) on Vercel
- Neon Postgres (via Vercel integration) — `waitlist` table: email (unique), name, discount_pct (80)
- API: `POST /api/waitlist` to join, `GET /api/waitlist` for the count

## Audience

Teens and young adults, 15–24.

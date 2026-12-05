import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

type Sql = NeonQueryFunction<false, false>;

export function mainDbUrl(): string {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL || "";
}

export function reportsDbUrl(): string {
  // Separate ops database. Falls back to the main DB (ops schema) when unset.
  return process.env.REPORTS_DATABASE_URL || "";
}

export function usingSeparateReportsDb(): boolean {
  const r = reportsDbUrl();
  return !!r && r !== mainDbUrl();
}

export function sqlMain(): Sql {
  const url = mainDbUrl();
  if (!url) throw new Error("DATABASE_URL is not configured");
  return neon(url);
}

export function sqlReports(): Sql {
  const url = reportsDbUrl() || mainDbUrl();
  if (!url) throw new Error("DATABASE_URL / REPORTS_DATABASE_URL is not configured");
  return neon(url);
}

let mainReady: Promise<void> | null = null;
let reportsReady: Promise<void> | null = null;

export function ensureSchema(): Promise<void> {
  if (!mainReady) {
    mainReady = (async () => {
      const sql = sqlMain();
      await sql`
        CREATE TABLE IF NOT EXISTS waitlist (
          id BIGSERIAL PRIMARY KEY,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          email TEXT NOT NULL UNIQUE,
          name TEXT,
          discount_pct INTEGER NOT NULL DEFAULT 80,
          source TEXT DEFAULT 'cool-af-waitlist'
        )`;
      await sql`
        CREATE TABLE IF NOT EXISTS users (
          id BIGSERIAL PRIMARY KEY,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          username TEXT NOT NULL UNIQUE,
          display_name TEXT NOT NULL DEFAULT '',
          password_hash TEXT,
          role TEXT NOT NULL DEFAULT 'creator',
          is_active BOOLEAN NOT NULL DEFAULT true
        )`;
      await sql`
        CREATE TABLE IF NOT EXISTS setup_tokens (
          id BIGSERIAL PRIMARY KEY,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          token_hash TEXT NOT NULL UNIQUE,
          expires_at TIMESTAMPTZ NOT NULL,
          used_at TIMESTAMPTZ
        )`;
      await sql`
        CREATE TABLE IF NOT EXISTS user_llm_profiles (
          user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
          provider TEXT NOT NULL,
          model TEXT NOT NULL DEFAULT '',
          base_url TEXT,
          api_key_enc TEXT NOT NULL,
          api_key_last4 TEXT NOT NULL DEFAULT '',
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )`;
      await sql`
        CREATE TABLE IF NOT EXISTS designs (
          id BIGSERIAL PRIMARY KEY,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          title TEXT NOT NULL,
          prompt TEXT NOT NULL,
          gender TEXT NOT NULL DEFAULT '',
          category TEXT NOT NULL DEFAULT '',
          region TEXT NOT NULL DEFAULT '',
          season TEXT NOT NULL DEFAULT '',
          fabric TEXT NOT NULL DEFAULT '',
          colours TEXT NOT NULL DEFAULT '',
          sizes TEXT NOT NULL DEFAULT '',
          mockup_image_url TEXT,
          brief TEXT NOT NULL DEFAULT '',
          source TEXT NOT NULL DEFAULT 'template'
        )`;
      await sql`
        CREATE TABLE IF NOT EXISTS stores (
          id BIGSERIAL PRIMARY KEY,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          user_id BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
          name TEXT NOT NULL,
          slug TEXT NOT NULL UNIQUE,
          bio TEXT NOT NULL DEFAULT '',
          report_token TEXT NOT NULL
        )`;
      await sql`
        CREATE TABLE IF NOT EXISTS store_designs (
          store_id BIGINT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
          design_id BIGINT NOT NULL REFERENCES designs(id) ON DELETE CASCADE,
          price NUMERIC(10,2),
          currency TEXT NOT NULL DEFAULT 'USD',
          PRIMARY KEY (store_id, design_id)
        )`;
      await sql`
        CREATE TABLE IF NOT EXISTS user_stripe_keys (
          user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
          publishable_key TEXT,
          secret_key_enc TEXT,
          secret_key_last4 TEXT,
          webhook_secret_enc TEXT,
          webhook_secret_last4 TEXT,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )`;
      // Idempotent upgrades for DBs created before these columns existed.
      await sql`ALTER TABLE store_designs ADD COLUMN IF NOT EXISTS sizes TEXT`;
      await sql`ALTER TABLE user_stripe_keys ADD COLUMN IF NOT EXISTS webhook_secret_enc TEXT`;
      await sql`ALTER TABLE user_stripe_keys ADD COLUMN IF NOT EXISTS webhook_secret_last4 TEXT`;
    })().catch((e) => {
      mainReady = null;
      throw e;
    });
  }
  return mainReady;
}

const SALE_REPORT_COLUMNS = `
  id BIGSERIAL PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  store_id BIGINT,
  store_slug TEXT,
  design_id BIGINT,
  design_title TEXT,
  image_url TEXT,
  colour TEXT,
  sizes TEXT,
  fabric TEXT,
  price NUMERIC(10,2),
  currency TEXT DEFAULT 'USD',
  buyer_email TEXT,
  ship_name TEXT,
  ship_address TEXT,
  ship_city TEXT,
  ship_state TEXT,
  ship_zip TEXT,
  ship_country TEXT,
  source TEXT DEFAULT 'manual'
`;

export function ensureReportsSchema(): Promise<void> {
  if (!reportsReady) {
    reportsReady = (async () => {
      const sql = sqlReports();
      if (usingSeparateReportsDb()) {
        await sql.query(`CREATE TABLE IF NOT EXISTS sale_reports (${SALE_REPORT_COLUMNS})`);
        await sql.query(`ALTER TABLE sale_reports ADD COLUMN IF NOT EXISTS stripe_session_id TEXT`);
        await sql.query(`CREATE UNIQUE INDEX IF NOT EXISTS sale_reports_stripe_session_uidx ON sale_reports (stripe_session_id) WHERE stripe_session_id IS NOT NULL`);
      } else {
        await sql.query(`CREATE SCHEMA IF NOT EXISTS ops`);
        await sql.query(`CREATE TABLE IF NOT EXISTS ops.sale_reports (${SALE_REPORT_COLUMNS})`);
        await sql.query(`ALTER TABLE ops.sale_reports ADD COLUMN IF NOT EXISTS stripe_session_id TEXT`);
        await sql.query(`CREATE UNIQUE INDEX IF NOT EXISTS sale_reports_stripe_session_uidx ON ops.sale_reports (stripe_session_id) WHERE stripe_session_id IS NOT NULL`);
      }
    })().catch((e) => {
      reportsReady = null;
      throw e;
    });
  }
  return reportsReady;
}

/** Fully-qualified sale_reports table reference for the active reports DB. */
export function saleReportsTable(): string {
  return usingSeparateReportsDb() ? "sale_reports" : "ops.sale_reports";
}

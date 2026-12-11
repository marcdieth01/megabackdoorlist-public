import postgres from "postgres";
import seed from "@/data/seed.json";
import type { Entry } from "./types";

type Sql = ReturnType<typeof postgres>;

const g = globalThis as unknown as { __sql?: Sql; __schemaReady?: Promise<void> };

export function dbUrl(): string | undefined {
  return (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.DATABASE_URL_UNPOOLED ||
    process.env.POSTGRES_URL_NON_POOLING ||
    undefined
  );
}

export function hasDb(): boolean {
  return !!dbUrl();
}

export function sql(): Sql {
  const url = dbUrl();
  if (!url) throw new Error("DATABASE_URL is not set");
  if (!g.__sql) {
    g.__sql = postgres(url, {
      max: 3,
      idle_timeout: 20,
      connect_timeout: 10,
      prepare: false,
      ssl: /localhost|127\.0\.0\.1/.test(url) ? false : "require",
    });
  }
  return g.__sql;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS entries (
  id SERIAL PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  industry TEXT NOT NULL DEFAULT 'Other',
  after_tax TEXT NOT NULL DEFAULT 'unknown',
  mbdr TEXT NOT NULL DEFAULT 'unclear',
  conversion TEXT NOT NULL DEFAULT 'unknown',
  notes TEXT NOT NULL DEFAULT '',
  last_verified DATE,
  sources JSONB NOT NULL DEFAULT '[]'::jsonb,
  published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS submissions (
  id SERIAL PRIMARY KEY,
  employer TEXT NOT NULL,
  entry_slug TEXT,
  details TEXT NOT NULL,
  source_url TEXT,
  email TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  admin_note TEXT,
  ip_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_at TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS signups (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  source TEXT,
  resend_contact_id TEXT,
  welcome_sent_at TIMESTAMPTZ,
  welcome_email_id TEXT,
  unsubscribed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS zero_result_searches (
  id SERIAL PRIMARY KEY,
  query TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS pageviews (
  id BIGSERIAL PRIMARY KEY,
  path TEXT NOT NULL,
  referrer TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS pageviews_created_idx ON pageviews (created_at);
CREATE TABLE IF NOT EXISTS sponsor_weeks (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  tagline TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL,
  week_start DATE NOT NULL,
  week_end DATE NOT NULL,
  price_usd INTEGER NOT NULL DEFAULT 50,
  status TEXT NOT NULL DEFAULT 'booked',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sponsor_clicks (
  id BIGSERIAL PRIMARY KEY,
  sponsor_slug TEXT NOT NULL,
  sponsor_week_id INTEGER,
  referrer TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sponsor_inquiries (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT,
  website TEXT,
  message TEXT NOT NULL,
  emailed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS errors (
  id SERIAL PRIMARY KEY,
  where_at TEXT NOT NULL,
  message TEXT NOT NULL,
  detail TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
`;

// Additive, idempotent column adds for existing databases created from earlier SCHEMA versions.
const SCHEMA_MIGRATIONS = `
ALTER TABLE signups ADD COLUMN IF NOT EXISTS source TEXT;
ALTER TABLE signups ADD COLUMN IF NOT EXISTS resend_contact_id TEXT;
ALTER TABLE signups ADD COLUMN IF NOT EXISTS welcome_sent_at TIMESTAMPTZ;
ALTER TABLE signups ADD COLUMN IF NOT EXISTS welcome_email_id TEXT;
ALTER TABLE signups ADD COLUMN IF NOT EXISTS unsubscribed_at TIMESTAMPTZ;
`;

async function initSchema(): Promise<void> {
  const db = sql();
  await db.unsafe(SCHEMA);
  await db.unsafe(SCHEMA_MIGRATIONS);
  const [{ count }] = await db<{ count: string }[]>`SELECT count(*)::text AS count FROM entries`;
  if (Number(count) === 0) {
    for (const e of seed as Entry[]) {
      await db`
        INSERT INTO entries (slug, name, industry, after_tax, mbdr, conversion, notes, last_verified, sources)
        VALUES (${e.slug}, ${e.name}, ${e.industry}, ${e.after_tax}, ${e.mbdr}, ${e.conversion}, ${e.notes},
                ${e.last_verified}, ${db.json(e.sources as unknown as postgres.JSONValue)})
        ON CONFLICT (slug) DO NOTHING`;
    }
  }
}

/** Creates tables and seeds entries on first use. Safe to call often. */
export function ensureSchema(): Promise<void> {
  if (!g.__schemaReady) {
    g.__schemaReady = initSchema().catch((err) => {
      g.__schemaReady = undefined;
      throw err;
    });
  }
  return g.__schemaReady;
}

function rowToEntry(r: Record<string, unknown>): Entry {
  const lv = r.last_verified as Date | string | null;
  return {
    slug: String(r.slug),
    name: String(r.name),
    industry: String(r.industry),
    after_tax: r.after_tax as Entry["after_tax"],
    mbdr: r.mbdr as Entry["mbdr"],
    conversion: r.conversion as Entry["conversion"],
    notes: String(r.notes ?? ""),
    last_verified: lv ? (lv instanceof Date ? lv.toISOString().slice(0, 10) : String(lv).slice(0, 10)) : "",
    sources: (r.sources as Entry["sources"]) ?? [],
  };
}

const MBDR_ORDER = { yes: 0, unclear: 1, no: 2 } as const;

export function sortEntries(list: Entry[]): Entry[] {
  return [...list].sort(
    (a, b) =>
      MBDR_ORDER[a.mbdr] - MBDR_ORDER[b.mbdr] ||
      Number(b.sources.some((s) => s.kind === "official")) - Number(a.sources.some((s) => s.kind === "official")) ||
      a.name.localeCompare(b.name),
  );
}

export async function getEntries(): Promise<Entry[]> {
  if (!hasDb()) return sortEntries(seed as Entry[]);
  try {
    await ensureSchema();
    const rows = await sql()`SELECT * FROM entries WHERE published = TRUE`;
    return sortEntries(rows.map(rowToEntry));
  } catch (err) {
    await logError("getEntries", err);
    return sortEntries(seed as Entry[]);
  }
}

export async function getEntry(slug: string): Promise<Entry | null> {
  const all = await getEntries();
  return all.find((e) => e.slug === slug) ?? null;
}

export async function logError(where: string, err: unknown, detail?: string): Promise<void> {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`[${where}]`, message);
  if (!hasDb()) return;
  try {
    await sql()`INSERT INTO errors (where_at, message, detail) VALUES (${where}, ${message.slice(0, 2000)}, ${detail ?? null})`;
  } catch {
    /* ignore */
  }
}

export interface ActiveSponsor {
  id: number;
  slug: string;
  name: string;
  tagline: string;
}

export async function getActiveSponsor(): Promise<ActiveSponsor | null> {
  if (!hasDb()) return null;
  try {
    await ensureSchema();
    const rows = await sql()<ActiveSponsor[]>`
      SELECT id, slug, name, tagline FROM sponsor_weeks
      WHERE status IN ('booked','paid','live') AND week_start <= CURRENT_DATE AND week_end >= CURRENT_DATE
      ORDER BY week_start DESC LIMIT 1`;
    return rows[0] ?? null;
  } catch (err) {
    await logError("getActiveSponsor", err);
    return null;
  }
}

export interface PublicStats {
  subscribers: number;
  pageviews30d: number;
  entries: number;
}

export async function getPublicStats(): Promise<PublicStats> {
  const entries = (await getEntries()).length;
  if (!hasDb()) return { subscribers: 0, pageviews30d: 0, entries };
  try {
    await ensureSchema();
    const db = sql();
    const [s] = await db<{ n: string }[]>`SELECT count(*)::text AS n FROM signups WHERE unsubscribed_at IS NULL`;
    const [p] = await db<{ n: string }[]>`SELECT count(*)::text AS n FROM pageviews WHERE created_at > now() - interval '30 days'`;
    return { subscribers: Number(s.n), pageviews30d: Number(p.n), entries };
  } catch (err) {
    await logError("getPublicStats", err);
    return { subscribers: 0, pageviews30d: 0, entries };
  }
}

export async function getSignupCount(): Promise<number> {
  if (!hasDb()) return 0;
  try {
    await ensureSchema();
    const [s] = await sql()`SELECT count(*)::int AS n FROM signups WHERE unsubscribed_at IS NULL`;
    return Number(s.n);
  } catch (err) {
    await logError("getSignupCount", err);
    return 0;
  }
}


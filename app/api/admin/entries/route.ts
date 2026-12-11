import { NextResponse } from "next/server";
import type postgres from "postgres";
import { adminHandler } from "@/lib/adminRoute";
import { sql } from "@/lib/db";
import { validUrl } from "@/lib/http";
import type { Conversion, Entry, Mbdr, YesNo } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CONV = ["in_plan", "in_service", "both", "unknown", "not_available"] as const;
const YN = ["yes", "no", "unknown"] as const;
const MBDR = ["yes", "no", "unclear"] as const;
const KINDS = ["official", "third_party", "user_reported"] as const;

function asDate(v: unknown): string {
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "string" && v) return v.slice(0, 10);
  return "";
}

function rowToEntry(r: Record<string, unknown>): Entry {
  return {
    slug: String(r.slug),
    name: String(r.name),
    industry: String(r.industry),
    after_tax: r.after_tax as Entry["after_tax"],
    mbdr: r.mbdr as Entry["mbdr"],
    conversion: r.conversion as Entry["conversion"],
    notes: String(r.notes ?? ""),
    last_verified: asDate(r.last_verified),
    sources: (r.sources as Entry["sources"]) ?? [],
  };
}

function parseSources(raw: unknown): Entry["sources"] | { error: string } {
  if (!Array.isArray(raw)) return { error: "sources must be an array" };
  const out: Entry["sources"] = [];
  for (const item of raw) {
    const s = (item || {}) as Record<string, unknown>;
    const url = validUrl(String(s.url || ""));
    if (!url) return { error: `invalid source url: ${String(s.url || "")}` };
    const kind = String(s.kind || "");
    if (!(KINDS as readonly string[]).includes(kind)) {
      return { error: `invalid source kind: ${kind}` };
    }
    const source: Entry["sources"][number] = {
      url,
      label: String(s.label || s.url || "Source").slice(0, 200),
      kind: kind as Entry["sources"][number]["kind"],
    };
    if (s.note) source.note = String(s.note).slice(0, 1000);
    out.push(source);
  }
  return out;
}

export const GET = adminHandler(async (req) => {
  const slugs = (new URL(req.url).searchParams.get("slugs") || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const db = sql();
  const rows = slugs.length
    ? await db`SELECT * FROM entries WHERE slug = ANY(${slugs})`
    : await db`SELECT * FROM entries ORDER BY slug`;
  const bySlug = new Map(rows.map((r) => [String((r as Record<string, unknown>).slug), r]));
  const ordered = slugs.length ? slugs.map((s) => bySlug.get(s)).filter(Boolean) : rows;
  const entries = ordered.map((r) => rowToEntry(r as Record<string, unknown>));
  const missing = slugs.filter((s) => !bySlug.has(s));
  return NextResponse.json({ count: entries.length, missing, entries });
});

export const POST = adminHandler(async (req) => {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const updates = body.updates;
  if (!Array.isArray(updates) || updates.length === 0) {
    return NextResponse.json({ error: "updates array required" }, { status: 400 });
  }

  type Patch = {
    slug: string;
    name?: string;
    industry?: string;
    after_tax?: YesNo;
    mbdr?: Mbdr;
    conversion?: Conversion;
    notes?: string;
    last_verified?: string;
    sources?: Entry["sources"];
  };
  const patches: Patch[] = [];
  for (const raw of updates) {
    const u = (raw || {}) as Record<string, unknown>;
    const slug = String(u.slug || "").trim();
    if (!slug) return NextResponse.json({ error: "each update needs a slug" }, { status: 400 });
    const p: Patch = { slug };
    if (u.name !== undefined) p.name = String(u.name).slice(0, 200);
    if (u.industry !== undefined) p.industry = String(u.industry).slice(0, 100);
    if (u.after_tax !== undefined) {
      if (!(YN as readonly string[]).includes(String(u.after_tax))) {
        return NextResponse.json({ error: `invalid after_tax for ${slug}` }, { status: 400 });
      }
      p.after_tax = u.after_tax as YesNo;
    }
    if (u.mbdr !== undefined) {
      if (!(MBDR as readonly string[]).includes(String(u.mbdr))) {
        return NextResponse.json({ error: `invalid mbdr for ${slug}` }, { status: 400 });
      }
      p.mbdr = u.mbdr as Mbdr;
    }
    if (u.conversion !== undefined) {
      if (!(CONV as readonly string[]).includes(String(u.conversion))) {
        return NextResponse.json({ error: `invalid conversion for ${slug}` }, { status: 400 });
      }
      p.conversion = u.conversion as Conversion;
    }
    if (u.notes !== undefined) p.notes = String(u.notes).slice(0, 4000);
    if (u.last_verified !== undefined) {
      const d = String(u.last_verified);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) {
        return NextResponse.json({ error: `invalid last_verified for ${slug}` }, { status: 400 });
      }
      p.last_verified = d;
    }
    if (u.sources !== undefined) {
      const sources = parseSources(u.sources);
      if ("error" in sources) {
        return NextResponse.json({ error: `${slug}: ${sources.error}` }, { status: 400 });
      }
      p.sources = sources;
    }
    patches.push(p);
  }

  const slugs = patches.map((p) => p.slug);
  if (new Set(slugs).size !== slugs.length) {
    return NextResponse.json({ error: "duplicate slug in updates" }, { status: 400 });
  }

  const db = sql();
  try {
    const result = await db.begin(async (tx) => {
      const before: Entry[] = [];
      const after: Entry[] = [];
      for (const p of patches) {
        const [existing] = await tx`SELECT * FROM entries WHERE slug = ${p.slug} FOR UPDATE`;
        if (!existing) throw new Error(`entry not found: ${p.slug}`);
        const cur = existing as Record<string, unknown>;
        before.push(rowToEntry(cur));
        const name = p.name ?? String(cur.name);
        const industry = p.industry ?? String(cur.industry);
        const after_tax = p.after_tax ?? String(cur.after_tax);
        const mbdr = p.mbdr ?? String(cur.mbdr);
        const conversion = p.conversion ?? String(cur.conversion);
        const notes = p.notes ?? String(cur.notes ?? "");
        const last_verified = p.last_verified ?? asDate(cur.last_verified);
        const sources = p.sources ?? ((cur.sources as Entry["sources"]) || []);
        const json = tx.json(sources as unknown as postgres.JSONValue);
        const [row] = await tx`
          UPDATE entries SET
            name=${name}, industry=${industry}, after_tax=${after_tax}, mbdr=${mbdr},
            conversion=${conversion}, notes=${notes}, last_verified=${last_verified},
            sources=${json}, updated_at=now()
          WHERE slug=${p.slug}
          RETURNING *`;
        after.push(rowToEntry(row as Record<string, unknown>));
      }
      return { before, after };
    });
    return NextResponse.json({ ok: true, count: result.after.length, before: result.before, after: result.after });
  } catch (err) {
    const message = err instanceof Error ? err.message : "error";
    const status = message.startsWith("entry not found:") ? 404 : 500;
    return NextResponse.json({ error: message }, { status });
  }
});

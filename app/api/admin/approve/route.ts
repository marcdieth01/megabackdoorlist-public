import { NextResponse } from "next/server";
import type postgres from "postgres";
import { adminHandler } from "@/lib/adminRoute";
import { sql } from "@/lib/db";
import { slugify, validUrl } from "@/lib/http";

export const runtime = "nodejs";

const CONV = ["in_plan", "in_service", "both", "unknown", "not_available"];
const YN = ["yes", "no", "unknown"];
const MBDR = ["yes", "no", "unclear"];

/**
 * Body: { id, action: "approve" | "reject" | "delete", note?, entry?: {
 *   slug?, name?, industry?, after_tax?, mbdr?, conversion?, notes?, last_verified?, sources?: [{url,label,kind}] } }
 * approve creates or updates the entry (matched by entry.slug, the submission's entry_slug, or a slug of the employer name).
 */
export const POST = adminHandler(async (req) => {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const id = Number(body.id);
  const action = String(body.action || "");
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "id required" }, { status: 400 });
  const db = sql();
  const [sub] = await db`SELECT * FROM submissions WHERE id = ${id}`;
  if (!sub) return NextResponse.json({ error: "submission not found" }, { status: 404 });
  const note = typeof body.note === "string" ? body.note.slice(0, 1000) : null;

  if (action === "delete") {
    await db`DELETE FROM submissions WHERE id = ${id}`;
    return NextResponse.json({ ok: true, deleted: id });
  }
  if (action === "reject") {
    await db`UPDATE submissions SET status = 'rejected', admin_note = ${note}, reviewed_at = now() WHERE id = ${id}`;
    return NextResponse.json({ ok: true, id, status: "rejected" });
  }
  if (action !== "approve") return NextResponse.json({ error: "action must be approve, reject or delete" }, { status: 400 });

  const e = (body.entry || {}) as Record<string, unknown>;
  const slug = slugify(String(e.slug || sub.entry_slug || e.name || sub.employer));
  if (!slug) return NextResponse.json({ error: "could not derive slug" }, { status: 400 });
  const [existing] = await db`SELECT * FROM entries WHERE slug = ${slug}`;

  const pick = (k: string, allowed: string[] | null, fallback: string) => {
    const v = e[k];
    if (typeof v === "string" && (!allowed || allowed.includes(v))) return v;
    return existing ? String(existing[k]) : fallback;
  };
  let sources = Array.isArray(e.sources) ? (e.sources as Record<string, unknown>[]) : null;
  if (sources) {
    sources = sources
      .map((s) => ({
        url: validUrl(String(s.url || "")),
        label: String(s.label || s.url || "Source").slice(0, 200),
        kind: ["official", "third_party", "user_reported"].includes(String(s.kind)) ? String(s.kind) : "user_reported",
        ...(s.note ? { note: String(s.note).slice(0, 500) } : {}),
      }))
      .filter((s) => s.url);
  } else if (existing) {
    sources = existing.sources as Record<string, unknown>[];
  } else {
    sources = sub.source_url ? [{ url: sub.source_url, label: "Submitted source", kind: "user_reported" }] : [];
  }
  const lastVerified =
    typeof e.last_verified === "string" && /^\d{4}-\d{2}-\d{2}$/.test(e.last_verified)
      ? e.last_verified
      : new Date().toISOString().slice(0, 10);
  const vals = {
    name: pick("name", null, String(sub.employer)),
    industry: pick("industry", null, "Other"),
    after_tax: pick("after_tax", YN, "unknown"),
    mbdr: pick("mbdr", MBDR, "unclear"),
    conversion: pick("conversion", CONV, "unknown"),
    notes: pick("notes", null, String(sub.details).slice(0, 1000)),
  };
  const json = db.json(sources as unknown as postgres.JSONValue);
  if (existing) {
    await db`UPDATE entries SET name=${vals.name}, industry=${vals.industry}, after_tax=${vals.after_tax}, mbdr=${vals.mbdr},
      conversion=${vals.conversion}, notes=${vals.notes}, sources=${json}, last_verified=${lastVerified}, published=TRUE, updated_at=now()
      WHERE slug=${slug}`;
  } else {
    await db`INSERT INTO entries (slug, name, industry, after_tax, mbdr, conversion, notes, last_verified, sources)
      VALUES (${slug}, ${vals.name}, ${vals.industry}, ${vals.after_tax}, ${vals.mbdr}, ${vals.conversion}, ${vals.notes}, ${lastVerified}, ${json})`;
  }
  await db`UPDATE submissions SET status='approved', entry_slug=${slug}, admin_note=${note}, reviewed_at=now() WHERE id=${id}`;
  return NextResponse.json({ ok: true, id, status: "approved", entry: slug, created: !existing });
});

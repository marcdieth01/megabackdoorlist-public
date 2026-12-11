import { NextResponse } from "next/server";
import { adminHandler } from "@/lib/adminRoute";
import { sql } from "@/lib/db";
import { slugify, validUrl } from "@/lib/http";
import { SPONSOR_PRICE_USD } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = adminHandler(async () => {
  const db = sql();
  const weeks = await db`
    SELECT w.*, (SELECT count(*)::int FROM sponsor_clicks c WHERE c.sponsor_week_id = w.id) AS clicks
    FROM sponsor_weeks w ORDER BY week_start DESC LIMIT 100`;
  const inquiries = await db`SELECT * FROM sponsor_inquiries ORDER BY created_at DESC LIMIT 50`;
  return NextResponse.json({ sponsor_weeks: weeks, inquiries });
});

/**
 * Create:  { name, url, week_start: "YYYY-MM-DD", tagline?, slug?, price_usd?, status? }  (week_end = start + 6 days)
 * Update:  { id, status?, tagline?, url?, name? }
 * Delete:  { id, delete: true }
 * Delete a sponsor inquiry: { inquiry_id, delete: true }
 */
export const POST = adminHandler(async (req) => {
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const db = sql();
  if (b.inquiry_id && b.delete === true) {
    const iid = Number(b.inquiry_id);
    const gone = await db`DELETE FROM sponsor_inquiries WHERE id = ${iid} RETURNING id`;
    if (!gone.length) return NextResponse.json({ error: "not found" }, { status: 404 });
    return NextResponse.json({ ok: true, deleted_inquiry: iid });
  }
  if (b.id) {
    const id = Number(b.id);
    if (b.delete === true) {
      await db`DELETE FROM sponsor_weeks WHERE id = ${id}`;
      return NextResponse.json({ ok: true, deleted: id });
    }
    const [cur] = await db`SELECT * FROM sponsor_weeks WHERE id = ${id}`;
    if (!cur) return NextResponse.json({ error: "not found" }, { status: 404 });
    const url = typeof b.url === "string" ? validUrl(b.url) : cur.url;
    if (!url) return NextResponse.json({ error: "invalid url" }, { status: 400 });
    const [row] = await db`UPDATE sponsor_weeks SET
      status = ${typeof b.status === "string" ? b.status : cur.status},
      tagline = ${typeof b.tagline === "string" ? b.tagline.slice(0, 140) : cur.tagline},
      name = ${typeof b.name === "string" ? b.name.slice(0, 100) : cur.name},
      url = ${url}
      WHERE id = ${id} RETURNING *`;
    return NextResponse.json({ ok: true, sponsor_week: row });
  }
  const name = typeof b.name === "string" ? b.name.trim().slice(0, 100) : "";
  const url = validUrl(String(b.url || ""));
  const start = String(b.week_start || "");
  if (!name || !url || !/^\d{4}-\d{2}-\d{2}$/.test(start)) {
    return NextResponse.json({ error: "name, url and week_start (YYYY-MM-DD) required" }, { status: 400 });
  }
  const slug = slugify(String(b.slug || name));
  const [row] = await db`
    INSERT INTO sponsor_weeks (slug, name, tagline, url, week_start, week_end, price_usd, status)
    VALUES (${slug}, ${name}, ${typeof b.tagline === "string" ? b.tagline.slice(0, 140) : ""}, ${url},
            ${start}, (${start}::date + 6), ${Number(b.price_usd) || SPONSOR_PRICE_USD}, ${typeof b.status === "string" ? b.status : "booked"})
    RETURNING *`;
  return NextResponse.json({ ok: true, sponsor_week: row });
});

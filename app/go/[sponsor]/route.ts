import { NextResponse } from "next/server";
import { ensureSchema, hasDb, logError, sql } from "@/lib/db";
import { siteUrl } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: { params: Promise<{ sponsor: string }> }) {
  const { sponsor } = await ctx.params;
  const slug = sponsor.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 80);
  const fallback = `${siteUrl()}/sponsor`;
  if (!hasDb() || !slug) return NextResponse.redirect(fallback, 302);
  try {
    await ensureSchema();
    const db = sql();
    const [w] = await db<{ id: number; url: string }[]>`
      SELECT id, url FROM sponsor_weeks WHERE slug = ${slug}
      ORDER BY (week_start <= CURRENT_DATE AND week_end >= CURRENT_DATE) DESC, week_start DESC LIMIT 1`;
    if (!w) return NextResponse.redirect(fallback, 302);
    const ref = (req.headers.get("referer") || "").slice(0, 500) || null;
    await db`INSERT INTO sponsor_clicks (sponsor_slug, sponsor_week_id, referrer) VALUES (${slug}, ${w.id}, ${ref})`;
    const dest = new URL(w.url);
    if (!dest.searchParams.has("utm_source")) {
      dest.searchParams.set("utm_source", "megabackdoorlist");
      dest.searchParams.set("utm_medium", "sponsor");
    }
    return NextResponse.redirect(dest.toString(), 302);
  } catch (err) {
    await logError("go", err, slug);
    return NextResponse.redirect(fallback, 302);
  }
}

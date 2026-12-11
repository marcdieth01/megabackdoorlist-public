import { NextResponse } from "next/server";
import { adminHandler } from "@/lib/adminRoute";
import { sql } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = adminHandler(async () => {
  const db = sql();
  const [c] = await db`
    SELECT
      (SELECT count(*) FROM entries WHERE published)::int AS entries,
      (SELECT count(*) FROM submissions WHERE status='pending')::int AS pending_submissions,
      (SELECT count(*) FROM signups WHERE unsubscribed_at IS NULL)::int AS subscribers,
      (SELECT count(*) FROM signups WHERE unsubscribed_at IS NULL AND created_at > now() - interval '7 days')::int AS subscribers_7d,
      (SELECT count(*) FROM signups WHERE unsubscribed_at IS NOT NULL)::int AS unsubscribed,
      (SELECT count(*) FROM signups WHERE welcome_sent_at > now() - interval '1 day')::int AS welcomes_24h,
      (SELECT count(*) FROM pageviews WHERE created_at > now() - interval '1 day')::int AS pageviews_24h,
      (SELECT count(*) FROM pageviews WHERE created_at > now() - interval '7 days')::int AS pageviews_7d,
      (SELECT count(*) FROM pageviews WHERE created_at > now() - interval '30 days')::int AS pageviews_30d,
      (SELECT count(*) FROM sponsor_clicks WHERE created_at > now() - interval '30 days')::int AS sponsor_clicks_30d,
      (SELECT count(*) FROM sponsor_inquiries)::int AS sponsor_inquiries,
      (SELECT count(*) FROM zero_result_searches WHERE created_at > now() - interval '30 days')::int AS zero_result_searches_30d,
      (SELECT count(*) FROM errors WHERE created_at > now() - interval '7 days')::int AS errors_7d`;
  const topPages = await db`
    SELECT path, count(*)::int AS views FROM pageviews WHERE created_at > now() - interval '30 days'
    GROUP BY path ORDER BY views DESC LIMIT 15`;
  const daily = await db`
    SELECT to_char(date_trunc('day', created_at), 'YYYY-MM-DD') AS day, count(*)::int AS views
    FROM pageviews WHERE created_at > now() - interval '30 days' GROUP BY 1 ORDER BY 1`;
  const recentErrors = await db`SELECT where_at, message, created_at FROM errors ORDER BY created_at DESC LIMIT 10`;
  const inquiries = await db`SELECT id, name, email, company, website, message, emailed, created_at FROM sponsor_inquiries ORDER BY created_at DESC LIMIT 20`;
  const signupsBySource = await db`
    SELECT coalesce(nullif(trim(source), ''), '(none)') AS source, count(*)::int AS n
    FROM signups
    GROUP BY 1
    ORDER BY n DESC, source ASC`;
  return NextResponse.json({
    counts: c,
    signups_by_source: signupsBySource,
    top_pages_30d: topPages,
    daily_pageviews_30d: daily,
    recent_errors: recentErrors,
    recent_sponsor_inquiries: inquiries,
  });
});

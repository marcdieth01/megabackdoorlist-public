import { NextResponse } from "next/server";
import { adminHandler } from "@/lib/adminRoute";
import { sql } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = adminHandler(async (req) => {
  const days = Math.min(365, Math.max(1, Number(new URL(req.url).searchParams.get("days")) || 30));
  const rows = await sql()`
    SELECT query, count(*)::int AS times, max(created_at) AS last_seen
    FROM zero_result_searches WHERE created_at > now() - make_interval(days => ${days})
    GROUP BY query ORDER BY times DESC, last_seen DESC LIMIT 200`;
  return NextResponse.json({ days, zero_result_searches: rows });
});

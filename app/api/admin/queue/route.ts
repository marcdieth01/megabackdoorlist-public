import { NextResponse } from "next/server";
import { adminHandler } from "@/lib/adminRoute";
import { sql } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = adminHandler(async (req) => {
  const status = new URL(req.url).searchParams.get("status") || "pending";
  const rows = await sql()`
    SELECT id, employer, entry_slug, details, source_url, email, status, admin_note, created_at, reviewed_at
    FROM submissions WHERE status = ${status} ORDER BY created_at ASC LIMIT 200`;
  return NextResponse.json({ status, count: rows.length, submissions: rows });
});

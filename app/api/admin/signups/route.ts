import { NextResponse } from "next/server";
import { adminHandler } from "@/lib/adminRoute";
import { sql } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const DELETE = adminHandler(async (req) => {
  const email = (new URL(req.url).searchParams.get("email") || "").trim().toLowerCase();
  if (!email || !email.includes("@") || email.length > 254) {
    return NextResponse.json({ error: "email required" }, { status: 400 });
  }
  const rows = await sql()`DELETE FROM signups WHERE email = ${email} RETURNING id`;
  return NextResponse.json({ ok: true, deleted: rows.length });
});

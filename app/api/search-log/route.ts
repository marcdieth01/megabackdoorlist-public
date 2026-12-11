import { NextResponse } from "next/server";
import { ensureSchema, hasDb, sql } from "@/lib/db";
import { readBody, str } from "@/lib/http";

export const runtime = "nodejs";

/** Logs a search that returned zero results, so we know which employers to research. */
export async function POST(req: Request) {
  const body = await readBody(req);
  const q = str(body.q, 120).toLowerCase();
  if (q.length < 2 || !hasDb()) return NextResponse.json({ ok: true });
  try {
    await ensureSchema();
    await sql()`INSERT INTO zero_result_searches (query) VALUES (${q})`;
  } catch {
    /* ignore */
  }
  return NextResponse.json({ ok: true });
}

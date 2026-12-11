import { NextResponse } from "next/server";
import { checkAdmin } from "./admin";
import { ensureSchema, hasDb, logError } from "./db";

/** Wraps an admin handler with auth, DB checks, and error logging. */
export function adminHandler(fn: (req: Request) => Promise<Response>) {
  return async (req: Request) => {
    const denied = checkAdmin(req);
    if (denied) return denied;
    if (!hasDb()) return NextResponse.json({ error: "Database not configured" }, { status: 503 });
    try {
      await ensureSchema();
      return await fn(req);
    } catch (err) {
      await logError("admin", err, new URL(req.url).pathname);
      return NextResponse.json({ error: err instanceof Error ? err.message : "error" }, { status: 500 });
    }
  };
}

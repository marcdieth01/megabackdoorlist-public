import { headers } from "next/headers";
import { after } from "next/server";
import { ensureSchema, hasDb, sql } from "./db";

const BOT_RE = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|monitor|curl|wget|python|vercel-screenshot/i;

/** Counts a pageview server-side, after the response is sent. Skips bots. */
export async function trackPageview(path: string): Promise<void> {
  if (!hasDb()) return;
  const h = await headers();
  const ua = h.get("user-agent") || "";
  if (!ua || BOT_RE.test(ua)) return;
  if (h.get("purpose") === "prefetch" || h.get("next-router-prefetch")) return;
  const ref = (h.get("referer") || "").slice(0, 500) || null;
  after(async () => {
    try {
      await ensureSchema();
      await sql()`INSERT INTO pageviews (path, referrer) VALUES (${path.slice(0, 300)}, ${ref})`;
    } catch (err) {
      console.error("[trackPageview]", err);
    }
  });
}

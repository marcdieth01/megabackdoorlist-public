import { NextResponse } from "next/server";
import { ensureSchema, hasDb, logError, sql } from "@/lib/db";
import { setContactUnsubscribed } from "@/lib/email";
import { verifyUnsubscribeToken } from "@/lib/unsubscribe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function tokenFrom(req: Request): unknown {
  return new URL(req.url).searchParams.get("t");
}

async function performUnsubscribe(email: string): Promise<{ ok: boolean }> {
  let resendOk = true;
  try {
    const r = await setContactUnsubscribed(email, true);
    if (!r.ok) {
      resendOk = false;
      await logError("unsubscribe.resend", JSON.stringify(r.body).slice(0, 500), email.replace(/^[^@]+/, "***"));
    }
  } catch (err) {
    resendOk = false;
    await logError("unsubscribe.resend", err, email.replace(/^[^@]+/, "***"));
  }
  if (hasDb()) {
    try {
      await ensureSchema();
      await sql()`UPDATE signups SET unsubscribed_at = COALESCE(unsubscribed_at, now()) WHERE email = ${email}`;
    } catch (err) {
      await logError("unsubscribe.db", err, email.replace(/^[^@]+/, "***"));
    }
  }
  return { ok: resendOk };
}

function page(title: string, body: string, status = 200): NextResponse {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title} | After-Tax 401k List</title>
  <style>
    body { margin:0; background:#fbfaf7; color:#16181d; font:16px/1.5 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif; }
    .wrap { max-width:560px; margin:0 auto; padding:40px 16px; }
    a { color:#0f6b4f; }
    .brand { font-weight:800; text-decoration:none; color:#16181d; }
    .brand span { color:#0f6b4f; }
  </style>
</head>
<body>
  <div class="wrap">
    <p><a href="/" class="brand">After-Tax <span>401k</span> List</a></p>
    <h1>${title}</h1>
    <p>${body}</p>
    <p><a href="/">Back to the list</a></p>
  </div>
</body>
</html>`;
  return new NextResponse(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

export async function GET(req: Request) {
  const email = verifyUnsubscribeToken(tokenFrom(req));
  if (!email) return page("This link isn't valid", "That unsubscribe link is invalid or expired. If you still get emails, reply to one and we'll take you off the list.", 400);
  await performUnsubscribe(email);
  return page("You're unsubscribed", "You've been unsubscribed from the After-Tax 401k List. You won't get the Tuesday email.");
}

/** RFC 8058 one-click unsubscribe. Return 200 with an empty body. */
export async function POST(req: Request) {
  const email = verifyUnsubscribeToken(tokenFrom(req));
  if (!email) return new NextResponse(null, { status: 400, headers: { "Cache-Control": "no-store" } });
  await performUnsubscribe(email);
  return new NextResponse(null, { status: 200, headers: { "Cache-Control": "no-store" } });
}

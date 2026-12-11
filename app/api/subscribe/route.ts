import { NextResponse } from "next/server";
import { checkEmail, addToNewsletter } from "@/lib/email";
import { hasDb, logError } from "@/lib/db";
import { readBody, str } from "@/lib/http";
import { sanitizeSignupSource } from "@/lib/signupSource";
import { markSignupRecord, sendWelcomeIfNew } from "@/lib/welcome";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await readBody(req);
  if (str(body.company_website)) return NextResponse.json({ ok: true }); // honeypot
  const check = await checkEmail(body.email);
  if (!check.ok) return NextResponse.json({ ok: false, error: check.reason }, { status: 400 });
  const email = check.email;
  const source = sanitizeSignupSource(body.source) || null;

  const r = await addToNewsletter(email);
  if (!r.ok) {
    await logError("subscribe.resend", r.error || "unknown", email.replace(/^[^@]+/, "***"));
    return NextResponse.json({ ok: false, error: "Signup is temporarily unavailable. Try again later." }, { status: 502 });
  }
  let isNewSubscriber = true;
  if (hasDb()) {
    try {
      const marked = await markSignupRecord(email, source, r.id ?? null);
      isNewSubscriber = marked.isNewSubscriber;
    } catch (err) {
      await logError("subscribe.db", err);
    }
  }
  // Welcome is best-effort: a send failure must not fail the signup.
  await sendWelcomeIfNew(email, isNewSubscriber);
  return NextResponse.json({ ok: true });
}

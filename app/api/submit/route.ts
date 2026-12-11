import { NextResponse } from "next/server";
import { ensureSchema, hasDb, logError, sql } from "@/lib/db";
import { checkEmail } from "@/lib/email";
import { ipHash, readBody, str, validUrl } from "@/lib/http";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await readBody(req);
  if (str(body.company_website)) return NextResponse.json({ ok: true }); // honeypot
  const employer = str(body.employer, 200);
  const details = str(body.details, 5000);
  const entrySlug = str(body.entry_slug, 100) || null;
  const sourceRaw = str(body.source_url, 1000);
  const emailRaw = str(body.email, 254);

  if (employer.length < 2) return NextResponse.json({ ok: false, error: "Enter the employer name." }, { status: 400 });
  if (details.length < 10) return NextResponse.json({ ok: false, error: "Add a few details about the plan." }, { status: 400 });
  const sourceUrl = sourceRaw ? validUrl(sourceRaw) : null;
  if (sourceRaw && !sourceUrl) return NextResponse.json({ ok: false, error: "The source link isn't a valid URL." }, { status: 400 });
  let email: string | null = null;
  if (emailRaw) {
    const c = await checkEmail(emailRaw, { checkMx: false });
    if (!c.ok) return NextResponse.json({ ok: false, error: c.reason }, { status: 400 });
    email = c.email;
  }
  if (!hasDb()) return NextResponse.json({ ok: false, error: "Submissions open soon." }, { status: 503 });
  try {
    await ensureSchema();
    const [row] = await sql()<{ id: number }[]>`
      INSERT INTO submissions (employer, entry_slug, details, source_url, email, ip_hash)
      VALUES (${employer}, ${entrySlug}, ${details}, ${sourceUrl}, ${email}, ${ipHash(req)})
      RETURNING id`;
    return NextResponse.json({ ok: true, id: row.id });
  } catch (err) {
    await logError("submit", err);
    return NextResponse.json({ ok: false, error: "Something went wrong. Try again later." }, { status: 500 });
  }
}

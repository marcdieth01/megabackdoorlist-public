import { NextResponse } from "next/server";
import { ensureSchema, hasDb, logError, sql } from "@/lib/db";
import { checkEmail, ownerRecipients, sendEmail } from "@/lib/email";
import { readBody, str, validUrl } from "@/lib/http";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await readBody(req);
  if (str(body.company_website)) return NextResponse.json({ ok: true }); // honeypot
  const name = str(body.name, 200);
  const company = str(body.company, 200) || null;
  const websiteRaw = str(body.website, 500);
  const message = str(body.message, 5000);
  if (name.length < 2) return NextResponse.json({ ok: false, error: "Enter your name." }, { status: 400 });
  if (message.length < 5) return NextResponse.json({ ok: false, error: "Add a short message." }, { status: 400 });
  const c = await checkEmail(body.email);
  if (!c.ok) return NextResponse.json({ ok: false, error: c.reason }, { status: 400 });
  const website = websiteRaw ? validUrl(websiteRaw.startsWith("http") ? websiteRaw : `https://${websiteRaw}`) : null;
  if (!hasDb()) return NextResponse.json({ ok: false, error: "The form opens soon." }, { status: 503 });

  let id: number;
  try {
    await ensureSchema();
    const [row] = await sql()<{ id: number }[]>`
      INSERT INTO sponsor_inquiries (name, email, company, website, message)
      VALUES (${name}, ${c.email}, ${company}, ${website}, ${message}) RETURNING id`;
    id = row.id;
  } catch (err) {
    await logError("sponsor-inquiry.db", err);
    return NextResponse.json({ ok: false, error: "Something went wrong. Try again later." }, { status: 500 });
  }

  const text = [
    `New sponsor inquiry #${id}`,
    ``,
    `Name: ${name}`,
    `Email: ${c.email}`,
    `Company: ${company ?? "-"}`,
    `Website: ${website ?? "-"}`,
    ``,
    message,
  ].join("\n");
  const recipients = ownerRecipients();
  if (recipients.length === 0) {
    return NextResponse.json({ ok: true });
  }
  const sent = await sendEmail({
    to: recipients,
    subject: `Sponsor inquiry: ${company || name}`,
    text,
    replyTo: c.email,
  });
  if (sent.ok) {
    await sql()`UPDATE sponsor_inquiries SET emailed = TRUE WHERE id = ${id}`.catch(() => {});
  } else {
    await logError("sponsor-inquiry.email", JSON.stringify(sent.body).slice(0, 500), `inquiry ${id}`);
  }
  return NextResponse.json({ ok: true });
}

import { ensureSchema, hasDb, logError, sql } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { unsubscribeUrl } from "@/lib/unsubscribe";

export const WELCOME_SUBJECT = "You're on the After-Tax 401k List";

/** Rolling 24-hour cap to stay under the Resend free-plan transactional limit. */
export const WELCOME_DAILY_LIMIT = 100;

/** Auto-send is off unless WELCOME_EMAIL_ENABLED is exactly "true". */
export function welcomeEmailEnabled(): boolean {
  return process.env.WELCOME_EMAIL_ENABLED === "true";
}

export function welcomeText(unsub: string): string {
  return [
    "You're on the After-Tax 401k List.",
    "",
    "Every Tuesday we'll email you employers that were newly added or updated, each with its sources, plus IRS limit changes when they're announced.",
    "",
    "The list is a crowdsourced reference of US employers whose 401(k) plans allow after-tax contributions and a Roth conversion or in-service withdrawal (the mega backdoor Roth). Plans change, so always confirm with your plan documents or benefits team. Nothing here is financial, tax, or legal advice.",
    "",
    "Search the list or add your employer: https://megabackdoorlist.com",
    "",
    `If this wasn't you, you can unsubscribe here: ${unsub}`,
  ].join("\n");
}

export function welcomeHtml(unsub: string): string {
  const safe = unsub.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>You're on the After-Tax 401k List</title>
</head>
<body style="margin:0;padding:0;background:#fbfaf7;color:#16181d;font:16px/1.5 ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <div style="max-width:560px;margin:0 auto;padding:24px 16px 40px;">
    <p style="font-weight:800;letter-spacing:-0.01em;margin:0 0 20px;">After-Tax <span style="color:#0f6b4f;">401k</span> List</p>
    <p style="margin:0 0 16px;">You're on the After-Tax 401k List.</p>
    <p style="margin:0 0 16px;">Every Tuesday we'll email you employers that were newly added or updated, each with its sources, plus IRS limit changes when they're announced.</p>
    <p style="margin:0 0 16px;">The list is a crowdsourced reference of US employers whose 401(k) plans allow after-tax contributions and a Roth conversion or in-service withdrawal (the mega backdoor Roth). Plans change, so always confirm with your plan documents or benefits team. Nothing here is financial, tax, or legal advice.</p>
    <p style="margin:0 0 24px;"><a href="https://megabackdoorlist.com" style="color:#0f6b4f;">Search the list or add your employer</a></p>
    <p style="margin:0;color:#5b616e;font-size:14px;">If this wasn't you, you can <a href="${safe}" style="color:#5b616e;">unsubscribe here</a>.</p>
  </div>
</body>
</html>`;
}

async function welcomeSendsInLastDay(): Promise<number> {
  if (!hasDb()) return 0;
  const [row] = await sql()`SELECT count(*)::int AS n FROM signups WHERE welcome_sent_at > now() - interval '1 day'`;
  return Number(row?.n ?? 0);
}

/**
 * Send the welcome email once to a newly added subscriber.
 * Failures are logged and never thrown, so they can't break signup.
 * Returns whether a send was attempted and whether it succeeded.
 */
export async function sendWelcomeIfNew(email: string, isNewSubscriber: boolean): Promise<void> {
  if (!isNewSubscriber) return;
  if (!welcomeEmailEnabled()) return;
  try {
    const unsub = unsubscribeUrl(email);
    if (!unsub) {
      await logError("welcome.skip", "unsubscribe token secret is not configured", email.replace(/^[^@]+/, "***"));
      return;
    }
    if (hasDb()) {
      const sent = await welcomeSendsInLastDay();
      if (sent >= WELCOME_DAILY_LIMIT) {
        await logError("welcome.skip", `daily limit ${WELCOME_DAILY_LIMIT} reached`, email.replace(/^[^@]+/, "***"));
        return;
      }
    }
    const result = await sendEmail({
      to: [email],
      subject: WELCOME_SUBJECT,
      text: welcomeText(unsub),
      html: welcomeHtml(unsub),
      headers: {
        "List-Unsubscribe": `<${unsub}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    });
    if (!result.ok) {
      await logError("welcome.send", JSON.stringify(result.body).slice(0, 500), email.replace(/^[^@]+/, "***"));
      return;
    }
    const id = (result.body as { id?: string } | null)?.id ?? null;
    if (hasDb()) {
      await sql()`UPDATE signups SET welcome_sent_at = now(), welcome_email_id = ${id}
                  WHERE email = ${email} AND welcome_sent_at IS NULL`;
    }
  } catch (err) {
    await logError("welcome.send", err, email.replace(/^[^@]+/, "***"));
  }
}

export async function markSignupRecord(
  email: string,
  source: string | null,
  resendContactId: string | null,
): Promise<{ isNewSubscriber: boolean }> {
  if (!hasDb()) return { isNewSubscriber: true };
  await ensureSchema();
  const existing = await sql()`SELECT welcome_sent_at, unsubscribed_at FROM signups WHERE email = ${email}`;
  if (existing.length === 0) {
    await sql()`INSERT INTO signups (email, source, resend_contact_id) VALUES (${email}, ${source}, ${resendContactId})
                ON CONFLICT (email) DO NOTHING`;
    return { isNewSubscriber: true };
  }
  const row = existing[0] as { welcome_sent_at: Date | string | null; unsubscribed_at: Date | string | null };
  if (row.unsubscribed_at) {
    await sql()`UPDATE signups
                SET unsubscribed_at = NULL,
                    source = COALESCE(${source}, source),
                    resend_contact_id = COALESCE(${resendContactId}, resend_contact_id),
                    welcome_sent_at = NULL,
                    welcome_email_id = NULL
                WHERE email = ${email}`;
    return { isNewSubscriber: true };
  }
  if (resendContactId) {
    await sql()`UPDATE signups SET resend_contact_id = COALESCE(resend_contact_id, ${resendContactId}) WHERE email = ${email}`;
  }
  // Already subscribed. Retry welcome only if a previous send never recorded success.
  return { isNewSubscriber: !row.welcome_sent_at };
}

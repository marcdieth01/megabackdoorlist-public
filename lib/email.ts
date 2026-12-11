import { resolveMx } from "node:dns/promises";

const DISPOSABLE = new Set([
  "mailinator.com", "guerrillamail.com", "guerrillamail.net", "guerrillamail.org", "sharklasers.com", "grr.la",
  "10minutemail.com", "10minutemail.net", "tempmail.com", "temp-mail.org", "temp-mail.io", "tempmail.net",
  "tempmailo.com", "tempr.email", "throwawaymail.com", "yopmail.com", "yopmail.net", "yopmail.fr",
  "getnada.com", "nada.email", "dispostable.com", "maildrop.cc", "mailnesia.com", "trashmail.com",
  "trashmail.net", "trashmail.de", "fakeinbox.com", "fakemail.net", "emailondeck.com", "mohmal.com",
  "mintemail.com", "mytemp.email", "spamgourmet.com", "spam4.me", "mailcatch.com", "moakt.com",
  "burnermail.io", "inboxkitten.com", "mail.tm", "mail.gw", "1secmail.com", "1secmail.net", "1secmail.org",
  "emailfake.com", "fakemailgenerator.com", "discard.email", "discardmail.com", "mailpoof.com",
  "tempinbox.com", "trbvm.com", "byom.de", "harakirimail.com", "luxusmail.org", "minuteinbox.com",
  "spambox.us", "mailexpire.com", "incognitomail.org", "jetable.org", "anonaddy.me", "33mail.com",
  "dropmail.me", "emltmp.com", "linshiyouxiang.net", "tmail.ws", "tmpmail.org", "tmpmail.net",
  "temp-mail.ru", "crazymailing.com", "wegwerfmail.de", "einrot.com", "cuvox.de", "armyspy.com",
  "dayrep.com", "fleckens.hu", "gustr.com", "jourrapide.com", "rhyta.com", "superrito.com", "teleworm.us",
]);

const RESERVED_DOMAINS = new Set([
  "example.com", "example.org", "example.net", "example.edu", "test.com", "test.org", "test.net",
  "domain.com", "email.com.invalid", "localhost", "foo.com", "bar.com", "asdf.com", "fake.com", "none.com",
  "nomail.com", "noemail.com", "invalid.com", "sample.com", "mail.example",
]);

const JUNK_LOCAL = /^(test|testing|tester|test\d+|example|sample|fake|asdf+|qwerty|abc|abcd|abc123|xxx+|aaa+|foo|bar|foobar|none|null|nobody|noreply|no-reply|donotreply|admin|user|username|email|mail|spam|junk|na|n\/a|1234+|123456789)$/i;
const RESERVED_TLDS = new Set(["test", "example", "invalid", "localhost", "local", "lan", "internal"]);

export type EmailCheck = { ok: true; email: string } | { ok: false; reason: string };

/** Rejects junk addresses: bad syntax, test@, example.com, disposable domains, obvious fakes, no MX. */
export async function checkEmail(raw: unknown, opts: { checkMx?: boolean } = {}): Promise<EmailCheck> {
  if (typeof raw !== "string") return { ok: false, reason: "Enter an email address." };
  const email = raw.trim().toLowerCase();
  if (email.length < 6 || email.length > 254) return { ok: false, reason: "That email doesn't look right." };
  const m = /^([a-z0-9!#$%&'*+/=?^_`{|}~.-]+)@([a-z0-9-]+(\.[a-z0-9-]+)+)$/.exec(email);
  if (!m) return { ok: false, reason: "That email doesn't look right." };
  const [, local, domain] = m;
  if (local.startsWith(".") || local.endsWith(".") || local.includes("..")) return { ok: false, reason: "That email doesn't look right." };
  const tld = domain.split(".").pop() || "";
  if (RESERVED_TLDS.has(tld) || tld.length < 2) return { ok: false, reason: "Please use a real email address." };
  const base = domain.split(".").slice(-2).join(".");
  if (RESERVED_DOMAINS.has(domain) || RESERVED_DOMAINS.has(base) || /(^|\.)example\./.test(domain)) {
    return { ok: false, reason: "Please use a real email address." };
  }
  if (DISPOSABLE.has(domain) || DISPOSABLE.has(base)) return { ok: false, reason: "Disposable email addresses aren't accepted." };
  const plainLocal = local.split("+")[0];
  if (JUNK_LOCAL.test(plainLocal)) return { ok: false, reason: "Please use a real email address." };
  if (/^(.)\1{3,}$/.test(plainLocal)) return { ok: false, reason: "Please use a real email address." };
  if (opts.checkMx !== false) {
    try {
      const mx = await Promise.race([
        resolveMx(domain),
        new Promise<never>((_, rej) => setTimeout(() => rej(Object.assign(new Error("timeout"), { code: "ETIMEOUT" })), 3000)),
      ]);
      if (!mx || mx.length === 0 || mx.every((r) => !r.exchange || r.exchange === ".")) {
        return { ok: false, reason: "That email domain can't receive mail." };
      }
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code === "ENOTFOUND" || code === "ENODATA" || code === "NXDOMAIN") {
        return { ok: false, reason: "That email domain can't receive mail." };
      }
      // Timeouts or resolver errors: don't block a possibly-real address.
    }
  }
  return { ok: true, email };
}

const RESEND = "https://api.resend.com";

/** Sending uses RESEND_API_KEY (sending-only). Contacts need a full-access key: RESEND_CONTACTS_API_KEY. */
function resendKey(kind: "send" | "contacts"): string | null {
  if (kind === "contacts") return process.env.RESEND_CONTACTS_API_KEY || process.env.RESEND_API_KEY || null;
  return process.env.RESEND_API_KEY || null;
}

async function resendFetch(
  path: string,
  init: RequestInit,
  kind: "send" | "contacts" = "send",
): Promise<{ ok: boolean; status: number; body: unknown }> {
  const key = resendKey(kind);
  if (!key) return { ok: false, status: 503, body: { message: "RESEND_API_KEY not set" } };
  const res = await fetch(`${RESEND}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...(init.headers || {}) },
    cache: "no-store",
  });
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    /* empty */
  }
  return { ok: res.ok, status: res.status, body };
}

/** Adds a contact to the newsletter segment. Returns contact id when known. */
export async function addToNewsletter(email: string): Promise<{ ok: boolean; id?: string; error?: string }> {
  const segmentId = process.env.RESEND_SEGMENT_ID;
  if (!segmentId) return { ok: false, error: "RESEND_SEGMENT_ID not set" };
  const created = await resendFetch("/contacts", {
    method: "POST",
    body: JSON.stringify({ email, unsubscribed: false, segments: [{ id: segmentId }] }),
  }, "contacts");
  if (created.ok) return { ok: true, id: (created.body as { id?: string })?.id };
  // Contact may already exist: add the existing contact to the segment.
  const added = await resendFetch(`/contacts/${encodeURIComponent(email)}/segments/${segmentId}`, { method: "POST" }, "contacts");
  if (added.ok) {
    await resendFetch(`/contacts/${encodeURIComponent(email)}`, { method: "PATCH", body: JSON.stringify({ unsubscribed: false }) }, "contacts");
    return { ok: true };
  }
  return { ok: false, error: JSON.stringify(created.body ?? added.body).slice(0, 500) };
}

export async function sendEmail(opts: {
  to: string[];
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
  headers?: Record<string, string>;
}) {
  const from = process.env.EMAIL_FROM || "After-Tax 401k List <onboarding@resend.dev>";
  const payload: Record<string, unknown> = { from, to: opts.to, subject: opts.subject, text: opts.text };
  if (opts.html) payload.html = opts.html;
  if (opts.replyTo) payload.reply_to = opts.replyTo;
  if (opts.headers) payload.headers = opts.headers;
  return resendFetch("/emails", { method: "POST", body: JSON.stringify(payload) });
}

/** Marks a Resend contact unsubscribed so they are skipped by broadcasts. */
export async function setContactUnsubscribed(email: string, unsubscribed: boolean): Promise<{ ok: boolean; status: number; body: unknown }> {
  return resendFetch(
    `/contacts/${encodeURIComponent(email)}`,
    { method: "PATCH", body: JSON.stringify({ unsubscribed }) },
    "contacts",
  );
}

export function ownerRecipients(): string[] {
  const list = [process.env.OWNER_EMAIL || "", process.env.NOTIFY_EMAIL_2 || ""];
  const recipients = [...new Set(list.map((s) => s.trim()).filter(Boolean))];
  if (recipients.length === 0) {
    console.warn("OWNER_EMAIL is unset; skipping owner notification.");
  }
  return recipients;
}

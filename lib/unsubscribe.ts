import { createHmac, timingSafeEqual } from "node:crypto";
import { siteUrl } from "@/lib/site";

function secret(): string | null {
  const token = process.env.ADMIN_TOKEN;
  return token && token.length >= 24 ? token : null;
}

function sign(email: string): string | null {
  const key = secret();
  if (!key) return null;
  return createHmac("sha256", key).update(`unsub:v1:${email}`).digest("base64url");
}

/** Signed token for a confirmed subscriber email (already lowercased). */
export function unsubscribeToken(email: string): string | null {
  const sig = sign(email);
  if (!sig) return null;
  const payload = Buffer.from(email, "utf8").toString("base64url");
  return `${payload}.${sig}`;
}

export function unsubscribeUrl(email: string): string | null {
  const token = unsubscribeToken(email);
  if (!token) return null;
  return `${siteUrl()}/unsubscribe?t=${token}`;
}

/** Returns the email if the token is valid, otherwise null. */
export function verifyUnsubscribeToken(raw: unknown): string | null {
  if (typeof raw !== "string" || raw.length < 8 || raw.length > 512) return null;
  const dot = raw.lastIndexOf(".");
  if (dot <= 0) return null;
  const payload = raw.slice(0, dot);
  const sig = raw.slice(dot + 1);
  let email: string;
  try {
    email = Buffer.from(payload, "base64url").toString("utf8").trim().toLowerCase();
  } catch {
    return null;
  }
  if (!email || email.length > 254 || !email.includes("@")) return null;
  const expected = sign(email);
  if (!expected) return null;
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return email;
}

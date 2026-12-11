export const SITE_NAME = "After-Tax 401k List";
export const SITE_TAGLINE =
  "Which employers let you do the mega backdoor Roth. Crowdsourced, with sources.";

export function siteUrl(): string {
  const explicit = process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  const prod = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (prod) return `https://${prod}`;
  const v = process.env.VERCEL_URL;
  if (v) return `https://${v}`;
  return "http://localhost:3000";
}

export const SPONSOR_PRICE_USD = 50;

/** Hide the public subscriber count until it reaches this number. */
export const PUBLIC_SUBSCRIBER_THRESHOLD = 100;

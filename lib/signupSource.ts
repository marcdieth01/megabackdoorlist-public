const SOURCE_MAX = 80;
const QUERY_MAX = 60;

/** Strip tags and control chars, trim, lowercase, and cap length. Safe to store as a signup source. */
export function sanitizeSignupSource(raw: unknown, max = SOURCE_MAX): string {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim()
    .toLowerCase()
    .slice(0, max);
}

/** Display-safe search query (tags and control chars stripped, length-capped). Keeps original case for headings. */
export function sanitizeSearchQuery(raw: unknown, max = QUERY_MAX): string {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim()
    .slice(0, max);
}

export function noResultSource(query: unknown): string {
  const q = sanitizeSignupSource(query, QUERY_MAX);
  return q ? `noresult:${q}` : "noresult";
}

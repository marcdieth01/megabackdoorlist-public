// After-Tax 401k List weekly newsletter template.
// Plain functions, no dependencies: render(issue, entriesBySlug, opts) -> { subject, html, text }.

const SITE = "https://megabackdoorlist.com";
export const UNSUBSCRIBE_PLACEHOLDER = "{{{RESEND_UNSUBSCRIBE_URL}}}";

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const CONVERSION = {
  in_plan: "in-plan Roth conversion",
  in_service: "in-service withdrawal to Roth IRA",
  both: "in-plan conversion or Roth IRA",
  unknown: "conversion method not stated",
  not_available: "no conversion",
};

function sourceTag(entry) {
  const kinds = (entry.sources || []).map((s) => s.kind);
  if (kinds.includes("official")) return "official source";
  if (kinds.includes("third_party")) return "advisor source";
  return "user-reported";
}

/**
 * issue: {
 *   date: "2026-11-16", subject, preheader, intro,
 *   list_heading, list_intro,
 *   employers: [{ slug, line }],            // line = one-line summary (must match the entry's sourced notes)
 *   irs: { year, items: [string], source_url },
 *   sponsor: { text, url } | null
 * }
 * opts: { unsubscribeUrl?: string, subjectPrefix?: string }
 */
export function render(issue, entries, opts = {}) {
  const unsub = opts.unsubscribeUrl || UNSUBSCRIBE_PLACEHOLDER;
  const subject = `${opts.subjectPrefix || ""}${issue.subject}`;
  const rows = (issue.employers || []).map((e) => {
    const entry = entries[e.slug];
    if (!entry) throw new Error(`Unknown employer slug: ${e.slug}`);
    const url = `${SITE}/employer/${entry.slug}?utm_source=newsletter&utm_medium=email&utm_campaign=${issue.date}`;
    return { entry, url, line: e.line, meta: `${CONVERSION[entry.conversion] || entry.conversion} · ${sourceTag(entry)}` };
  });
  const sponsor = issue.sponsor || { text: "Your company here", url: `${SITE}/sponsor` };
  const sponsorUrl = sponsor.url.startsWith("http") ? sponsor.url : `https://${sponsor.url}`;
  const sponsorLabel = sponsorUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const listHeading = issue.list_heading || "New this week";
  const submitUrl = `${SITE}/submit?utm_source=newsletter&utm_medium=email&utm_campaign=${issue.date}`;
  const listIntroHtml = issue.list_intro
    ? `<tr><td style="padding:8px 24px 0;font-size:15px;line-height:1.5;">${esc(issue.list_intro)}</td></tr>`
    : "";
  const listRowsHtml = rows.length
    ? rows
        .map(
          (r) => `<tr><td style="padding:10px 24px 0;">
    <div style="font-size:15px;line-height:1.45;"><a href="${r.url}" style="color:#0b5cad;font-weight:700;text-decoration:none;">${esc(r.entry.name)}</a>: ${esc(r.line)}</div>
    <div style="font-size:12px;color:#6b6b6b;margin-top:2px;">${esc(r.meta)}</div>
  </td></tr>`,
        )
        .join("\n  ")
    : `<tr><td style="padding:10px 24px 0;font-size:15px;line-height:1.5;">No employer entries were added or updated this week. If you have a summary plan description or benefits page, you can send it in for review.</td></tr>`;
  const submitCtaHtml = `<tr><td style="padding:12px 24px 0;font-size:15px;line-height:1.5;">Missing your employer, or is one of these out of date? <a href="${submitUrl}" style="color:#0b5cad;">Add or fix a plan</a>. Every submission is reviewed, and every live entry links its sources.</td></tr>`;

  const font = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#f6f5f1;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(issue.preheader || issue.intro)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f5f1;">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid #e4e2dc;border-radius:10px;font-family:${font};color:#1c1c1c;">
  <tr><td style="padding:22px 24px 6px;">
    <a href="${SITE}" style="font-size:18px;font-weight:700;color:#1c1c1c;text-decoration:none;">After-Tax <span style="color:#0f7a4f;">401k</span> List</a>
    <div style="font-size:12px;color:#6b6b6b;margin-top:2px;">Weekly · ${esc(issue.date_label || issue.date)}</div>
  </td></tr>
  <tr><td style="padding:10px 24px 4px;font-size:15px;line-height:1.5;">${esc(issue.intro)}</td></tr>
  <tr><td style="padding:12px 24px 0;font-size:13px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#0f7a4f;">${esc(listHeading)}</td></tr>
  ${listIntroHtml}
  ${listRowsHtml}
  <tr><td style="padding:16px 24px 0;"><a href="${SITE}/?utm_source=newsletter&utm_medium=email&utm_campaign=${issue.date}" style="font-size:14px;color:#0b5cad;">See all employers →</a></td></tr>
  ${submitCtaHtml}
  <tr><td style="padding:18px 24px 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f7f3;border-radius:8px;">
    <tr><td style="padding:12px 14px;font-size:13px;line-height:1.5;">
      <strong>${esc(issue.irs.year)} IRS limits:</strong> ${issue.irs.items.map(esc).join(" · ")}.
      <a href="${issue.irs.source_url}" style="color:#0b5cad;">Source: IRS</a> · <a href="${SITE}/mega-backdoor-roth" style="color:#0b5cad;">How it works</a>
    </td></tr></table>
  </td></tr>
  <tr><td style="padding:16px 24px 0;font-size:13px;color:#444;">
    <span style="font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#6b6b6b;">Sponsored by</span><br>
    ${esc(sponsor.text)}: <a href="${sponsorUrl}" style="color:#0b5cad;">${esc(sponsorLabel)}</a>
  </td></tr>
  <tr><td style="padding:20px 24px 22px;font-size:11px;line-height:1.5;color:#6b6b6b;border-top:1px solid #eeece6;">
    Not financial, tax, or legal advice. Plan rules change; confirm with your plan documents or benefits team before contributing.
    Entries marked user-reported come from forum posts and haven't been confirmed by the employer.<br><br>
    You're getting this because you signed up at <a href="${SITE}" style="color:#6b6b6b;">megabackdoorlist.com</a>.
    <a href="${unsub}" style="color:#6b6b6b;">Unsubscribe</a>
  </td></tr>
</table>
</td></tr></table>
</body></html>`;

  const text = [
    `After-Tax 401k List · ${issue.date_label || issue.date}`,
    "",
    issue.intro,
    "",
    listHeading.toUpperCase(),
    ...(issue.list_intro ? [issue.list_intro, ""] : []),
    ...(rows.length
      ? rows.map((r) => `- ${r.entry.name}: ${r.line} (${r.meta})\n  ${r.url}`)
      : ["No employer entries were added or updated this week. If you have a summary plan description or benefits page, you can send it in for review."]),
    "",
    `See all employers: ${SITE}`,
    "",
    `Missing your employer, or is one of these out of date? Add or fix a plan: ${submitUrl}. Every submission is reviewed, and every live entry links its sources.`,
    "",
    `${issue.irs.year} IRS limits: ${issue.irs.items.join("; ")}. Source: ${issue.irs.source_url}`,
    "",
    `Sponsored by: ${sponsor.text}: ${sponsorLabel}`,
    "",
    "Not financial, tax, or legal advice. Confirm with your plan documents before contributing.",
    `Unsubscribe: ${unsub}`,
  ].join("\n");

  return { subject, html, text };
}

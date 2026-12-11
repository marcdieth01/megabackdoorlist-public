// The Backdoor Brief: long-form newsletter renderer (no dependencies).
// Reads an approved markdown issue file and turns ONLY the text between
// <!-- BODY START --> and <!-- BODY END --> into email HTML + plain text,
// in the same style as newsletter/template.mjs (600px card, fonts, colors).
// The subject and preview text come from the "**Subject:**" and "**Preview text:**" lines.
// Wording is never changed. The only substitution is the unsubscribe placeholder:
//   {{UNSUBSCRIBE_URL}}  ->  {{{RESEND_UNSUBSCRIBE_URL}}}   (filled in by Resend Broadcasts)
//
// Usage: node newsletter/render-longform.mjs newsletter/issues/2026-12-15-backdoor-brief-01.md

export const UNSUBSCRIBE_PLACEHOLDER = "{{{RESEND_UNSUBSCRIBE_URL}}}";

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function parseIssue(md) {
  const subject = (md.match(/^\*\*Subject:\*\*\s*(.+)$/m) || [])[1];
  const preheader = (md.match(/^\*\*Preview text:\*\*\s*(.+)$/m) || [])[1];
  const s = md.indexOf("<!-- BODY START -->");
  const e = md.indexOf("<!-- BODY END -->");
  if (s < 0 || e < 0 || e < s) throw new Error("BODY START / BODY END markers not found");
  if (!subject) throw new Error("**Subject:** line not found");
  const body = md.slice(s + "<!-- BODY START -->".length, e).replace(/^\n+|\n+$/g, "");
  return { subject: subject.trim(), preheader: (preheader || "").trim(), body };
}

// Inline markdown -> HTML: [label](url), **bold**, *italic*.
function inlineHtml(t) {
  let out = esc(t);
  out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|\{\{\{[A-Z_]+\}\}\})\)/g, (_, label, href) => `<a href="${href}" style="color:#0b5cad;">${label}</a>`);
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, "$1<em>$2</em>");
  return out;
}

// Inline markdown -> plain text.
function inlineText(t) {
  return t
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|\{\{\{[A-Z_]+\}\}\})\)/g, (_, label, href) => {
      const bare = href.replace(/^https?:\/\//, "").replace(/\/$/, "");
      return label.replace(/\/$/, "") === bare ? label : `${label} (${href})`;
    })
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, "$1$2");
}

function blocks(body) {
  return body
    .split(/\n\s*\n/)
    .map((b) => b.split("\n").map((l) => l.replace(/\s+$/, "")).filter((l) => l !== ""))
    .filter((lines) => lines.length);
}

export function renderLongform(md, opts = {}) {
  const { subject, preheader, body: rawBody } = parseIssue(md);
  const unsub = opts.unsubscribeUrl || UNSUBSCRIBE_PLACEHOLDER;
  const body = rawBody.replaceAll("{{UNSUBSCRIBE_URL}}", unsub);
  const font = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
  const htmlRows = [];
  const textParts = [];
  let first = true;

  for (const lines of blocks(body)) {
    if (lines.length === 1 && lines[0].trim() === "---") {
      htmlRows.push(`<tr><td style="padding:18px 24px 0;"><div style="border-top:1px solid #eeece6;line-height:0;font-size:0;">&nbsp;</div></td></tr>`);
      textParts.push("---");
      continue;
    }
    if (lines.length === 1 && lines[0].startsWith("## ")) {
      const t = lines[0].slice(3);
      htmlRows.push(`<tr><td style="padding:22px 24px 0;font-size:13px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#0f7a4f;">${inlineHtml(t)}</td></tr>`);
      textParts.push(inlineText(t));
      continue;
    }
    if (lines.every((l) => l.startsWith("- "))) {
      const items = lines.map((l) => l.slice(2));
      htmlRows.push(`<tr><td style="padding:6px 24px 0;font-size:15px;line-height:1.55;">
    <ul style="margin:0;padding-left:22px;">
${items.map((i) => `      <li style="font-size:15px;line-height:1.55;">${inlineHtml(i)}</li>`).join("\n")}
    </ul>
  </td></tr>`);
      textParts.push(items.map((i) => `- ${inlineText(i)}`).join("\n"));
      continue;
    }
    if (lines.every((l) => l.startsWith(">"))) {
      const q = lines.map((l) => l.replace(/^>\s?/, "")).join(" ");
      htmlRows.push(`<tr><td style="padding:14px 24px 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f6f5f1;border-radius:8px;">
    <tr><td style="padding:10px 14px;font-size:12px;line-height:1.5;color:#444;font-style:italic;">${inlineHtml(q)}</td></tr></table>
  </td></tr>`);
      textParts.push(inlineText(q));
      continue;
    }
    // House ad block: keep its label, styled like the template's sponsor box.
    if (/^\*\*House ad/.test(lines[0])) {
      const [label, ...rest] = lines;
      htmlRows.push(`<tr><td style="padding:18px 24px 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f1f7f3;border-radius:8px;">
    <tr><td style="padding:12px 14px;font-size:13px;line-height:1.5;">
      <span style="font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#6b6b6b;">${inlineHtml(label)}</span>${rest.map((l) => `<br>\n      ${inlineHtml(l)}`).join("")}
    </td></tr></table>
  </td></tr>`);
      textParts.push([inlineText(label), ...rest.map(inlineText)].join("\n"));
      continue;
    }
    // Footer block (unsubscribe + postal address).
    if (lines.some((l) => l.includes(unsub)) || lines.some((l) => /PO Box/.test(l))) {
      htmlRows.push(`<tr><td style="padding:20px 24px 22px;font-size:11px;line-height:1.5;color:#6b6b6b;">
    ${lines.map((l) => footerLineHtml(l, unsub)).join("<br>\n    ")}
  </td></tr>`);
      textParts.push(lines.map(inlineText).join("\n"));
      continue;
    }
    // First block: issue title + byline.
    if (first) {
      first = false;
      const [title, ...rest] = lines;
      htmlRows.push(`<tr><td style="padding:22px 24px 0;font-size:15px;line-height:1.5;">
    <div style="font-size:18px;line-height:1.4;color:#1c1c1c;">${inlineHtml(title)}</div>
${rest.map((l) => `    <div style="font-size:13px;line-height:1.5;color:#6b6b6b;margin-top:2px;">${inlineHtml(l)}</div>`).join("\n")}
  </td></tr>`);
      textParts.push(lines.map(inlineText).join("\n"));
      continue;
    }
    first = false;
    htmlRows.push(`<tr><td style="padding:10px 24px 0;font-size:15px;line-height:1.55;">${lines.map(inlineHtml).join("<br>\n    ")}</td></tr>`);
    textParts.push(lines.map(inlineText).join("\n"));
  }

  const preheaderHtml = preheader
    ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${esc(preheader)}</div>`
    : "";
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#f6f5f1;">
${preheaderHtml}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f6f5f1;">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:#ffffff;border:1px solid #e4e2dc;border-radius:10px;font-family:${font};color:#1c1c1c;">
  ${htmlRows.join("\n  ")}
</table>
</td></tr></table>
</body></html>`;

  const text = textParts.join("\n\n") + "\n";
  return { subject, preheader, html, text };
}

// The footer's unsubscribe link and the megabackdoorlist.com mention keep the template's grey styling.
function footerLineHtml(l, unsub) {
  let h = inlineHtml(l);
  h = h.replace(/<a href="([^"]+)" style="color:#0b5cad;">/g, '<a href="$1" style="color:#6b6b6b;">');
  // plain-text "megabackdoorlist.com" in the footer stays plain (no added link), matching the source.
  return h;
}

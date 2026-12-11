#!/usr/bin/env node
// Usage: node newsletter/render-longform.mjs newsletter/issues/<issue>.md [out-basename]
// Writes <out-basename>.{html,txt,json} ({subject, preheader, html, text}).
// Default out-basename: newsletter/out/<issue file name without .md>
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { renderLongform } from "./longform-template.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const issuePath = process.argv[2];
if (!issuePath) { console.error("usage: node newsletter/render-longform.mjs <issue.md> [out-basename]"); process.exit(1); }
const outBase = process.argv[3] || path.join(here, "out", path.basename(issuePath).replace(/\.md$/, ""));
const out = renderLongform(fs.readFileSync(issuePath, "utf8"));
fs.mkdirSync(path.dirname(outBase), { recursive: true });
fs.writeFileSync(`${outBase}.html`, out.html);
fs.writeFileSync(`${outBase}.txt`, out.text);
fs.writeFileSync(`${outBase}.json`, JSON.stringify(out));
console.log(`subject: ${out.subject}\npreview: ${out.preheader}\nwrote ${outBase}.{html,txt,json}`);

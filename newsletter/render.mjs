#!/usr/bin/env node
// Usage: node newsletter/render.mjs newsletter/issues/2026-11-16.json [--test]
// Writes newsletter/out/<date>.html, .txt and .json ({subject, html, text}).
// --test: adds "[Test] " to the subject and points the unsubscribe link at the site
// (the {{{RESEND_UNSUBSCRIBE_URL}}} placeholder only works in Resend Broadcasts).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { render } from "./template.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const issuePath = process.argv[2];
if (!issuePath) { console.error("usage: node newsletter/render.mjs <issue.json> [--test]"); process.exit(1); }
const test = process.argv.includes("--test");
const issue = JSON.parse(fs.readFileSync(issuePath, "utf8"));
const seed = JSON.parse(fs.readFileSync(path.join(here, "..", "data", "seed.json"), "utf8"));
const entries = Object.fromEntries(seed.map((e) => [e.slug, e]));
const out = render(issue, entries, test ? { subjectPrefix: "[Test] ", unsubscribeUrl: "https://megabackdoorlist.com/#unsubscribe-test" } : {});
const dir = path.join(here, "out");
fs.mkdirSync(dir, { recursive: true });
const base = path.join(dir, `${issue.date}${test ? "-test" : ""}`);
fs.writeFileSync(`${base}.html`, out.html);
fs.writeFileSync(`${base}.txt`, out.text);
fs.writeFileSync(`${base}.json`, JSON.stringify(out));
console.log(`subject: ${out.subject}\nwrote ${base}.{html,txt,json}`);

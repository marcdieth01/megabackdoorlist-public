# Weekly newsletter

- `template.mjs`: the email template (HTML and plain text, no dependencies).
- `issues/<date>.json`: one file per issue. Pick employers from `data/seed.json`, preferring ones with official sources, and keep each line faithful to the entry's sourced notes.
- `render.mjs`: `node newsletter/render.mjs newsletter/issues/<date>.json [--test]` writes `newsletter/out/<date>.{html,txt,json}`.

The broadcast version keeps `{{{RESEND_UNSUBSCRIBE_URL}}}`, which Resend Broadcasts fill in per contact. `--test` adds "[Test] " to the subject and swaps the unsubscribe link for a placeholder, because single test sends through /emails don't fill it in.

Send it as a Resend Broadcast to the newsletter segment (counts against contacts, not the transactional quota).

## Long-form issues (The Backdoor Brief)

- `longform-template.mjs`: renders a long-form markdown issue. It uses only the text between `<!-- BODY START -->` and `<!-- BODY END -->`, takes the subject and preview text from the `**Subject:**` and `**Preview text:**` lines, and swaps `{{UNSUBSCRIBE_URL}}` for Resend's broadcast placeholder `{{{RESEND_UNSUBSCRIBE_URL}}}`. It never changes wording.
- `render-longform.mjs`: `node newsletter/render-longform.mjs newsletter/issues/<issue>.md` writes `newsletter/out/<issue>.{html,txt,json}` (`newsletter/out/` is gitignored).
- `issues/2026-12-15-backdoor-brief-01.md`: The Backdoor Brief, Issue 1 (approved by Marc on Dec 7, 2026, for the Tue Dec 15, 2026, 7:00 AM ET send).
- Send long-form issues as a Resend Broadcast with the rendered `html` and `text` and the preview text, to the newsletter segment.

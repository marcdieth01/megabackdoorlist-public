# Welcome email (live)

Wired up in `POST /api/subscribe` via `lib/welcome.ts`. Sent once to a newly added subscriber after they are added to the Resend segment and recorded in `signups`. Not sent again on a duplicate signup (unless a previous welcome never recorded success, or the person unsubscribed and signs up again). A send failure is logged and does not fail the signup. Sends are capped at 100 in a rolling 24 hours (Resend free-plan transactional limit).

This email is sent as a transactional message with the sending-only `RESEND_API_KEY` and `EMAIL_FROM`. It does not use `{{{RESEND_UNSUBSCRIBE_URL}}}` (that placeholder only works in Resend Broadcasts). Instead it uses a signed link to `/unsubscribe?t=...` and sets `List-Unsubscribe` plus `List-Unsubscribe-Post: List-Unsubscribe=One-Click` headers. `GET` shows a confirmation page; `POST` is the one-click unsubscribe. Both set the Resend contact to unsubscribed and record `signups.unsubscribed_at`.

No Plan Check lead magnet.

From: After-Tax 401k List <hello@news.megabackdoorlist.com> (the live `EMAIL_FROM` value)
Subject: You're on the After-Tax 401k List

## Plain text

You're on the After-Tax 401k List.

Every Tuesday we'll email you employers that were newly added or updated, each with its sources, plus IRS limit changes when they're announced.

The list is a crowdsourced reference of US employers whose 401(k) plans allow after-tax contributions and a Roth conversion or in-service withdrawal (the mega backdoor Roth). Plans change, so always confirm with your plan documents or benefits team. Nothing here is financial, tax, or legal advice.

Search the list or add your employer: https://megabackdoorlist.com

If this wasn't you, you can unsubscribe here: https://megabackdoorlist.com/unsubscribe?t=<signed-token>

## HTML

Same wording as the plain text, with the site link and the signed unsubscribe URL (HTML-escaped) in the anchors. See `lib/welcome.ts` for the exact template.

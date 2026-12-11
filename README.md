# After-Tax 401k List

Crowdsourced list of US employers whose 401(k) plans allow after-tax (non-Roth) contributions plus in-plan Roth conversions or in-service withdrawals (the "mega backdoor Roth"). Every entry lists its sources and labels forum posts as user-reported.

Next.js (App Router, TypeScript) on Vercel, Postgres (Neon), Resend.

## Environment variables

See `.env.example`.

| Var | Purpose |
| --- | --- |
| `DATABASE_URL` (or `POSTGRES_URL`) | Postgres. Tables are created and seeded from `data/seed.json` on first request. Without it the site serves the seed data read-only. |
| `ADMIN_TOKEN` | Bearer token for `/api/admin/*` |
| `RESEND_API_KEY` | Sending-only Resend key (restricted to news.megabackdoorlist.com) |
| `RESEND_CONTACTS_API_KEY` | Full-access Resend key, used only to add newsletter contacts |
| `RESEND_SEGMENT_ID` | Segment "After-Tax 401k List newsletter" |
| `EMAIL_FROM` | Sender. `onboarding@resend.dev` until the domain is verified |
| `OWNER_EMAIL`, `NOTIFY_EMAIL_2` | Owner and sponsor-inquiry notifications. Set `OWNER_EMAIL` to `hello@megabackdoorlist.com`. If it is unset, the notification is skipped and the request still succeeds. |
| `SITE_URL` | Canonical URL, e.g. `https://megabackdoorlist.com`. Falls back to the Vercel production URL |
| `WELCOME_EMAIL_ENABLED` | Set to `true` to send the welcome email after a new signup. Off otherwise. |

## Admin API

All need `Authorization: Bearer $ADMIN_TOKEN`.

- `GET /api/admin/queue?status=pending` - submissions
- `POST /api/admin/approve` - `{ id, action: "approve"|"reject"|"delete", note?, entry?: { slug?, name?, industry?, after_tax?, mbdr?, conversion?, notes?, last_verified?, sources? } }`
- `GET /api/admin/stats` - counts, signups by source, pageviews, errors, inquiries
- `GET /api/admin/searches?days=30` - zero-result searches
- `GET /api/admin/sponsors`, `POST /api/admin/sponsors` - sponsor weeks (`{ name, url, week_start, tagline? }`, or `{ id, ... }` to update, `{ id, delete: true }`; delete an inquiry with `{ inquiry_id, delete: true }`)

Sponsor links go through `/go/<slug>`, which logs a click and redirects.

When `WELCOME_EMAIL_ENABLED=true`, a new subscriber gets a one-time welcome email (transactional, via Resend). Failures are logged and do not block signup. The email includes a signed `/unsubscribe?t=...` link plus `List-Unsubscribe` headers. `GET` shows a confirmation page; `POST` is the RFC 8058 one-click unsubscribe. Both mark the Resend contact unsubscribed and set `signups.unsubscribed_at`.

## Values

`after_tax`: yes | no | unknown. `mbdr`: yes | no | unclear. `conversion`: in_plan | in_service | both | unknown | not_available. Source `kind`: official | third_party | user_reported.

Nothing on the site is financial advice.

Deploys: pushes to `main` deploy to production on Vercel automatically.

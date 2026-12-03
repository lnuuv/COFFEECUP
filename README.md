# COFFEECUP

Online ordering for a coffee shop: a customer **storefront** (`/`) and a **staff dashboard** (`/admin`), both in Arabic and English.
React + Vite + Tailwind in the browser, a small Express server, Supabase (Postgres, Auth, Storage) for data.

## Layout

```
client/            the two web pages (built by Vite into dist/)
  index.html       storefront entry          admin/index.html  dashboard entry
  src/shared/      Supabase client, sessions, Arabic/English, shared UI
  src/store/       storefront: components/, lib/ (menu, cart, pricing), strings.js (all text, AR + EN)
  src/admin/       dashboard: tabs/ (one file per tab), components/, strings.js
server/            Express: security headers, public API allowlist, payments, staff accounts
sql/               001-005, run in order in the Supabase SQL editor
```

## Run it

```
npm install
cp .env.example .env      # fill in SUPABASE_URL and SUPABASE_ANON_KEY
npm run build && npm start
npm test                  # server tests
npm run dev               # Vite dev server (run `npm start` too, it serves /api)
```

On Render the build is `npm install --include=dev && npm run build` (already in `render.yaml`).

## Environment

| Variable | Needed for |
|---|---|
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | everything |
| `SUPABASE_SERVICE_ROLE_KEY` | creating staff logins from the dashboard, and payments. Server only. Never put it in a browser file or in Git. |
| `SITE_URL` | `sitemap.xml` / `robots.txt` (optional) |
| `PAYMENT_PROVIDER`, `PAYMENT_WEBHOOK_SECRET` | online payments (below) |

## What the dashboard can do

Overview, orders, products (with real image upload to the `product-images` bucket: JPG/PNG/WebP, 2 MB, enforced by Storage), customers (with saved addresses), categories, discounts, settings (pickup, delivery, tax, **order intake: pause orders and preparation time**, payments, store details, **brand story**), **staff accounts**, and newsletter subscribers (CSV export with unsubscribe links).

Staff accounts: Staff tab -> create a login with a temporary password and a role. This needs `SUPABASE_SERVICE_ROLE_KEY` on the server. The server checks that the caller is an admin first, and it refuses to demote or remove the last admin.

## Online payments

The flow is complete and has been tried end to end with a **test gateway**: the order is created, the customer is sent to a payment page, the result comes back through a signed webhook, and a failed payment shows **Retry payment** on the tracking page. The amount is always read from the order in the database, never from the browser.

A real gateway is one file in `server/payments/providers/` (see the comment at the top of `server/payments/index.js`): it creates the hosted checkout and maps the gateway's webhook to `ctx.settle()`. Then set `PAYMENT_PROVIDER`, `PAYMENT_WEBHOOK_SECRET`, and turn on **online payments** in Settings. The test gateway only loads with `ALLOW_TEST_GATEWAY=yes`; never set that on a site with real customers.

## Newsletter

Subscribers are collected from the storefront. Each has an unsubscribe token; the page `/unsubscribe?t=<token>` (needs a button press, so email scanners cannot unsubscribe anyone). Sending is done from an email tool: export the active subscribers as CSV from the dashboard and put each person's `unsubscribe_url` in their email.

## Security notes

- A Content-Security-Policy forbids inline scripts; React shows all product, brand and customer text as plain text.
- The storefront can only reach an allowlist of tables and functions through `/api`; everything else needs a signed-in person, and Row Level Security decides what they may do.
- Turn on **Leaked password protection** in Supabase (Authentication -> Providers -> Email) when the plan allows it.

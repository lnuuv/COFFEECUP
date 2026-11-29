# COFFEECUP

Coffee shop ordering system: customer storefront, order tracking, customer accounts and a staff dashboard.
Stack: static HTML pages, a small Express server (`server.js`), Supabase (Postgres, Auth, Storage). Hosted on Render.

```
server.js                 serves the pages, proxies the public API, receives payment webhooks
COFFEECUP — Storefront (Phase 1).html   the customer site (served at /)
admin/index.html          the staff dashboard (served at /admin)
coffeecup-db/             001_schema.sql, 002_seed.sql, 003_features.sql, 004_tracking_payment.sql
scripts/create-demo-admin.mjs   creates a marked demo admin (run on your computer, see below)
```

## Setup

1. **Database.** In the Supabase SQL Editor run, in this order: `001_schema.sql`, `002_seed.sql`, `003_features.sql`, `004_tracking_payment.sql`.
   `003` adds the newsletter, best sellers and 30 demo orders. Every demo row has `is_demo = true`.
   Then run `004_tracking_payment.sql` (order tracking also shows the payment status).
   To remove them: `delete from public.orders where is_demo; delete from public.customers where is_demo;`
2. **First admin.** Create a user in Supabase (Authentication, Users, Add user), then run once with your own email:
   `insert into public.user_roles (user_id, role) select id, 'admin' from auth.users where email = 'you@example.com';`
   No password is stored in this repo. Other staff get `'staff'` instead of `'admin'`.
   For a clearly marked demo admin instead, run `scripts/create-demo-admin.mjs` on your own computer (the variables it needs are listed at the top of the file).
   It uses the service role key, so never put that key in a page or in Git, and delete the demo account before real customers use the site.
3. **Environment variables** (Render, Environment). See `.env.example`.
   `SUPABASE_URL` and `SUPABASE_ANON_KEY` (the publishable key) are required.
   `SUPABASE_SERVICE_ROLE_KEY`, `PAYMENT_PROVIDER` and `PAYMENT_WEBHOOK_SECRET` are only for payments. Never commit them.
4. **Auth settings** (Supabase, Authentication, URL Configuration). Set Site URL to your Render address and add it to the
   redirect list. Password recovery emails send people back to that address. Decide whether new accounts must confirm their email
   (Authentication, Providers, Email).
5. **Deploy.** Push to GitHub. Render rebuilds on every push (`render.yaml`). Open `/` for the shop and `/admin` for staff.

## Roles

| Who | Can do |
| --- | --- |
| Visitor | Read the menu, place an order, track it with reference + phone, subscribe to the newsletter |
| Customer (signed in) | The same, plus see their own orders |
| Staff | See all orders and customers, change order status, add internal notes, mark cash paid, update stock |
| Admin | Everything staff can, plus products, images, categories, discounts, settings |

All of this is enforced in the database with Row Level Security, not only in the pages.

## API

Public endpoints on this server (the browser never sees a database secret):

| Endpoint | Purpose |
| --- | --- |
| `GET /api/rest/v1/{categories,products,store_settings}` | Read the menu and public settings |
| `POST /api/rest/v1/rpc/place_order` | Create an order. The database calculates every price |
| `POST /api/rest/v1/rpc/track_order` | Order status, needs reference + phone |
| `POST /api/rest/v1/rpc/discount_for` | Check a discount code |
| `POST /api/rest/v1/rpc/best_sellers` | Top products by quantity |
| `POST /api/rest/v1/rpc/subscribe_newsletter` | Add an email |
| `GET /api/config` | Supabase URL and publishable key for the account and admin pages |
| `GET /api/payments/status` | `{ configured, provider }` |
| `POST /api/payments/webhook` | Payment confirmation from a gateway |
| `POST /api/payments/checkout` | Start a hosted payment for an online order (needs reference + phone) |

`place_order` body: `{ "payload": { customer: {name, phone}, order_type, address?, notes?, payment_method?, discount_code?,
items: [{ product_id, variant_id?, quantity, option_ids? }] } }`. Errors come back as short codes such as
`product_unavailable`, `out_of_stock`, `invalid_phone`, `delivery_min_order`, `discount_min_order`.
Signed-in customers and staff call Supabase directly with their own token, and the same database rules apply.

## Payments

Cash on pickup or delivery works now. **No real payment gateway is connected.** `payment.online_enabled` is `false` in
`store_settings`, and `place_order` refuses online orders while it is false. The admin Settings page can only switch it on when the
server reports a gateway (`PAYMENT_PROVIDER`, `PAYMENT_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY` are set).

**Test gateway (no real money).** To run the whole online flow safely, set `PAYMENT_PROVIDER=test`, `ALLOW_TEST_GATEWAY=yes`,
`PAYMENT_WEBHOOK_SECRET` (any long random text) and `SUPABASE_SERVICE_ROLE_KEY`, then switch online payment on in Settings.
The checkout offers "Pay online (test mode)", sends the customer to a page marked as a test, and the result reaches the database
through the same signed webhook a real gateway would use. Never set `ALLOW_TEST_GATEWAY` on a site with real customers.

The webhook is ready and verifies before it trusts anything:
the signature (`x-signature`, HMAC-SHA256 of the raw body with `PAYMENT_WEBHOOK_SECRET`), the order, the amount
against the order total, and it ignores repeats. It only updates the `payments` row. It uses the service role key,
which lives on the server only. A frontend result never marks an order as paid.

To connect a gateway (use its sandbox first):
1. Create the gateway account and get its sandbox keys. Put them in Render's environment, not in the code.
2. Add an adapter in `server.js` that creates the hosted checkout for an order and redirects the customer.
3. Map the gateway's webhook payload and signature scheme to the shape the webhook expects:
   `{ order_reference, transaction_ref, status: 'paid' | 'failed', amount, reason? }`.
4. Create the order with `payment_method: 'online'` and set `payment.online_enabled` to `true`.
Card numbers never touch this app.

## Checks to run before showing it to a client

Place a pickup order, a delivery order and one with a discount code. Customize a drink and check the price.
Change the status in `/admin` and watch the tracking page. Sign in as staff and as a normal customer and confirm the
customer cannot open `/admin` data. Turn a category off and check the menu. Switch to Arabic. Open the site on a phone.
Send the webhook with a wrong signature and confirm it returns 401.

## Not done yet

- The admin dashboard is English only.
- Pages are plain HTML and JavaScript, not React and Tailwind.
- No real payment gateway adapter. The flow is tested end to end only with the test gateway.
- Customers cannot save addresses, and staff accounts cannot be created from the dashboard (use Supabase and the `user_roles` table).
- Product image upload and the storage rules were not exercised in testing, only the pages around them.
- Order settings beyond delivery, pickup and tax are not exposed.

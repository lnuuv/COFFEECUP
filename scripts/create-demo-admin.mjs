// Creates a clearly marked demo administrator. Run it on your own computer, once.
// Nothing is stored in this file. Pass everything as environment variables:
//   SUPABASE_URL=https://xxxx.supabase.co SUPABASE_SERVICE_ROLE_KEY=... DEMO_ADMIN_EMAIL=demo-admin@example.com DEMO_ADMIN_PASSWORD='a long password' node scripts/create-demo-admin.mjs
// The service role key is a full-access secret. Use it here only, never in a page and never in Git.
const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key, DEMO_ADMIN_EMAIL: email, DEMO_ADMIN_PASSWORD: password } = process.env;
if (!url || !key || !email || !password) { console.error('Set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, DEMO_ADMIN_EMAIL and DEMO_ADMIN_PASSWORD.'); process.exit(1); }
if (password.length < 12) { console.error('Use a password of at least 12 characters.'); process.exit(1); }
const headers = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };
const made = await fetch(`${url}/auth/v1/admin/users`, { method: 'POST', headers, body: JSON.stringify({ email, password, email_confirm: true, user_metadata: { full_name: 'Demo Admin', demo: true } }) });
const user = await made.json();
if (!made.ok) { console.error('Could not create the user:', user.msg || user.message || made.status); process.exit(1); }
const role = await fetch(`${url}/rest/v1/user_roles`, { method: 'POST', headers, body: JSON.stringify({ user_id: user.id, role: 'admin' }) });
if (!role.ok) { console.error('The user was created but the admin role failed:', (await role.text()).slice(0, 200)); process.exit(1); }
console.log(`Demo admin ready: ${email}. Delete this account before the site goes live for real customers.`);

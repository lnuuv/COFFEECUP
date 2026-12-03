'use strict';
// Staff accounts, managed from the dashboard. Creating a login needs the service role key, so it happens here.
// Every call first proves the caller is an admin, using the caller's own token and Row Level Security.
const express = require('express');
const { rateLimit } = require('../rateLimit');

const ROLES = ['admin', 'staff'];
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function staffRoutes({ config, sb }) {
  const router = express.Router();
  router.use(rateLimit({ max: 40 }));

  router.use(async (req, res, next) => {
    const token = (req.get('authorization') || '').replace(/^Bearer\s+/i, '');
    const user = await sb.userFromToken(token);
    if (!user) return res.status(401).json({ message: 'not_signed_in' });
    try {
      const r = await sb.asUser(token, `/rest/v1/user_roles?select=role&user_id=eq.${user.id}`);
      const rows = r.ok ? await r.json() : [];
      if (!Array.isArray(rows) || !rows.some((x) => x.role === 'admin')) return res.status(403).json({ message: 'not_admin' });
    } catch {
      return res.status(502).json({ message: 'database_unavailable' });
    }
    req.user = user;
    next();
  });

  // Without the service role key the dashboard can still show who has access, just not create logins.
  const needService = (_req, res, next) => (config.serviceKey ? next() : res.status(503).json({ message: 'service_key_missing' }));

  const rolesNow = async () => {
    const r = await sb.service('user_roles?select=user_id,role');
    const rows = await r.json();
    return Array.isArray(rows) ? rows : [];
  };
  const adminCount = (rows) => new Set(rows.filter((x) => x.role === 'admin').map((x) => x.user_id)).size;

  router.get('/staff', async (req, res) => {
    if (!config.serviceKey) return res.json({ configured: false, staff: [] });
    try {
      const rows = await rolesNow();
      const ids = [...new Set(rows.map((x) => x.user_id))];
      const users = await Promise.all(ids.map(async (id) => {
        const r = await sb.service(`/auth/v1/admin/users/${id}`, { prefer: undefined });
        const u = r.ok ? await r.json() : {};
        return {
          user_id: id,
          email: u.email || null,
          full_name: (u.user_metadata && u.user_metadata.full_name) || null,
          role: rows.filter((x) => x.user_id === id).some((x) => x.role === 'admin') ? 'admin' : 'staff',
          created_at: u.created_at || null,
          last_sign_in_at: u.last_sign_in_at || null,
          is_you: id === req.user.id,
        };
      }));
      res.json({ configured: true, staff: users });
    } catch (error) {
      console.error('Staff list failed:', error.message);
      res.status(502).json({ message: 'database_unavailable' });
    }
  });

  router.post('/staff', needService, async (req, res) => {
    const { email, password, role, full_name: fullName } = req.body || {};
    const mail = String(email || '').trim().toLowerCase();
    if (!EMAIL.test(mail) || mail.length > 254) return res.status(400).json({ message: 'invalid_email' });
    if (typeof password !== 'string' || password.length < 12 || password.length > 72) return res.status(400).json({ message: 'weak_password' });
    if (!ROLES.includes(role)) return res.status(400).json({ message: 'invalid_role' });
    try {
      const made = await sb.service('/auth/v1/admin/users', {
        method: 'POST',
        body: { email: mail, password, email_confirm: true, user_metadata: { full_name: String(fullName || '').trim().slice(0, 100) } },
      });
      const user = await made.json().catch(() => ({}));
      if (!made.ok) {
        const exists = made.status === 422 || /already|registered|exists/i.test(user.msg || user.message || '');
        return res.status(exists ? 409 : 400).json({ message: exists ? 'email_exists' : 'could_not_create' });
      }
      const r = await sb.service('user_roles', { method: 'POST', body: { user_id: user.id, role } });
      if (!r.ok) {
        await sb.service(`/auth/v1/admin/users/${user.id}`, { method: 'DELETE' }); // no half-created account
        return res.status(502).json({ message: 'role_failed' });
      }
      res.status(201).json({ user_id: user.id });
    } catch (error) {
      console.error('Staff create failed:', error.message);
      res.status(502).json({ message: 'database_unavailable' });
    }
  });

  router.patch('/staff/:id', needService, async (req, res) => {
    const id = req.params.id;
    const role = (req.body || {}).role;
    if (!UUID.test(id) || !ROLES.includes(role)) return res.status(400).json({ message: 'invalid_request' });
    if (id === req.user.id) return res.status(409).json({ message: 'self_change' });
    try {
      const rows = await rolesNow();
      if (!rows.some((x) => x.user_id === id)) return res.status(404).json({ message: 'not_found' });
      if (role !== 'admin' && rows.some((x) => x.user_id === id && x.role === 'admin') && adminCount(rows) <= 1) {
        return res.status(409).json({ message: 'last_admin' });
      }
      await sb.service(`user_roles?user_id=eq.${id}`, { method: 'DELETE' });
      const r = await sb.service('user_roles', { method: 'POST', body: { user_id: id, role } });
      res.status(r.ok ? 200 : 502).json(r.ok ? { ok: true } : { message: 'role_failed' });
    } catch (error) {
      console.error('Staff update failed:', error.message);
      res.status(502).json({ message: 'database_unavailable' });
    }
  });

  // Removes staff access. The login itself stays (the person may also be a customer).
  router.delete('/staff/:id', needService, async (req, res) => {
    const id = req.params.id;
    if (!UUID.test(id)) return res.status(400).json({ message: 'invalid_request' });
    if (id === req.user.id) return res.status(409).json({ message: 'self_change' });
    try {
      const rows = await rolesNow();
      if (rows.some((x) => x.user_id === id && x.role === 'admin') && adminCount(rows) <= 1) return res.status(409).json({ message: 'last_admin' });
      const r = await sb.service(`user_roles?user_id=eq.${id}`, { method: 'DELETE' });
      res.status(r.ok ? 200 : 502).json(r.ok ? { ok: true } : { message: 'role_failed' });
    } catch (error) {
      console.error('Staff delete failed:', error.message);
      res.status(502).json({ message: 'database_unavailable' });
    }
  });

  return router;
}

module.exports = { staffRoutes };

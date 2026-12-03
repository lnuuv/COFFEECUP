import { useState } from 'react';
import { useAsync } from '../../shared/hooks.js';
import { Field } from '../../shared/ui.jsx';
import { server } from '../api.js';
import { useL } from '../components/hooks.js';
import { Loading, ErrorBox, Msg } from '../components/Status.jsx';

// A password with no look-alike characters (0/O, 1/l/I), made with the browser's secure random numbers.
function generatePassword(len = 16) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%*-_';
  const bytes = new Uint32Array(len);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

export default function Staff() {
  const { t, dateTime, fr } = useL();
  const { data, error, reload } = useAsync(() => server('/api/admin/staff'), []);
  const [msg, setMsg] = useState({ text: '', ok: false });
  const [busy, setBusy] = useState(false);

  if (!data) return error ? <ErrorBox error={error} onRetry={reload} /> : <Loading />;

  async function run(fn, okText) {
    setBusy(true); setMsg({ text: '', ok: false });
    try { await fn(); setMsg({ text: okText, ok: true }); reload(); }
    catch (e) { setMsg({ text: fr(e), ok: false }); }
    setBusy(false);
  }
  const changeRole = (id, role) => run(() => server('/api/admin/staff/' + id, { method: 'PATCH', body: { role } }), t('saved'));
  const remove = (s) => { if (window.confirm(t('confirm_remove_staff', { e: s.email || '' }))) run(() => server('/api/admin/staff/' + s.user_id, { method: 'DELETE' }), t('staff_removed')); };

  return (
    <div className="grid grid-cols-1 gap-5">
      <h2 className="sr-only">{t('t_sf')}</h2>
      {!data.configured && (
        <div role="alert" className="rounded-lg border border-cu p-4">
          <p className="msg m-0">{t('staff_setup_title')}</p>
          <p className="m-0 mt-1">{t('staff_setup_body')}</p>
        </div>
      )}
      <Msg ok={msg.ok}>{msg.text}</Msg>

      {data.staff.length > 0 && (
        <div className="relative overflow-x-auto">
          <table>
            <caption className="sr-only">{t('t_sf')}</caption>
            <thead><tr><th scope="col">{t('c_staff')}</th><th scope="col">{t('c_role')}</th><th scope="col">{t('c_last_sign_in')}</th><th scope="col"><span className="sr-only">{t('c_actions')}</span></th></tr></thead>
            <tbody>
              {data.staff.map((s) => (
                <tr key={s.user_id}>
                  <td><b dir="ltr">{s.email || '—'}</b>{s.full_name && <><br /><span className="muted">{s.full_name}</span></>}{s.is_you && <> <span className="pill">{t('you')}</span></>}</td>
                  <td>
                    <select className="input w-auto" aria-label={t('c_role')} value={s.role} disabled={busy || s.is_you || !data.configured} onChange={(e) => changeRole(s.user_id, e.target.value)}>
                      <option value="admin">{t('role_admin')}</option><option value="staff">{t('role_staff')}</option>
                    </select>
                  </td>
                  <td>{s.last_sign_in_at ? dateTime(s.last_sign_in_at) : t('never')}</td>
                  <td><button type="button" className="btn btn-ghost btn-sm" disabled={busy || s.is_you || !data.configured} onClick={() => remove(s)}>{t('remove_access')}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AddStaff disabled={!data.configured || busy} run={run} />
      <p className="muted m-0">{t('roles_explain')}</p>
    </div>
  );
}

function AddStaff({ disabled, run }) {
  const { t } = useL();
  const [f, setF] = useState({ full_name: '', email: '', password: '', role: 'staff' });
  const [show, setShow] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const ok = f.email.trim() && f.password.length >= 12;
  const submit = (e) => {
    e.preventDefault();
    run(async () => { await server('/api/admin/staff', { method: 'POST', body: { ...f, email: f.email.trim(), full_name: f.full_name.trim() } }); setF({ full_name: '', email: '', password: '', role: 'staff' }); setShow(false); }, t('staff_added'));
  };
  return (
    <section aria-labelledby="add-staff-h" className="grid gap-3 rounded-lg border border-ln bg-sf p-4">
      <h3 id="add-staff-h" className="m-0 text-2xl">{t('add_staff')}</h3>
      <form onSubmit={submit} className="grid grid-cols-1 gap-3 sm:grid-cols-2" noValidate>
        <Field label={t('f_full_name')}><input className="input" value={f.full_name} onChange={set('full_name')} autoComplete="off" /></Field>
        <Field label={t('email')}><input className="input" dir="ltr" type="email" value={f.email} onChange={set('email')} autoComplete="off" /></Field>
        <Field label={t('f_temp_password')}>
          <span className="flex gap-2">
            <input className="input min-w-0" dir="ltr" type={show ? 'text' : 'password'} value={f.password} onChange={set('password')} autoComplete="new-password" aria-describedby="pw-help" />
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShow((s) => !s)} aria-pressed={show}>{show ? t('hide') : t('show')}</button>
          </span>
        </Field>
        <Field label={t('c_role')}>
          <select className="input" value={f.role} onChange={set('role')}><option value="staff">{t('role_staff')}</option><option value="admin">{t('role_admin')}</option></select>
        </Field>
        <p id="pw-help" className="muted m-0 sm:col-span-2">{t('password_help')}</p>
        <div className="flex flex-wrap gap-2.5 sm:col-span-2">
          <button type="button" className="btn btn-ghost" onClick={() => { setF((s) => ({ ...s, password: generatePassword() })); setShow(true); }}>{t('generate_password')}</button>
          <button className="btn" disabled={disabled || !ok}>{t('create_account')}</button>
        </div>
      </form>
    </section>
  );
}

import { useState } from 'react';
import { Dialog } from '../../shared/ui.jsx';
import { useSession } from '../../shared/session.js';
import { useAsync } from '../../shared/hooks.js';
import { fils } from '../../shared/format.js';
import { sb } from '../../shared/supabase.js';
import { useLang } from '../strings.js';
import { mine, session } from '../api.js';
import Addresses from './Addresses.jsx';

function SignedIn({ sess }) {
  const { t, money, date } = useLang();
  const orders = useAsync(() => mine('orders?select=reference,status,total,created_at&order=created_at.desc&limit=10'), [sess.uid]);
  return (
    <div className="grid gap-1">
      <p className="m-0">{sess.email}</p>
      {orders.data && (orders.data.length ? (
        <>
          <h3 className="m-0 mb-1 mt-3 text-xl">{t('aOrd')}</h3>
          {orders.data.map((o) => (
            <div key={o.reference} className="flex justify-between gap-2 border-b border-ln py-1.5">
              <span><b>{o.reference}</b> <span className="muted">{date(o.created_at)}</span></span>
              <span>{t(`st_${o.status}`)} · {money(fils(o.total))}</span>
            </div>
          ))}
        </>
      ) : <p className="muted">{t('aNone')}</p>)}
      <Addresses />
      <div className="mt-3"><button type="button" className="btn btn-ghost" onClick={() => session.signOut()}>{t('aOut')}</button></div>
    </div>
  );
}

function AuthForm() {
  const { t } = useLang();
  const [mode, setMode] = useState('in');
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [msg, setMsg] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setMsg('');
    try {
      if (!f.email.trim()) throw new Error(t('aMail'));
      if (mode === 'fg') { await sb('/auth/v1/recover', { method: 'POST', body: { email: f.email.trim() } }); setMsg(t('aSent')); return; }
      if (f.password.length < 8) throw new Error(t('aShort'));
      if (mode === 'up') { if (!(await session.signUp(f.email.trim(), f.password, f.name.trim()))) setMsg(t('aCheck')); }
      else await session.signIn(f.email.trim(), f.password);
      setF({ ...f, password: '' });
    } catch (x) { setMsg(x.message === 'Invalid login credentials' ? t('aBad') : x.message); }
  };
  const modes = [['in', 'aIn'], ['up', 'aUp'], ['fg', 'aFg']];
  return (
    <form className="grid gap-3.5" onSubmit={submit} noValidate>
      <div className="flex flex-wrap gap-2" role="group">
        {modes.map(([m, k]) => <button key={m} type="button" className="chip" aria-pressed={mode === m} onClick={() => { setMode(m); setMsg(''); }}>{t(k)}</button>)}
      </div>
      {mode === 'up' && <label className="field"><span>{t('fName')}</span><input className="input" autoComplete="name" value={f.name} onChange={set('name')} /></label>}
      <label className="field"><span>{t('aMail')}</span><input className="input" type="email" dir="ltr" autoComplete="email" value={f.email} onChange={set('email')} /></label>
      {mode !== 'fg' && <label className="field"><span>{t('aPass')}</span><input className="input" type="password" dir="ltr" autoComplete={mode === 'up' ? 'new-password' : 'current-password'} value={f.password} onChange={set('password')} /></label>}
      <p role="alert" className="msg">{msg}</p>
      <button className="btn">{t(mode === 'in' ? 'aGo' : mode === 'up' ? 'aUp' : 'aSend')}</button>
    </form>
  );
}

// Password recovery: the emailed link brings the visitor back with a short-lived token, used here once.
function RecoveryForm({ token, onDone }) {
  const { t } = useLang();
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    if (pw.length < 8) { setMsg(t('aShort')); return; }
    try { await sb('/auth/v1/user', { method: 'PUT', body: { password: pw }, token }); onDone(); } catch (x) { setMsg(x.message); }
  };
  return (
    <form className="grid gap-3.5" onSubmit={submit} noValidate>
      <label className="field"><span>{t('aNew')}</span><input className="input" type="password" dir="ltr" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>
      <p role="alert" className="msg">{msg}</p>
      <button className="btn">{t('aSave')}</button>
    </form>
  );
}

export default function AccountDialog({ open, onClose, recoveryToken, onRecovered }) {
  const { t } = useLang();
  const sess = useSession(session);
  return (
    <Dialog open={open} onClose={onClose} title={t('acct')} labelClose={t('close')}>
      {recoveryToken ? <RecoveryForm token={recoveryToken} onDone={onRecovered} /> : sess ? <SignedIn sess={sess} /> : <AuthForm />}
    </Dialog>
  );
}

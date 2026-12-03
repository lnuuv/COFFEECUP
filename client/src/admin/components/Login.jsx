import { useState } from 'react';
import { session } from '../api.js';
import { useL } from './hooks.js';
import { Field } from '../../shared/ui.jsx';
import { Msg } from './Status.jsx';
import LangToggle from './LangToggle.jsx';

export default function Login({ notice }) {
  const { t, fr } = useL();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setErr(''); setBusy(true);
    try { await session.signIn(email.trim(), password); setPassword(''); }
    catch (x) { setErr(fr(x)); }
    setBusy(false);
  }

  return (
    <main className="wrap grid max-w-md gap-4 py-12">
      <div className="flex items-center justify-between gap-3">
        <span className="font-head text-2xl font-bold tracking-wider" dir="ltr">COFFEE<b className="text-cu">CUP</b></span>
        <LangToggle />
      </div>
      <h1 className="m-0 text-4xl uppercase leading-none">{t('signin_title')}</h1>
      {notice && <p role="alert" className="msg">{notice}</p>}
      <form onSubmit={submit} className="grid gap-3.5" noValidate>
        <Field label={t('email')}><input className="input" dir="ltr" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label={t('password')}><input className="input" dir="ltr" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        <Msg>{err}</Msg>
        <button className="btn" disabled={busy || !email || !password}>{busy ? t('signing_in') : t('signin')}</button>
      </form>
    </main>
  );
}

import { useState } from 'react';
import { useLang } from '../strings.js';
import { pub } from '../api.js';

export default function Newsletter() {
  const { t } = useLang();
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) { setMsg(t('nlBad')); return; }
    try { await pub('rpc/subscribe_newsletter', { p_email: email.trim() }); setMsg(t('nlOk')); setEmail(''); } catch { setMsg(t('fail')); }
  };
  return (
    <section id="news" className="wrap py-10" aria-labelledby="news-h">
      <h2 id="news-h">{t('nlT')}</h2>
      <p className="muted mt-0 text-base">{t('nlD')}</p>
      <form className="flex max-w-[480px] items-center gap-2.5" noValidate onSubmit={submit}>
        <input className="input" type="email" dir="ltr" autoComplete="email" aria-label={t('email')} placeholder={t('email')} value={email} onChange={(e) => setEmail(e.target.value)} />
        <button className="btn">{t('nlGo')}</button>
      </form>
      <p role="status" className="muted">{msg}</p>
    </section>
  );
}

import { useState } from 'react';
import { useAsync } from '../../shared/hooks.js';
import { db } from '../api.js';
import { useL } from '../components/hooks.js';
import { Loading, ErrorBox, Msg } from '../components/Status.jsx';

// A cell that starts with = + - @ could run as a formula when the CSV is opened in a spreadsheet. A leading ' stops that.
const cell = (v) => {
  const s = String(v ?? '');
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

export default function Subscribers() {
  const { t, date, fr } = useL();
  const { data, error, reload } = useAsync(() => db('newsletter_subscribers?select=id,email,created_at,unsubscribed_at,unsubscribe_token&order=created_at.desc&limit=5000'), []);
  const [filter, setFilter] = useState('active');
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState({ text: '', ok: false });

  if (!data) return error ? <ErrorBox error={error} onRetry={reload} /> : <Loading />;
  const active = data.filter((x) => !x.unsubscribed_at);
  const term = q.trim().toLowerCase();
  const rows = (filter === 'active' ? active : data).filter((x) => !term || x.email.toLowerCase().includes(term));

  function exportCsv() {
    const lines = [['email', 'subscribed_at', 'unsubscribe_url'].join(',')]
      .concat(active.map((x) => [x.email, x.created_at, `${location.origin}/unsubscribe?t=${x.unsubscribe_token}`].map(cell).join(',')));
    const url = URL.createObjectURL(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `coffeecup-subscribers-${new Date().toISOString().slice(0, 10)}.csv` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMsg({ text: t('csv_done', { n: active.length }), ok: true });
  }

  async function copyAll() {
    const text = active.map((x) => x.email).join(', ');
    try { await navigator.clipboard.writeText(text); setMsg({ text: t('copied', { n: active.length }), ok: true }); }
    catch { setMsg({ text: t('copy_failed'), ok: false }); }
  }

  async function remove(x) {
    if (!window.confirm(t('confirm_delete_subscriber', { e: x.email }))) return;
    try { await db('newsletter_subscribers?id=eq.' + x.id, 'DELETE'); reload(); } catch (e) { setMsg({ text: fr(e), ok: false }); }
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <h2 className="sr-only">{t('t_nl')}</h2>
      <p className="muted m-0">{t('nl_note')}</p>
      <p className="m-0">{t('sub_counts', { a: active.length, n: data.length })}</p>
      <div className="flex flex-wrap items-center gap-3">
        <select className="input w-auto" aria-label={t('c_status')} value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="active">{t('only_active')}</option><option value="all">{t('all_subs')}</option>
        </select>
        <input className="input max-w-[300px]" type="search" dir="ltr" aria-label={t('search_email')} placeholder={t('search_email')} value={q} onChange={(e) => setQ(e.target.value)} />
        <button type="button" className="btn" disabled={!active.length} onClick={exportCsv}>{t('export_csv')}</button>
        <button type="button" className="btn btn-ghost" disabled={!active.length} onClick={copyAll}>{t('copy_emails')}</button>
      </div>
      <Msg ok={msg.ok}>{msg.text}</Msg>
      {rows.length ? (
        <div className="relative overflow-x-auto">
          <table>
            <caption className="sr-only">{t('t_nl')}</caption>
            <thead><tr><th scope="col">{t('email')}</th><th scope="col">{t('c_subscribed')}</th><th scope="col">{t('c_status')}</th><th scope="col"><span className="sr-only">{t('c_actions')}</span></th></tr></thead>
            <tbody>
              {rows.map((x) => (
                <tr key={x.id}>
                  <td dir="ltr" className="text-start">{x.email}</td>
                  <td>{date(x.created_at)}</td>
                  <td>{x.unsubscribed_at ? <span className="pill pill-bad">{t('unsubscribed_on', { d: date(x.unsubscribed_at) })}</span> : <span className="pill">{t('active')}</span>}</td>
                  <td><button type="button" className="link" onClick={() => remove(x)}>{t('delete')}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="muted">{t('no_subscribers')}</p>}
    </div>
  );
}

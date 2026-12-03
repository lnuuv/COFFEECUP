import { useState } from 'react';
import { useLang } from '../strings.js';
import { mine, session } from '../api.js';
import { useAsync } from '../../shared/hooks.js';

const EMPTY = { label: '', line1: '', area: '', instructions: '' };

// Saved delivery addresses for the signed-in customer. The database only lets a person see and change their own.
export default function Addresses() {
  const { t } = useLang();
  const list = useAsync(() => mine('addresses?select=*&order=is_default.desc,created_at.desc'), []);
  const [form, setForm] = useState(EMPTY);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    if (form.line1.trim().length < 3) { setError(t('adErr')); return; }
    try {
      await mine('addresses', { method: 'POST', body: {
        user_id: session.get().uid, label: form.label.trim() || null, line1: form.line1.trim(), area: form.area.trim() || null,
        instructions: form.instructions.trim() || null, is_default: !(list.data || []).length,
      } });
      setForm(EMPTY); setOpen(false); setError(''); list.reload();
    } catch { setError(t('adErr')); }
  };
  const makeDefault = async (id) => { try { await mine('rpc/set_default_address', { method: 'POST', body: { p_id: id } }); list.reload(); } catch { /* the list stays as it was */ } };
  const remove = async (id) => { try { await mine(`addresses?id=eq.${id}`, { method: 'DELETE' }); list.reload(); } catch { /* ignore */ } };

  return (
    <div>
      <h3 className="m-0 mb-1.5 mt-3 text-xl">{t('adT')}</h3>
      {list.data && !list.data.length && <p className="muted">{t('adNone')}</p>}
      <ul className="m-0 grid list-none gap-2 p-0">
        {(list.data || []).map((a) => (
          <li key={a.id} className="grid gap-1 rounded-md border border-ln p-2.5">
            <div><b>{a.label || a.line1}</b> {a.is_default && <span className="pill pill-hot">{t('adDef')}</span>}</div>
            <div className="muted">{[a.label && a.line1, a.area, a.instructions].filter(Boolean).join(' · ')}</div>
            <div className="flex gap-2">
              {!a.is_default && <button type="button" className="link" onClick={() => makeDefault(a.id)}>{t('adMakeDef')}</button>}
              <button type="button" className="link" onClick={() => remove(a.id)}>{t('adDel')}</button>
            </div>
          </li>
        ))}
      </ul>
      {open ? (
        <form className="mt-2.5 grid gap-2.5" onSubmit={save} noValidate>
          <input className="input" aria-label={t('adLabel')} placeholder={t('adLabel')} value={form.label} onChange={set('label')} maxLength={40} />
          <input className="input" aria-label={t('adLine')} placeholder={t('adLine')} value={form.line1} onChange={set('line1')} maxLength={300} required />
          <input className="input" aria-label={t('adArea')} placeholder={t('adArea')} value={form.area} onChange={set('area')} maxLength={80} />
          <input className="input" aria-label={t('adNote')} placeholder={t('adNote')} value={form.instructions} onChange={set('instructions')} maxLength={200} />
          <p role="alert" className="msg">{error}</p>
          <div className="flex gap-2"><button className="btn">{t('adSave')}</button><button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>{t('back')}</button></div>
        </form>
      ) : <button type="button" className="btn btn-ghost mt-2.5" onClick={() => setOpen(true)}>{t('adAdd')}</button>}
    </div>
  );
}

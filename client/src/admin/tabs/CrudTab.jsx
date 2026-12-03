import { useState } from 'react';
import { useAsync } from '../../shared/hooks.js';
import { Dialog, Field, Check } from '../../shared/ui.jsx';
import { dayKey } from '../../shared/format.js';
import { db } from '../api.js';
import { useL } from '../components/hooks.js';
import { Loading, ErrorBox, Msg } from '../components/Status.jsx';

// A list with add, edit and delete for one table. The table's config says which columns and fields it has.
// Field types: text (up = upper-case, rtl), int, int? (empty allowed), num, date, bool, sel.
export default function CrudTab({ cfg, onChangedExtra }) {
  const L = useL();
  const { t, fr } = L;
  const [editing, setEditing] = useState(undefined); // undefined = closed, null = new, object = existing
  const { data, error, reload } = useAsync(() => db(`${cfg.table}?select=${cfg.select}&order=${cfg.order}`), []);

  if (!data) return error ? <ErrorBox error={error} onRetry={reload} /> : <Loading />;

  async function move(id, dir) {
    const list = [...data].sort((a, b) => a.sort_order - b.sort_order);
    const i = list.findIndex((x) => x.id === id);
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    await Promise.all(list.map((x, n) => (x.sort_order === n + 1 ? null : db(`${cfg.table}?id=eq.${x.id}`, 'PATCH', { sort_order: n + 1 }))));
    reload();
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <h2 className="sr-only">{t(cfg.titleKey)}</h2>
      <div><button type="button" className="btn" onClick={() => setEditing(null)}>{t(cfg.addKey)}</button></div>
      {data.length ? (
        <div className="relative overflow-x-auto">
          <table>
            <caption className="sr-only">{t(cfg.titleKey)}</caption>
            <thead><tr>{cfg.cols.map((c) => <th key={c} scope="col">{t(c)}</th>)}</tr></thead>
            <tbody>
              {data.map((x) => (
                <tr key={x.id} className="cursor-pointer hover:bg-sf2" onClick={() => setEditing(x)}>
                  {cfg.row(x, L, { move }).map((cell, i) => <td key={i}>{cell}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="muted">{t('nothing_yet')}</p>}

      <Dialog open={editing !== undefined} onClose={() => setEditing(undefined)} title={editing ? t(cfg.editKey) : t(cfg.addKey)} labelClose={t('close')}>
        {editing !== undefined && (
          <CrudForm cfg={cfg} item={editing} fr={fr}
            onDone={() => { setEditing(undefined); reload(); onChangedExtra && onChangedExtra(); }} onCancel={() => setEditing(undefined)} />
        )}
      </Dialog>
    </div>
  );
}

function CrudForm({ cfg, item, onDone, onCancel, fr }) {
  const { t } = useL();
  const [v, setV] = useState(() => Object.fromEntries(cfg.fields.map((f) => {
    const x = item ? item[f.name] : undefined;
    if (f.type === 'bool') return [f.name, x === undefined ? true : !!x];
    if (f.type === 'date') return [f.name, x ? dayKey(x) : ''];
    return [f.name, x ?? (f.type === 'sel' ? f.options[0][0] : '')];
  })));
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (name) => (e) => setV((s) => ({ ...s, [name]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  async function save() {
    setMsg('');
    const row = {};
    try {
      for (const f of cfg.fields) {
        let x = v[f.name];
        if (f.type === 'bool') { row[f.name] = x; continue; }
        x = String(x).trim();
        if (f.type === 'text') { if (!x) throw new Error('fill_in:' + f.label); row[f.name] = f.upper ? x.toUpperCase() : x; }
        else if (f.type === 'int' || f.type === 'int?') {
          const n = x === '' ? (f.type === 'int?' ? null : 0) : parseInt(x, 10);
          if (n !== null && !(n >= 0)) throw new Error('number:' + f.label);
          row[f.name] = n;
        } else if (f.type === 'num') { const n = parseFloat(x); if (!(n >= 0)) throw new Error('number:' + f.label); row[f.name] = n; }
        else if (f.type === 'date') row[f.name] = x ? `${x}T23:59:59+03:00` : null;
        else row[f.name] = x;
      }
    } catch (e) {
      const [kind, label] = e.message.split(':');
      setMsg(`${t(kind === 'fill_in' ? 'fill_in' : 'enter_number')}: ${t(label)}`);
      return;
    }
    setBusy(true);
    try {
      if (cfg.make && !item) Object.assign(row, cfg.make(row));
      const r = item ? await db(`${cfg.table}?id=eq.${item.id}`, 'PATCH', row) : await db(cfg.table, 'POST', row);
      if (!r.length) throw new Error('row-level security');
      onDone();
    } catch (e) { setMsg(fr(e)); setBusy(false); }
  }

  async function remove() {
    if (!window.confirm(t(cfg.confirmKey))) return;
    setBusy(true);
    try { await db(`${cfg.table}?id=eq.${item.id}`, 'DELETE'); onDone(); } catch (e) { setMsg(fr(e)); setBusy(false); }
  }

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        {cfg.fields.map((f) => {
          if (f.type === 'bool') return <Check key={f.name} checked={v[f.name]} onChange={set(f.name)}>{t(f.label)}</Check>;
          if (f.type === 'sel') {
            return <Field key={f.name} label={t(f.label)}><select className="input" value={v[f.name]} onChange={set(f.name)}>{f.options.map(([val, key]) => <option key={val} value={val}>{t(key)}</option>)}</select></Field>;
          }
          const type = f.type === 'date' ? 'date' : f.type === 'text' ? 'text' : 'number';
          return (
            <Field key={f.name} label={t(f.label)}>
              <input className="input" type={type} dir={f.rtl ? 'rtl' : f.type === 'text' ? 'ltr' : undefined} lang={f.rtl ? 'ar' : undefined}
                {...(f.type === 'num' ? { step: '0.05', min: '0' } : f.type.startsWith('int') ? { step: '1', min: '0' } : {})}
                value={v[f.name]} onChange={set(f.name)} />
            </Field>
          );
        })}
      </div>
      <Msg>{msg}</Msg>
      <div className="flex flex-wrap gap-2.5">
        <button type="button" className="btn" disabled={busy} onClick={save}>{busy ? t('saving') : t('save')}</button>
        {item && <button type="button" className="btn btn-ghost" disabled={busy} onClick={remove}>{t('delete')}</button>}
        <button type="button" className="btn btn-ghost" onClick={onCancel}>{t('cancel')}</button>
      </div>
    </>
  );
}

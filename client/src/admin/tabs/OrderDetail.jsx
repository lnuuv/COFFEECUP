import { useEffect, useState } from 'react';
import { db } from '../api.js';
import { Dialog } from '../../shared/ui.jsx';
import { useL } from '../components/hooks.js';
import { Loading, Msg, StatusPill } from '../components/Status.jsx';
import { STATUSES } from './Orders.jsx';

const byDate = (k) => (a, b) => (a[k] < b[k] ? -1 : 1);

export default function OrderDetail({ id, onClose, onChanged }) {
  const { t } = useL();
  return (
    <Dialog open={!!id} onClose={onClose} title={t('order')} wide labelClose={t('close')}>
      {id && <Detail key={id} id={id} onChanged={onChanged} />}
    </Dialog>
  );
}

function Detail({ id, onChanged }) {
  const { t, ar, jd, name, dateTime, fr } = useL();
  const [o, setO] = useState(null);
  const [msg, setMsg] = useState({ text: '', ok: false });
  const [status, setStatus] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const r = await db('orders?select=*,order_items(*,order_item_options(*)),payments(*),order_notes(*),order_status_history(*)&id=eq.' + encodeURIComponent(id));
    setO(r[0] || null);
    setStatus(r[0] ? r[0].status : '');
  };
  useEffect(() => { load().catch((e) => setMsg({ text: fr(e), ok: false })); /* eslint-disable-next-line */ }, [id]);

  if (!o) return msg.text ? <Msg>{msg.text}</Msg> : <Loading />;
  const pay = o.payments[0];

  async function act(fn, okText) {
    setBusy(true); setMsg({ text: '', ok: false });
    try { await fn(); await load(); onChanged(); setMsg({ text: okText, ok: true }); }
    catch (e) { setMsg({ text: fr(e), ok: false }); }
    setBusy(false);
  }
  const changeStatus = () => act(async () => {
    const r = await db('orders?id=eq.' + o.id, 'PATCH', { status });
    if (!r.length) throw new Error('row-level security');
  }, t('saved'));
  const markPaid = () => act(async () => {
    const r = await db('payments?id=eq.' + pay.id, 'PATCH', { status: 'paid' });
    if (!r.length) throw new Error('row-level security');
  }, t('saved'));
  const addNote = () => { if (!note.trim()) return; act(async () => { await db('order_notes', 'POST', { order_id: o.id, body: note.trim() }); setNote(''); }, t('saved')); };

  return (
    <>
      <div>
        <p className="m-0 font-head text-3xl font-bold" dir="ltr">{o.reference}</p>
        <p className="m-0 mt-1"><StatusPill status={o.status} /> <span className="muted">{dateTime(o.created_at)}{o.is_demo ? ` · ${t('demo_order')}` : ''}</span></p>
      </div>
      <div>
        <b>{o.customer_name}</b> · <a className="text-cu" dir="ltr" href={`tel:${o.customer_phone}`}>{o.customer_phone}</a>
        <br /><span className="muted">{t('type_' + o.order_type)}{o.delivery_address ? ` · ${o.delivery_address}` : ''}</span>
        {o.notes && <><br />{t('customer_note')}: {o.notes}</>}
      </div>

      <ul className="m-0 grid list-none gap-2 p-0">
        {o.order_items.map((i) => (
          <li key={i.id} className="flex items-start justify-between gap-2.5">
            <span>
              <b>{i.quantity} × {ar ? i.product_name_ar || i.product_name_en : i.product_name_en}</b>
              {i.variant_name_en ? ` · ${ar ? i.variant_name_ar || i.variant_name_en : i.variant_name_en}` : ''}
              {i.order_item_options.length > 0 && <><br /><span className="muted">{i.order_item_options.map((x) => name(x)).join(', ')}</span></>}
            </span>
            <b>{jd(i.line_total)}</b>
          </li>
        ))}
      </ul>
      <div className="muted">
        {t('subtotal')} {jd(o.subtotal)}
        {Number(o.discount_total) ? ` · ${t('discount')} −${jd(o.discount_total)}` : ''}
        {Number(o.delivery_fee) ? ` · ${t('delivery_fee')} ${jd(o.delivery_fee)}` : ''}
        {` · ${t('tax_included')} ${jd(o.tax_total)}`}
      </div>
      <div className="flex items-center justify-between"><b>{t('c_total')}</b><b>{jd(o.total)}</b></div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span>{t('payment')}: {pay ? `${t('pm_' + pay.method)} · ${t('ps_' + pay.status)}` : t('none')}</span>
        {pay && pay.method === 'cash' && pay.status === 'pending' && <button type="button" className="btn btn-ghost" disabled={busy} onClick={markPaid}>{t('mark_paid')}</button>}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <select className="input w-auto" aria-label={t('c_status')} value={status} onChange={(e) => setStatus(e.target.value)}>
          {STATUSES.map((s) => <option key={s} value={s}>{t('st_' + s)}</option>)}
        </select>
        <button type="button" className="btn" disabled={busy || status === o.status} onClick={changeStatus}>{t('update_status')}</button>
      </div>
      <Msg ok={msg.ok}>{msg.text}</Msg>

      <section aria-labelledby="notes-h">
        <h3 id="notes-h" className="mb-1.5 text-xl">{t('notes')}</h3>
        {o.order_notes.length
          ? <ul className="m-0 ps-5">{[...o.order_notes].sort(byDate('created_at')).map((n) => <li key={n.id}>{n.body} <span className="muted">{dateTime(n.created_at)}</span></li>)}</ul>
          : <p className="muted">{t('no_notes')}</p>}
        <div className="mt-2 flex gap-2">
          <input className="input" maxLength={2000} aria-label={t('add_note')} placeholder={t('add_note')} value={note} onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addNote(); } }} />
          <button type="button" className="btn btn-ghost" disabled={busy || !note.trim()} onClick={addNote}>{t('add')}</button>
        </div>
      </section>
      <section aria-labelledby="hist-h">
        <h3 id="hist-h" className="mb-1.5 text-xl">{t('history')}</h3>
        <ul className="m-0 ps-5">{[...o.order_status_history].sort(byDate('changed_at')).map((h) => <li key={h.id}>{t('st_' + h.status)} <span className="muted">{dateTime(h.changed_at)}</span></li>)}</ul>
      </section>
    </>
  );
}

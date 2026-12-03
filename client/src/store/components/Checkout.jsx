import { useEffect, useState } from 'react';
import { useLang } from '../strings.js';
import { callFn, mine, session, srv } from '../api.js';
import { useSession } from '../../shared/session.js';
import { fils } from '../../shared/format.js';
import { toOrderItems } from '../lib/pricing.js';
import { orderErrorKey } from '../lib/errors.js';

const PHONE = /^\+?[0-9 ()-]{8,16}$/;

export default function Checkout({ cart, cfg, paymentsOnline, discountCode, onBack, onPlaced }) {
  const { t, money } = useLang();
  const sess = useSession(session);
  const delivery = cfg.delivery || {};
  const [form, setForm] = useState({ name: '', phone: '', type: 'pickup', addr: '', notes: '', pay: 'cash', save: false });
  const [saved, setSaved] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  useEffect(() => {
    if (!sess) { setSaved([]); return; }
    mine('addresses?select=id,label,line1,area,instructions,is_default&order=is_default.desc,created_at.desc')
      .then((rows) => { setSaved(rows); const d = rows.find((r) => r.is_default); if (d) setForm((f) => (f.addr ? f : { ...f, addr: [d.line1, d.area].filter(Boolean).join(', ') })); })
      .catch(() => setSaved([]));
  }, [sess && sess.uid]);

  const submit = async (e) => {
    e.preventDefault();
    const bad = !form.name.trim() ? 'name' : !form.phone.trim() ? 'phone' : form.type === 'delivery' && !form.addr.trim() ? 'addr' : null;
    if (bad) { setError(t('eReq')); e.target.elements[bad].focus(); return; }
    if (!PHONE.test(form.phone.trim())) { setError(t('ePh')); e.target.elements.phone.focus(); return; }
    setError(''); setBusy(true);
    const phone = form.phone.trim();
    const online = form.pay === 'online';
    const payload = {
      customer: { name: form.name.trim(), phone }, order_type: form.type, address: form.type === 'delivery' ? form.addr.trim() : null,
      notes: form.notes.trim() || null, payment_method: online ? 'online' : 'cash', discount_code: discountCode, items: toOrderItems(cart.items),
    };
    try {
      const r = await callFn('place_order', { payload });
      if (form.save && form.type === 'delivery' && sess) {
        mine('addresses', { method: 'POST', body: { user_id: sess.uid, label: null, line1: form.addr.trim().slice(0, 300) } }).catch(() => {});
      }
      cart.clear();
      let payUrl = null;
      if (online) { try { payUrl = (await srv('/api/payments/checkout', { method: 'POST', body: { reference: r.reference, phone } })).url; } catch { /* shown below */ } }
      onPlaced({ reference: r.reference, phone, total: fils(r.total), prep: r.prep_minutes || 0, online, payUrl });
    } catch (x) {
      setError(t(orderErrorKey(x.message)));
      setBusy(false);
    }
  };

  const cls = 'grid gap-3.5';
  return (
    <form className={cls} onSubmit={submit} noValidate>
      <label className="field"><span>{t('fName')}</span><input className="input" name="name" autoComplete="name" required value={form.name} onChange={set('name')} /></label>
      <label className="field"><span>{t('fPhone')}</span><input className="input" name="phone" type="tel" inputMode="tel" autoComplete="tel" required value={form.phone} onChange={set('phone')} dir="ltr" /></label>
      <fieldset className="m-0 flex flex-wrap gap-2 border-0 p-0">
        <legend className="sr-only">{t('co')}</legend>
        <label className={`cursor-pointer rounded-md border px-3 py-1.5 ${form.type === 'pickup' ? 'border-cb bg-cb text-ink' : 'border-ln'}`}>
          <input type="radio" className="sr-only" name="type" value="pickup" checked={form.type === 'pickup'} onChange={set('type')} />{t('pick')}
        </label>
        {delivery.enabled !== false && (
          <label className={`cursor-pointer rounded-md border px-3 py-1.5 ${form.type === 'delivery' ? 'border-cb bg-cb text-ink' : 'border-ln'}`}>
            <input type="radio" className="sr-only" name="type" value="delivery" checked={form.type === 'delivery'} onChange={set('type')} />{t('del')}
          </label>
        )}
      </fieldset>
      {form.type === 'delivery' && (
        <>
          <p className="muted m-0">{t('dInfo')}: {money(fils(delivery.fee || 0))} · {t('min')}: {money(fils(delivery.min_order || 0))}</p>
          {saved.length > 0 && (
            <label className="field"><span>{t('savedAddr')}</span>
              <select className="input" defaultValue="" onChange={(e) => { const a = saved.find((s) => s.id === e.target.value); if (a) setForm({ ...form, addr: [a.line1, a.area].filter(Boolean).join(', ') }); }}>
                <option value="">{t('newAddr')}</option>
                {saved.map((a) => <option key={a.id} value={a.id}>{[a.label, a.line1].filter(Boolean).join(' — ')}</option>)}
              </select>
            </label>
          )}
          <label className="field"><span>{t('fAddr')}</span><textarea className="input" name="addr" rows="2" autoComplete="street-address" value={form.addr} onChange={set('addr')} /></label>
          {sess && <label className="flex items-center gap-2 font-medium"><input type="checkbox" className="h-4 w-4 accent-cb" checked={form.save} onChange={set('save')} />{t('saveAddr')}</label>}
        </>
      )}
      <label className="field"><span>{t('fNote')}</span><textarea className="input" name="notes" rows="2" value={form.notes} onChange={set('notes')} /></label>
      <fieldset className="m-0 flex flex-wrap gap-2 border-0 p-0">
        <legend className="sr-only">{t('payLine')}</legend>
        <label className={`cursor-pointer rounded-md border px-3 py-1.5 ${form.pay === 'cash' ? 'border-cb bg-cb text-ink' : 'border-ln'}`}>
          <input type="radio" className="sr-only" name="pay" value="cash" checked={form.pay === 'cash'} onChange={set('pay')} />{t('payCash')}
        </label>
        {paymentsOnline.on && (
          <label className={`cursor-pointer rounded-md border px-3 py-1.5 ${form.pay === 'online' ? 'border-cb bg-cb text-ink' : 'border-ln'}`}>
            <input type="radio" className="sr-only" name="pay" value="online" checked={form.pay === 'online'} onChange={set('pay')} />{t('payOn')}{paymentsOnline.test ? ` ${t('payTest')}` : ''}
          </label>
        )}
      </fieldset>
      {Number((cfg.orders || {}).prep_minutes) > 0 && <p className="muted m-0">{t('prep', { n: cfg.orders.prep_minutes })}</p>}
      <p className="msg" role="alert">{error}</p>
      <div className="flex items-center justify-between gap-2.5">
        <button type="button" className="btn btn-ghost" onClick={onBack}>{t('back')}</button>
        <button className="btn" disabled={busy}>{t('place')}</button>
      </div>
    </form>
  );
}

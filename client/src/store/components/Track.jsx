import { useCallback, useEffect, useRef, useState } from 'react';
import { useLang } from '../strings.js';
import { pub, srv } from '../api.js';
import { fils } from '../../shared/format.js';

const FLOW = ['new', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'completed'];
const SAVED = 'cc_t';

// Order tracking: reference + phone. Refreshes every 10 seconds while the order is open.
// A failed (or unfinished) online payment shows a "Retry payment" button.
export default function Track({ request, banner }) {
  const { t, money } = useLang();
  const [ref, setRef] = useState('');
  const [phone, setPhone] = useState('');
  const [order, setOrder] = useState(null);
  const [message, setMessage] = useState('');
  const [retrying, setRetrying] = useState(false);
  const timer = useRef(0);

  const lookup = useCallback(async (r, p) => {
    clearInterval(timer.current);
    try {
      const rows = await pub('rpc/track_order', { p_reference: r.trim(), p_phone: p.trim() });
      if (!rows.length) { setOrder(null); setMessage(t('notFound')); return; }
      setOrder(rows[0]); setMessage('');
      try { sessionStorage.setItem(SAVED, JSON.stringify([r.trim(), p.trim()])); } catch { /* ignore */ }
      if (!['completed', 'cancelled'].includes(rows[0].status)) timer.current = setInterval(() => lookup(r, p), 10_000);
    } catch { setOrder(null); setMessage(t('fail')); }
  }, [t]);

  useEffect(() => () => clearInterval(timer.current), []);
  // Restore the last tracked order after a reload.
  useEffect(() => {
    try { const s = JSON.parse(sessionStorage.getItem(SAVED) || 'null'); if (s) { setRef(s[0]); setPhone(s[1]); lookup(s[0], s[1]); } } catch { /* ignore */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // An order was just placed: show it straight away.
  useEffect(() => { if (request) { setRef(request.ref); setPhone(request.phone); lookup(request.ref, request.phone); } }, [request]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const onVisible = () => { if (!document.hidden && ref && order) lookup(ref, phone); };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [ref, phone, order, lookup]);

  const retry = async () => {
    setRetrying(true);
    try { location.href = (await srv('/api/payments/checkout', { method: 'POST', body: { reference: order.reference, phone } })).url; }
    catch { setMessage(t('fail')); setRetrying(false); }
  };

  const steps = order ? FLOW.filter((x) => x !== 'out_for_delivery' || order.order_type === 'delivery') : [];
  const at = order ? steps.indexOf(order.status) : -1;
  const canRetry = order && order.payment_method === 'online' && ['failed', 'pending'].includes(order.payment_status) && order.status !== 'cancelled';

  return (
    <section id="track" className="wrap py-10" aria-labelledby="track-h">
      <h2 id="track-h">{t('nTrack')}</h2>
      <form className="grid max-w-[420px] gap-3.5" noValidate onSubmit={(e) => { e.preventDefault(); lookup(ref, phone); }}>
        <label className="field"><span>{t('tRef')}</span><input className="input" dir="ltr" autoComplete="off" value={ref} onChange={(e) => setRef(e.target.value)} /></label>
        <label className="field"><span>{t('fPhone')}</span><input className="input" dir="ltr" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
        <button className="btn">{t('tGo')}</button>
      </form>
      <p role="status" className="mb-0 mt-3 font-semibold">{banner}</p>
      <div aria-live="polite" className="mt-4">
        {message && <p>{message}</p>}
        {order && (
          <>
            <p><b>{order.reference}</b> · {money(fils(order.total))}</p>
            {order.status === 'cancelled' ? <p className="font-semibold text-cu">{t('st_cancelled')}</p> : (
              <ol className="m-0 grid max-w-[420px] list-none gap-2 p-0">
                {steps.map((x, i) => (
                  <li key={x} aria-current={i === at ? 'step' : undefined}
                    className={`rounded-md border px-3.5 py-2 ${i === at ? 'border-cb bg-cb font-semibold text-ink' : i < at ? 'border-ln text-tx' : 'border-ln text-mu'}`}>{t(`st_${x}`)}</li>
                ))}
              </ol>
            )}
            {order.payment_method && <p className="muted mb-0 mt-2">{t('payLine')}: {t(`pm_${order.payment_method}`)}, {t(`ps_${order.payment_status}`)}</p>}
            {canRetry && <button type="button" className="btn mt-3" disabled={retrying} onClick={retry}>{retrying ? t('payRetrying') : t('payRetry')}</button>}
            <p className="muted">{t('keep')}</p>
          </>
        )}
      </div>
    </section>
  );
}

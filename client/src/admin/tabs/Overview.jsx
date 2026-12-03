import { useAsync } from '../../shared/hooks.js';
import { dayKey } from '../../shared/format.js';
import { db } from '../api.js';
import { useL, usePoll } from '../components/hooks.js';
import { Loading, ErrorBox } from '../components/Status.jsx';
import OrdersTable from '../components/OrdersTable.jsx';

const DAY = 864e5;

// Every number here is calculated from real database rows.
export default function Overview({ openOrder, rev }) {
  const { t, ar, jd, name } = useL();
  const { data, error, reload } = useAsync(async () => {
    const [orders, items, low] = await Promise.all([
      db('orders?select=id,reference,status,total,created_at,customer_name,order_type&order=created_at.desc&limit=1000'),
      db('order_items?select=order_id,product_name_en,product_name_ar,quantity&limit=5000'),
      db('low_stock?select=name_en,name_ar,quantity,low_stock_threshold'),
    ]);
    return { orders, items, low };
  }, [rev]);
  usePoll(reload);

  if (!data) return error ? <ErrorBox error={error} onRetry={reload} /> : <Loading />;
  const { orders, items, low } = data;
  const live = orders.filter((x) => x.status !== 'cancelled');
  const revenue = live.reduce((s, x) => s + Number(x.total), 0);
  const today = dayKey(Date.now());

  const cancelled = new Set(orders.filter((x) => x.status === 'cancelled').map((x) => x.id));
  const sold = {};
  items.forEach((i) => {
    if (cancelled.has(i.order_id)) return;
    const row = (sold[i.product_name_en] ||= { en: i.product_name_en, ar: i.product_name_ar, qty: 0 });
    row.qty += i.quantity;
  });
  const top = Object.values(sold).sort((a, b) => b.qty - a.qty).slice(0, 5);

  const days = [...Array(14)].map((_, i) => dayKey(Date.now() - (13 - i) * DAY));
  const perDay = Object.fromEntries(days.map((d) => [d, 0]));
  live.forEach((x) => { const d = dayKey(x.created_at); if (d in perDay) perDay[d] += Number(x.total); });
  const max = Math.max(1, ...Object.values(perDay));

  const stats = [
    [t('s_total'), orders.length],
    [t('s_today'), orders.filter((x) => dayKey(x.created_at) === today).length],
    [t('s_revenue'), jd(revenue)],
    [t('s_avg'), jd(live.length ? revenue / live.length : 0)],
    [t('s_pending'), orders.filter((x) => ['new', 'confirmed', 'preparing'].includes(x.status)).length],
  ];

  return (
    <div className="grid grid-cols-1 gap-6">
      <h2 className="sr-only">{t('t_ov')}</h2>
      <dl className="m-0 grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-3">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-lg border border-ln bg-sf p-3.5">
            <dt className="muted">{label}</dt>
            <dd className="m-0 mt-1 font-head text-3xl font-bold leading-tight">{value}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="rev-h">
        <h3 id="rev-h" className="mb-2 text-2xl">{t('revenue_14')}</h3>
        <div className="relative overflow-x-auto" dir="ltr">
          <svg viewBox="0 0 420 122" width="100%" className="max-h-60 min-w-[420px]" role="img" aria-label={t('revenue_14_label')}>
            {days.map((d, i) => {
              const h = Math.round((perDay[d] / max) * 90);
              return (
                <g key={d}>
                  <rect x={i * 30 + 4} y={100 - h} width="22" height={h} rx="3" fill="rgb(var(--cb))"><title>{`${d}: ${jd(perDay[d])}`}</title></rect>
                  <text x={i * 30 + 15} y="116" fontSize="9" textAnchor="middle" fill="rgb(var(--mu))">{d.slice(8)}</text>
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-6">
        <section aria-labelledby="pop-h">
          <h3 id="pop-h" className="mb-2 text-2xl">{t('popular')}</h3>
          {top.length ? <ol className="m-0 ps-5">{top.map((p) => <li key={p.en}>{ar ? p.ar || p.en : p.en} <span className="muted">× {p.qty}</span></li>)}</ol> : <p className="muted">{t('no_orders_yet')}</p>}
        </section>
        <section aria-labelledby="low-h">
          <h3 id="low-h" className="mb-2 text-2xl">{t('low_stock')}</h3>
          {low.length ? <ul className="m-0 ps-5">{low.map((x) => <li key={x.name_en}>{name(x)} <span className="muted">{t('left_warn', { n: x.quantity, w: x.low_stock_threshold })}</span></li>)}</ul> : <p className="muted">{t('nothing_low')}</p>}
        </section>
      </div>

      <section aria-labelledby="rec-h">
        <h3 id="rec-h" className="mb-2 text-2xl">{t('recent')}</h3>
        <OrdersTable rows={orders.slice(0, 8)} onOpen={openOrder} caption={t('recent')} />
        {orders.length >= 1000 && <p className="muted">{t('based_on_1000')}</p>}
      </section>
    </div>
  );
}

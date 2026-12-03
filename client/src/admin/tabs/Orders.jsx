import { useState } from 'react';
import { useAsync, useDebounced } from '../../shared/hooks.js';
import { db } from '../api.js';
import { useL, usePoll } from '../components/hooks.js';
import { Loading, ErrorBox } from '../components/Status.jsx';
import OrdersTable from '../components/OrdersTable.jsx';

export const STATUSES = ['new', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'completed', 'cancelled'];

export default function Orders({ openOrder, rev }) {
  const { t } = useL();
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const dq = useDebounced(q);

  const { data, error, reload } = useAsync(() => {
    const term = dq.replace(/[(),*%]/g, ' ').trim();
    let p = 'orders?select=id,reference,status,total,created_at,customer_name,order_type&order=created_at.desc&limit=100';
    if (status) p += '&status=eq.' + status;
    if (from) p += '&created_at=gte.' + from + 'T00:00:00%2B03:00';
    if (term) { const e = encodeURIComponent(term); p += `&or=(reference.ilike.*${e}*,customer_name.ilike.*${e}*,customer_phone.ilike.*${e}*)`; }
    return db(p);
  }, [status, dq, from, rev]);
  usePoll(reload);

  return (
    <div className="grid grid-cols-1 gap-4">
      <h2 className="sr-only">{t('t_od')}</h2>
      <div className="flex flex-wrap gap-3">
        <select className="input w-auto" aria-label={t('c_status')} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">{t('all_statuses')}</option>
          {STATUSES.map((s) => <option key={s} value={s}>{t('st_' + s)}</option>)}
        </select>
        <input className="input max-w-[300px]" type="search" aria-label={t('search_orders')} placeholder={t('search_orders')} value={q} onChange={(e) => setQ(e.target.value)} />
        <input className="input max-w-[170px]" type="date" aria-label={t('from_date')} value={from} onChange={(e) => setFrom(e.target.value)} />
      </div>
      {data ? <OrdersTable rows={data} onOpen={openOrder} /> : error ? <ErrorBox error={error} onRetry={reload} /> : <Loading />}
    </div>
  );
}

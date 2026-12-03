import { useState } from 'react';
import { useAsync, useDebounced } from '../../shared/hooks.js';
import { Dialog } from '../../shared/ui.jsx';
import { db } from '../api.js';
import { useL } from '../components/hooks.js';
import { Loading, ErrorBox } from '../components/Status.jsx';
import OrdersTable from '../components/OrdersTable.jsx';

export default function Customers({ openOrder, rev }) {
  const { t, jd, dateTime } = useL();
  const [q, setQ] = useState('');
  const dq = useDebounced(q, 200);
  const [open, setOpen] = useState(null);
  const { data, error, reload } = useAsync(() => db('customers?select=id,user_id,full_name,phone,email,is_demo,orders(id,reference,status,total,created_at,order_type,customer_name)&order=created_at.desc&limit=500'), [rev]);

  if (!data) return error ? <ErrorBox error={error} onRetry={reload} /> : <Loading />;
  const term = dq.trim().toLowerCase();
  const rows = data.filter((c) => !term || `${c.full_name} ${c.phone} ${c.email || ''}`.toLowerCase().includes(term));
  const customer = open && data.find((c) => c.id === open);

  return (
    <div className="grid grid-cols-1 gap-4">
      <h2 className="sr-only">{t('t_cu')}</h2>
      <input className="input max-w-[300px]" type="search" aria-label={t('search_customers')} placeholder={t('search_customers')} value={q} onChange={(e) => setQ(e.target.value)} />
      {rows.length ? (
        <div className="relative overflow-x-auto">
          <table>
            <caption className="sr-only">{t('t_cu')}</caption>
            <thead><tr><th scope="col">{t('c_customer')}</th><th scope="col">{t('phone')}</th><th scope="col">{t('c_orders')}</th><th scope="col">{t('c_spent')}</th><th scope="col">{t('c_last_order')}</th></tr></thead>
            <tbody>
              {rows.map((c) => {
                const live = c.orders.filter((x) => x.status !== 'cancelled');
                const last = c.orders.map((x) => x.created_at).sort().pop();
                return (
                  <tr key={c.id} className="cursor-pointer hover:bg-sf2" onClick={() => setOpen(c.id)}>
                    <td><button type="button" className="link font-bold no-underline" onClick={(e) => { e.stopPropagation(); setOpen(c.id); }}>{c.full_name}</button>{c.is_demo && <> <span className="pill">{t('demo')}</span></>}</td>
                    <td dir="ltr" className="text-start">{c.phone}</td>
                    <td>{c.orders.length}</td>
                    <td>{jd(live.reduce((s, x) => s + Number(x.total), 0))}</td>
                    <td>{last ? dateTime(last) : '-'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : <p className="muted">{t('no_customers')}</p>}

      <Dialog open={!!customer} onClose={() => setOpen(null)} title={customer ? customer.full_name : ''} wide labelClose={t('close')}>
        {customer && <CustomerDetail c={customer} openOrder={openOrder} />}
      </Dialog>
    </div>
  );
}

function CustomerDetail({ c, openOrder }) {
  const { t, fr } = useL();
  const { data, error } = useAsync(() => {
    const who = c.user_id ? `or=(customer_id.eq.${c.id},user_id.eq.${c.user_id})` : `customer_id=eq.${c.id}`;
    return db(`addresses?select=*&${who}&order=created_at`);
  }, [c.id]);
  const sorted = [...c.orders].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  return (
    <>
      <p className="muted m-0"><span dir="ltr">{c.phone}</span>{c.email ? <> · <span dir="ltr">{c.email}</span></> : ''}</p>
      <section aria-labelledby="addr-h">
        <h3 id="addr-h" className="mb-1.5 text-xl">{t('saved_addresses')}</h3>
        {error ? <p className="msg" role="alert">{fr(error)}</p> : !data ? <p className="muted">{t('loading')}</p> : data.length === 0 ? <p className="muted">{t('no_addresses')}</p> : (
          <ul className="m-0 grid list-none gap-2 p-0">
            {data.map((a) => (
              <li key={a.id} className="rounded-md border border-ln p-2.5">
                <b>{a.label || t('address')}</b>{a.is_default && <> <span className="pill pill-hot">{t('default')}</span></>}
                <br />{a.line1}{a.area ? `, ${a.area}` : ''}
                {a.instructions && <><br /><span className="muted">{a.instructions}</span></>}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="hist2-h">
        <h3 id="hist2-h" className="mb-1.5 text-xl">{t('order_history')}</h3>
        <OrdersTable rows={sorted} onOpen={openOrder} caption={t('order_history')} />
      </section>
    </>
  );
}

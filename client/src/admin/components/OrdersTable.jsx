import { useL } from './hooks.js';
import { StatusPill } from './Status.jsx';

export default function OrdersTable({ rows, onOpen, caption }) {
  const { t, jd, dateTime } = useL();
  if (!rows.length) return <p className="muted">{t('no_orders')}</p>;
  return (
    <div className="relative overflow-x-auto">
      <table>
        <caption className="sr-only">{caption || t('t_od')}</caption>
        <thead><tr>
          <th scope="col">{t('c_order')}</th><th scope="col">{t('c_customer')}</th><th scope="col">{t('c_type')}</th>
          <th scope="col">{t('c_status')}</th><th scope="col">{t('c_total')}</th><th scope="col">{t('c_placed')}</th>
        </tr></thead>
        <tbody>
          {rows.map((x) => (
            <tr key={x.id} className="cursor-pointer hover:bg-sf2" onClick={() => onOpen(x.id)}>
              <td><button type="button" className="link font-bold no-underline" onClick={(e) => { e.stopPropagation(); onOpen(x.id); }}>{x.reference}</button></td>
              <td>{x.customer_name}</td>
              <td>{t('type_' + x.order_type)}</td>
              <td><StatusPill status={x.status} /></td>
              <td>{jd(x.total)}</td>
              <td>{dateTime(x.created_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

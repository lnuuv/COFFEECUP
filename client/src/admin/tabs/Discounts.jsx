import CrudTab from './CrudTab.jsx';

const config = {
  table: 'discount_codes', titleKey: 't_dc', addKey: 'add_discount', editKey: 'edit_discount', confirmKey: 'confirm_delete_discount',
  select: 'id,code,type,value,min_order,starts_at,expires_at,max_uses,used_count,is_active', order: 'created_at.desc',
  cols: ['c_code', 'c_discount', 'c_min_order', 'c_used', 'c_expires', 'c_status'],
  row: (x, { t, jd, dateTime }) => [
    <b dir="ltr">{x.code}</b>,
    x.type === 'percent' ? `${Number(x.value)}%` : jd(x.value),
    jd(x.min_order),
    x.used_count + (x.max_uses ? ` / ${x.max_uses}` : ''),
    x.expires_at ? dateTime(x.expires_at) : t('never'),
    x.is_active ? <span className="pill">{t('active')}</span> : <span className="pill pill-bad">{t('off')}</span>,
  ],
  fields: [
    { name: 'code', label: 'f_code', type: 'text', upper: true },
    { name: 'type', label: 'f_type', type: 'sel', options: [['percent', 'dt_percent'], ['fixed', 'dt_fixed']] },
    { name: 'value', label: 'f_value', type: 'num' },
    { name: 'min_order', label: 'f_min_order', type: 'num' },
    { name: 'expires_at', label: 'f_expires', type: 'date' },
    { name: 'max_uses', label: 'f_max_uses', type: 'int?' },
    { name: 'is_active', label: 'f_active', type: 'bool' },
  ],
};

export default function Discounts() { return <CrudTab cfg={config} />; }

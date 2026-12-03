import CrudTab from './CrudTab.jsx';
import { slugOf } from '../api.js';

const flag = (on, t) => (on ? <span className="pill">{t('active')}</span> : <span className="pill pill-bad">{t('off')}</span>);

const config = {
  table: 'categories', titleKey: 't_ct', addKey: 'add_category', editKey: 'edit_category', confirmKey: 'confirm_delete_category',
  select: 'id,slug,name_en,name_ar,sort_order,is_active', order: 'sort_order',
  cols: ['c_category', 'c_order_no', 'c_status'],
  row: (x, { t, name }, { move }) => [
    <><b>{x.name_en}</b> <span className="muted" lang="ar">{x.name_ar}</span></>,
    <span className="inline-flex items-center gap-1">{x.sort_order}
      <button type="button" className="link" aria-label={t('move_up')} onClick={(e) => { e.stopPropagation(); move(x.id, -1); }}>▲</button>
      <button type="button" className="link" aria-label={t('move_down')} onClick={(e) => { e.stopPropagation(); move(x.id, 1); }}>▼</button></span>,
    flag(x.is_active, t),
  ],
  fields: [
    { name: 'name_en', label: 'f_name_en', type: 'text' },
    { name: 'name_ar', label: 'f_name_ar', type: 'text', rtl: true },
    { name: 'sort_order', label: 'f_sort', type: 'int' },
    { name: 'is_active', label: 'f_cat_active', type: 'bool' },
  ],
  make: (row) => ({ slug: slugOf(row.name_en) }),
};

export default function Categories() { return <CrudTab cfg={config} />; }

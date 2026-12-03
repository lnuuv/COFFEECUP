import { useState } from 'react';
import { useAsync, useDebounced } from '../../shared/hooks.js';
import { Dialog } from '../../shared/ui.jsx';
import { db, imageUrl } from '../api.js';
import { useL } from '../components/hooks.js';
import { Loading, ErrorBox, Thumb } from '../components/Status.jsx';
import ProductForm from './ProductForm.jsx';
import ProductOptions from './ProductOptions.jsx';

export const invOf = (p) => (Array.isArray(p.inventory) ? p.inventory[0] : p.inventory) || {};

export default function Products({ cfg, isAdmin }) {
  const { t, name } = useL();
  const [q, setQ] = useState('');
  const dq = useDebounced(q, 200);
  // mode is { type: 'edit', id } (id null for a new product) or { type: 'opts', id }
  const [mode, setMode] = useState(null);

  const { data, error, reload } = useAsync(async () => {
    const [products, cats] = await Promise.all([
      db('products?select=id,name_en,name_ar,description_en,description_ar,base_price,is_available,sort_order,image_path,category_id,inventory(track_stock,quantity,low_stock_threshold)&order=sort_order,name_en'),
      db('categories?select=id,name_en,name_ar&order=sort_order'),
    ]);
    return { products, cats };
  }, []);

  if (!data) return error ? <ErrorBox error={error} onRetry={reload} /> : <Loading />;
  const { products, cats } = data;
  const catName = Object.fromEntries(cats.map((c) => [c.id, name(c)]));
  const term = dq.trim().toLowerCase();
  const rows = products.filter((x) => !term || `${x.name_en} ${x.name_ar}`.toLowerCase().includes(term));
  const editing = mode && mode.type === 'edit' ? (mode.id ? products.find((x) => x.id === mode.id) : {}) : null;
  const optsFor = mode && mode.type === 'opts' ? products.find((x) => x.id === mode.id) : null;
  // A native dialog fires "close" after we close it ourselves; only react if it is still the current one.
  const closeIf = (type) => () => setMode((m) => (m && m.type === type ? null : m));

  return (
    <div className="grid grid-cols-1 gap-4">
      <h2 className="sr-only">{t('t_pr')}</h2>
      <div className="flex flex-wrap gap-3">
        <input className="input max-w-[300px]" type="search" aria-label={t('search_products')} placeholder={t('search_products')} value={q} onChange={(e) => setQ(e.target.value)} />
        {isAdmin && <button type="button" className="btn" onClick={() => setMode({ type: 'edit', id: null })}>{t('add_product')}</button>}
      </div>
      {rows.length ? (
        <div className="relative overflow-x-auto">
          <table>
            <caption className="sr-only">{t('t_pr')}</caption>
            <thead><tr><th scope="col"><span className="sr-only">{t('c_image')}</span></th><th scope="col">{t('c_product')}</th><th scope="col">{t('c_category')}</th><th scope="col">{t('c_price')}</th><th scope="col">{t('c_status')}</th><th scope="col">{t('c_stock')}</th></tr></thead>
            <tbody>
              {rows.map((x) => <ProductRow key={x.id} x={x} cfg={cfg} category={catName[x.category_id]} onOpen={() => setMode({ type: 'edit', id: x.id })} />)}
            </tbody>
          </table>
        </div>
      ) : <p className="muted">{t('no_products')}</p>}

      <Dialog open={!!editing} onClose={closeIf('edit')} title={editing && editing.id ? t('edit_product') : t('new_product')} wide labelClose={t('close')}>
        {editing && (
          <ProductForm key={mode.id || 'new'} product={editing} cats={cats} cfg={cfg} isAdmin={isAdmin}
            onClose={() => setMode(null)} onSaved={() => { setMode(null); reload(); }}
            onOptions={() => setMode({ type: 'opts', id: mode.id })} />
        )}
      </Dialog>
      <Dialog open={!!optsFor} onClose={closeIf('opts')} title={t('sizes_options')} wide labelClose={t('close')}>
        {optsFor && <ProductOptions key={optsFor.id} product={optsFor} onBack={() => setMode({ type: 'edit', id: optsFor.id })} />}
      </Dialog>
    </div>
  );
}

function ProductRow({ x, cfg, category, onOpen }) {
  const { t, name, jd } = useL();
  const i = invOf(x);
  return (
    <tr className="cursor-pointer hover:bg-sf2" onClick={onOpen}>
      <td><Thumb src={imageUrl(cfg, x.image_path)} /></td>
      <td><button type="button" className="link font-bold no-underline" onClick={(e) => { e.stopPropagation(); onOpen(); }}>{name(x)}</button></td>
      <td>{category}</td>
      <td>{jd(x.base_price)}</td>
      <td>{x.is_available ? <span className="pill">{t('available')}</span> : <span className="pill pill-bad">{t('unavailable')}</span>}</td>
      <td>{i.track_stock ? <>{i.quantity}{i.quantity <= i.low_stock_threshold && <> <span className="pill pill-bad">{t('low')}</span></>}</> : <span className="muted">{t('not_tracked')}</span>}</td>
    </tr>
  );
}

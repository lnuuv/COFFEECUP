import { useEffect, useRef, useState } from 'react';
import { db, uploadImage, imageUrl, slugOf, IMAGE_TYPES, IMAGE_MAX } from '../api.js';
import { Field, Check } from '../../shared/ui.jsx';
import { useL } from '../components/hooks.js';
import { Msg } from '../components/Status.jsx';
import { invOf } from './Products.jsx';

// Staff may only change stock. Admins can change everything, including the picture.
export default function ProductForm({ product: p, cats, cfg, isAdmin, onClose, onSaved, onOptions }) {
  const { t, name, fr } = useL();
  const inv = invOf(p);
  const isNew = !p.id;
  const [f, setF] = useState(() => ({
    name_en: p.name_en || '', name_ar: p.name_ar || '', description_en: p.description_en || '', description_ar: p.description_ar || '',
    category_id: p.category_id || (cats[0] && cats[0].id) || '', base_price: p.base_price ?? '', sort_order: p.sort_order ?? 0,
    is_available: p.is_available !== false, track_stock: !!inv.track_stock, quantity: inv.quantity ?? 0, low: inv.low_stock_threshold ?? 5,
  }));
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [removeImg, setRemoveImg] = useState(false);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function pick(e) {
    const picked = e.target.files[0];
    setMsg('');
    if (!picked) return;
    if (!IMAGE_TYPES[picked.type]) { setMsg(t('e_image_type')); e.target.value = ''; return; }
    if (picked.size > IMAGE_MAX) { setMsg(t('e_image_big')); e.target.value = ''; return; }
    setFile(picked); setRemoveImg(false); setPreview(URL.createObjectURL(picked));
  }
  const clearFile = () => { setFile(null); setPreview(null); if (fileRef.current) fileRef.current.value = ''; };

  const current = preview || (removeImg ? null : imageUrl(cfg, p.image_path));

  async function save() {
    setMsg(''); setBusy(true);
    try {
      let id = p.id;
      if (isAdmin) {
        const price = parseFloat(f.base_price);
        if (!f.name_en.trim() || !f.name_ar.trim()) throw new Error('names');
        if (!f.category_id) throw new Error('category');
        if (!(price >= 0)) throw new Error('price');
        let path = removeImg ? null : p.image_path || null;
        if (file) path = await uploadImage(file);
        const row = {
          name_en: f.name_en.trim(), name_ar: f.name_ar.trim(), description_en: f.description_en.trim(), description_ar: f.description_ar.trim(),
          category_id: f.category_id, base_price: price, sort_order: parseInt(f.sort_order, 10) || 0, is_available: f.is_available, image_path: path,
        };
        if (id) { const r = await db('products?id=eq.' + id, 'PATCH', row); if (!r.length) throw new Error('row-level security'); }
        else id = (await db('products', 'POST', { ...row, slug: slugOf(row.name_en) }))[0].id;
      }
      const r = await db('inventory?product_id=eq.' + id, 'PATCH', { track_stock: f.track_stock, quantity: parseInt(f.quantity, 10) || 0, low_stock_threshold: parseInt(f.low, 10) || 0 });
      if (!r.length) throw new Error('stock');
      onSaved();
    } catch (e) { setMsg(fr(e)); }
    setBusy(false);
  }

  async function remove() {
    if (!window.confirm(t('confirm_delete_product'))) return;
    setBusy(true);
    try { await db('products?id=eq.' + p.id, 'DELETE'); onSaved(); } catch (e) { setMsg(fr(e)); }
    setBusy(false);
  }

  return (
    <>
      {isAdmin && (
        <div className="grid gap-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t('f_name_en')}><input className="input" dir="ltr" value={f.name_en} onChange={set('name_en')} /></Field>
            <Field label={t('f_name_ar')}><input className="input" dir="rtl" lang="ar" value={f.name_ar} onChange={set('name_ar')} /></Field>
            <Field label={t('f_desc_en')}><textarea className="input" dir="ltr" rows={2} value={f.description_en} onChange={set('description_en')} /></Field>
            <Field label={t('f_desc_ar')}><textarea className="input" dir="rtl" lang="ar" rows={2} value={f.description_ar} onChange={set('description_ar')} /></Field>
            <Field label={t('c_category')}>
              <select className="input" value={f.category_id} onChange={set('category_id')}>{cats.map((c) => <option key={c.id} value={c.id}>{name(c)}</option>)}</select>
            </Field>
            <Field label={t('f_price')}><input className="input" type="number" min="0" step="0.05" value={f.base_price} onChange={set('base_price')} /></Field>
            <Field label={t('f_sort')}><input className="input" type="number" value={f.sort_order} onChange={set('sort_order')} /></Field>
          </div>

          <fieldset className="grid gap-2 rounded-lg border border-ln p-3">
            <legend className="px-1 font-semibold">{t('f_image')}</legend>
            <div className="flex flex-wrap items-center gap-3">
              {current ? <img src={current} alt={t('image_preview')} width="96" height="96" className="h-24 w-24 rounded-md bg-sf2 object-cover" /> : <span className="grid h-24 w-24 place-items-center rounded-md bg-sf2 text-sm text-mu">{t('no_image')}</span>}
              <div className="grid gap-2">
                <input ref={fileRef} id="pimg" className="input" type="file" accept="image/jpeg,image/png,image/webp" aria-label={t('f_image')} onChange={pick} />
                <p className="muted m-0">{t('image_rules')}</p>
                <div className="flex flex-wrap gap-2">
                  {file && <button type="button" className="btn btn-ghost btn-sm" onClick={clearFile}>{t('undo_image')}</button>}
                  {!file && p.image_path && !removeImg && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setRemoveImg(true)}>{t('remove_image')}</button>}
                  {removeImg && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setRemoveImg(false)}>{t('undo_remove')}</button>}
                </div>
              </div>
            </div>
          </fieldset>
          <Check checked={f.is_available} onChange={set('is_available')}>{t('f_available')}</Check>
        </div>
      )}

      <fieldset className="grid gap-3 rounded-lg border border-ln p-3">
        <legend className="px-1 font-semibold">{t('c_stock')}</legend>
        <Check checked={f.track_stock} onChange={set('track_stock')}>{t('f_track')}</Check>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t('f_qty')}><input className="input" type="number" min="0" step="1" value={f.quantity} onChange={set('quantity')} /></Field>
          <Field label={t('f_low')}><input className="input" type="number" min="0" step="1" value={f.low} onChange={set('low')} /></Field>
        </div>
      </fieldset>

      <Msg>{msg}</Msg>
      <div className="flex flex-wrap items-center gap-2.5">
        <button type="button" className="btn" disabled={busy} onClick={save}>{busy ? t('saving') : t('save')}</button>
        {!isNew && isAdmin && <button type="button" className="btn btn-ghost" disabled={busy} onClick={onOptions}>{t('sizes_options')}</button>}
        {!isNew && isAdmin && <button type="button" className="btn btn-ghost" disabled={busy} onClick={remove}>{t('delete')}</button>}
        {isNew && isAdmin && <span className="muted">{t('save_first')}</span>}
        <button type="button" className="btn btn-ghost" onClick={onClose}>{t('cancel')}</button>
      </div>
    </>
  );
}

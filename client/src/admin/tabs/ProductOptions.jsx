import { useEffect, useState } from 'react';
import { db } from '../api.js';
import { Check } from '../../shared/ui.jsx';
import { useL } from '../components/hooks.js';
import { Loading, Msg } from '../components/Status.jsx';

let counter = 0;
const k = () => `n${++counter}`; // a stable key for rows that are not saved yet
const newSize = () => ({ _k: k(), name_en: '', name_ar: '', price_delta: 0, is_default: false });
const newOption = () => ({ _k: k(), name_en: '', name_ar: '', price_delta: 0, is_default: false, is_available: true });
const newGroup = () => ({ _k: k(), name_en: '', name_ar: '', selection: 'single', is_required: false, options: [] });
const patch = (list, i, p) => list.map((x, n) => (n === i ? { ...x, ...p } : x));

// Sizes and option groups (milk, extra shots, sweetness...) of one product. Admin only.
export default function ProductOptions({ product, onBack }) {
  const { t, name, fr } = useL();
  const [sizes, setSizes] = useState(null);
  const [groups, setGroups] = useState([]);
  const [gone, setGone] = useState({ v: [], g: [], o: [] }); // ids to delete when saving
  const [msg, setMsg] = useState({ text: '', ok: false });
  const [busy, setBusy] = useState(false);

  async function load() {
    const [v, g] = await Promise.all([
      db(`product_variants?select=*&product_id=eq.${product.id}&order=sort_order`),
      db(`option_groups?select=*,product_options(*)&product_id=eq.${product.id}&order=sort_order`),
    ]);
    setSizes(v.map((x) => ({ ...x, _k: x.id })));
    setGroups(g.map((x) => ({ ...x, _k: x.id, options: x.product_options.sort((a, b) => a.sort_order - b.sort_order).map((o) => ({ ...o, _k: o.id })) })));
    setGone({ v: [], g: [], o: [] });
  }
  useEffect(() => { load().catch((e) => setMsg({ text: fr(e), ok: false })); /* eslint-disable-next-line */ }, [product.id]);

  if (!sizes) return msg.text ? <Msg>{msg.text}</Msg> : <Loading />;

  const setGroup = (gi, p) => setGroups((l) => patch(l, gi, p));
  const setOption = (gi, oi, p) => setGroups((l) => l.map((g, n) => (n === gi ? { ...g, options: patch(g.options, oi, p) } : g)));

  async function save() {
    setMsg({ text: '', ok: false });
    const all = [...sizes, ...groups.flatMap((g) => g.options)];
    const twoDefaults = (l) => l.filter((x) => x.is_default).length > 1;
    const err = all.some((x) => !x.name_en.trim() || !x.name_ar.trim()) || groups.some((g) => !g.name_en.trim() || !g.name_ar.trim()) ? 'opt_names'
      : all.some((x) => Number(x.price_delta) < 0) ? 'opt_negative'
        : twoDefaults(sizes) || groups.some((g) => twoDefaults(g.options)) ? 'opt_defaults'
          : groups.some((g) => g.selection === 'multiple' && g.is_required && !g.options.some((o) => o.is_default)) ? 'opt_required_multi' : null;
    if (err) { setMsg({ text: t('e_' + err), ok: false }); return; }

    setBusy(true);
    try {
      const pid = product.id;
      const write = (table, x, row) => (x.id ? db(`${table}?id=eq.${x.id}`, 'PATCH', row) : db(table, 'POST', row));
      for (const id of gone.v) await db('product_variants?id=eq.' + id, 'DELETE');
      for (const id of gone.g) await db('option_groups?id=eq.' + id, 'DELETE');
      for (const id of gone.o) await db('product_options?id=eq.' + id, 'DELETE');
      // Clear the old defaults first, because the database allows only one default per list.
      await db(`product_variants?product_id=eq.${pid}`, 'PATCH', { is_default: false });
      const gids = groups.filter((g) => g.id).map((g) => g.id);
      if (gids.length) await db(`product_options?group_id=in.(${gids.join(',')})`, 'PATCH', { is_default: false });

      for (const [n, x] of sizes.entries()) {
        await write('product_variants', x, { product_id: pid, name_en: x.name_en.trim(), name_ar: x.name_ar.trim(), price_delta: Number(x.price_delta) || 0, is_default: x.is_default, sort_order: n + 1 });
      }
      for (const [gn, g] of groups.entries()) {
        const key = g.key || `${g.name_en.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'group'}-${Math.random().toString(36).slice(2, 5)}`;
        const r = await write('option_groups', g, { product_id: pid, key, name_en: g.name_en.trim(), name_ar: g.name_ar.trim(), selection: g.selection, is_required: g.is_required, sort_order: gn + 1 });
        const gid = g.id || r[0].id;
        for (const [n, o] of g.options.entries()) {
          await write('product_options', o, { group_id: gid, name_en: o.name_en.trim(), name_ar: o.name_ar.trim(), price_delta: Number(o.price_delta) || 0, is_default: o.is_default, is_available: o.is_available, sort_order: n + 1 });
        }
      }
      await load();
      setMsg({ text: t('saved'), ok: true });
    } catch (e) { setMsg({ text: fr(e), ok: false }); }
    setBusy(false);
  }

  const price = (value, onChange, label) => (
    <input className="input w-24" type="number" min="0" step="0.05" aria-label={label} title={t('extra_price')} placeholder="+ JD" value={value} onChange={onChange} />
  );

  return (
    <>
      <p className="muted m-0">{name(product)}. {t('opts_help')}</p>

      <section aria-labelledby="sizes-h" className="grid gap-2">
        <h3 id="sizes-h" className="m-0 text-xl">{t('sizes')}</h3>
        {sizes.length === 0 && <p className="muted m-0">{t('no_sizes')}</p>}
        {sizes.map((x, i) => (
          <div key={x._k} className="flex flex-wrap items-center gap-2">
            <input className="input min-w-[140px] flex-1" dir="ltr" aria-label={t('f_name_en')} placeholder={t('f_name_en')} value={x.name_en} onChange={(e) => setSizes((l) => patch(l, i, { name_en: e.target.value }))} />
            <input className="input min-w-[140px] flex-1" dir="rtl" lang="ar" aria-label={t('f_name_ar')} placeholder={t('f_name_ar')} value={x.name_ar} onChange={(e) => setSizes((l) => patch(l, i, { name_ar: e.target.value }))} />
            {price(x.price_delta, (e) => setSizes((l) => patch(l, i, { price_delta: e.target.value })), t('extra_price'))}
            <Check checked={x.is_default} onChange={(e) => setSizes((l) => patch(l, i, { is_default: e.target.checked }))}>{t('default')}</Check>
            <button type="button" className="link" onClick={() => { if (x.id) setGone((s) => ({ ...s, v: [...s.v, x.id] })); setSizes((l) => l.filter((_, n) => n !== i)); }}>{t('remove')}</button>
          </div>
        ))}
        <div><button type="button" className="btn btn-ghost" onClick={() => setSizes((l) => [...l, newSize()])}>{t('add_size')}</button></div>
      </section>

      <section aria-labelledby="groups-h" className="grid gap-3">
        <h3 id="groups-h" className="m-0 text-xl">{t('option_groups')}</h3>
        {groups.length === 0 && <p className="muted m-0">{t('no_groups')}</p>}
        {groups.map((g, gi) => (
          <div key={g._k} className="grid gap-2 rounded-lg border border-ln p-3">
            <div className="flex flex-wrap items-center gap-2">
              <input className="input min-w-[140px] flex-1" dir="ltr" aria-label={t('group_en')} placeholder={t('group_en')} value={g.name_en} onChange={(e) => setGroup(gi, { name_en: e.target.value })} />
              <input className="input min-w-[140px] flex-1" dir="rtl" lang="ar" aria-label={t('group_ar')} placeholder={t('group_ar')} value={g.name_ar} onChange={(e) => setGroup(gi, { name_ar: e.target.value })} />
              <select className="input w-auto" aria-label={t('selection')} value={g.selection} onChange={(e) => setGroup(gi, { selection: e.target.value })}>
                <option value="single">{t('pick_one')}</option><option value="multiple">{t('pick_several')}</option>
              </select>
              <Check checked={g.is_required} onChange={(e) => setGroup(gi, { is_required: e.target.checked })}>{t('required')}</Check>
              <button type="button" className="link" onClick={() => { if (g.id) setGone((s) => ({ ...s, g: [...s.g, g.id] })); setGroups((l) => l.filter((_, n) => n !== gi)); }}>{t('remove_group')}</button>
            </div>
            {g.options.map((o, oi) => (
              <div key={o._k} className="flex flex-wrap items-center gap-2 ps-4">
                <input className="input min-w-[140px] flex-1" dir="ltr" aria-label={t('opt_en')} placeholder={t('opt_en')} value={o.name_en} onChange={(e) => setOption(gi, oi, { name_en: e.target.value })} />
                <input className="input min-w-[140px] flex-1" dir="rtl" lang="ar" aria-label={t('opt_ar')} placeholder={t('opt_ar')} value={o.name_ar} onChange={(e) => setOption(gi, oi, { name_ar: e.target.value })} />
                {price(o.price_delta, (e) => setOption(gi, oi, { price_delta: e.target.value }), t('extra_price'))}
                <Check checked={o.is_default} onChange={(e) => setOption(gi, oi, { is_default: e.target.checked })}>{t('default')}</Check>
                <Check checked={o.is_available} onChange={(e) => setOption(gi, oi, { is_available: e.target.checked })}>{t('on')}</Check>
                <button type="button" className="link" onClick={() => { if (o.id) setGone((s) => ({ ...s, o: [...s.o, o.id] })); setGroups((l) => l.map((x, n) => (n === gi ? { ...x, options: x.options.filter((_, m) => m !== oi) } : x))); }}>{t('remove')}</button>
              </div>
            ))}
            <div><button type="button" className="btn btn-ghost btn-sm" onClick={() => setGroups((l) => l.map((x, n) => (n === gi ? { ...x, options: [...x.options, newOption()] } : x)))}>{t('add_option')}</button></div>
          </div>
        ))}
        <div><button type="button" className="btn btn-ghost" onClick={() => setGroups((l) => [...l, newGroup()])}>{t('add_group')}</button></div>
      </section>

      <Msg ok={msg.ok}>{msg.text}</Msg>
      <div className="flex flex-wrap gap-2.5">
        <button type="button" className="btn" disabled={busy} onClick={save}>{busy ? t('saving') : t('save_sizes')}</button>
        <button type="button" className="btn btn-ghost" onClick={onBack}>{t('back_to_product')}</button>
      </div>
    </>
  );
}

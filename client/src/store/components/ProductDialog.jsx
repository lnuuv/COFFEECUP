import { useState } from 'react';
import { Dialog } from '../../shared/ui.jsx';
import { useLang } from '../strings.js';
import { unitPrice } from '../lib/pricing.js';

function Group({ name, title, list, withNone, multi, value, onChange }) {
  const { t, pick, money } = useLang();
  const options = (withNone ? [{ id: '', n: [t('noOpt'), t('noOpt')], d: 0 }] : []).concat(list);
  return (
    <fieldset className="m-0 border-0 p-0">
      <legend className="mb-1.5 p-0 font-semibold">{title}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((v) => {
          const checked = multi ? (value || []).includes(v.id) : v.id === value;
          return (
            <label key={v.id || 'none'} className={`relative cursor-pointer rounded-md border px-3 py-1.5 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-cb ${checked ? 'border-cb bg-cb text-ink' : 'border-ln'}`}>
              <input
                type={multi ? 'checkbox' : 'radio'} name={name} value={v.id} checked={checked} className="pointer-events-none absolute opacity-0"
                onChange={(e) => onChange(multi ? (e.target.checked ? [...(value || []), v.id] : (value || []).filter((x) => x !== v.id)) : v.id)}
              />
              <span>{pick(v.n)}{v.d ? ` +${money(v.d)}` : ''}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

const initial = (p) => {
  const o = {};
  if (p.sz.length) o.size = (p.sz.find((v) => v.def) || p.sz[0]).id;
  p.gr.forEach((g) => { o[g.k] = g.multi ? g.o.filter((x) => x.def).map((x) => x.id) : ((g.o.find((x) => x.def) || (g.req && g.o[0])) || {}).id || ''; });
  return o;
};

function Body({ product: p, onAdd }) {
  const { t, pick, money } = useLang();
  const [sel, setSel] = useState(() => initial(p));
  const [qty, setQty] = useState(1);
  return (
    <>
      <p className="m-0 text-mu">{pick(p.d)}</p>
      {p.sz.length > 0 && <Group name="size" title={t('size')} list={p.sz} value={sel.size} onChange={(v) => setSel({ ...sel, size: v })} />}
      {p.gr.map((g) => (
        <Group key={g.k} name={g.k} title={pick(g.n)} list={g.o} withNone={!g.req && !g.multi} multi={g.multi} value={sel[g.k]} onChange={(v) => setSel({ ...sel, [g.k]: v })} />
      ))}
      <div className="flex items-center justify-between gap-2.5">
        <div className="inline-flex items-center rounded-md border border-ln">
          <button type="button" className="h-9 w-9 text-xl" aria-label={t('decrease')} onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
          <b className="min-w-8 text-center" aria-live="polite">{qty}</b>
          <button type="button" className="h-9 w-9 text-xl" aria-label={t('increase')} onClick={() => setQty(Math.min(20, qty + 1))}>+</button>
        </div>
        <button type="button" className="btn" onClick={() => onAdd(sel, qty)}>{t('add')} · {money(unitPrice(p, sel) * qty)}</button>
      </div>
    </>
  );
}

export default function ProductDialog({ product, onClose, onAdd }) {
  const { pick, t } = useLang();
  return (
    <Dialog open={!!product} onClose={onClose} title={product ? pick(product.n) : ''} labelClose={t('close')}>
      {product && <Body key={product.id} product={product} onAdd={(sel, qty) => { onAdd(product, sel, qty); onClose(); }} />}
    </Dialog>
  );
}

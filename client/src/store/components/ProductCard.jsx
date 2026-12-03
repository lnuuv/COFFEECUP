import ProductImage from './ProductImage.jsx';
import { useLang } from '../strings.js';

export default function ProductCard({ product: p, onOpen, showDescription = true }) {
  const { t, pick, money } = useLang();
  return (
    <article className="card group">
      <ProductImage product={p} />
      <div className="flex flex-1 flex-col gap-1.5 p-3.5">
        <h3 className="m-0 text-[1.35rem]">{pick(p.n)}</h3>
        {showDescription && <p className="m-0 flex-1 text-[.92rem] text-mu">{pick(p.d)}</p>}
        <div className="mt-auto flex items-center justify-between gap-2.5">
          <span className="font-semibold">{t('from')} {money(p.p)}</span>
          {p.ok
            ? <button type="button" className="btn" onClick={() => onOpen(p.id)}>{t(p.sz.length || p.gr.length ? 'cust' : 'addS')}<span className="sr-only"> — {pick(p.n)}</span></button>
            : <span className="font-semibold text-mu">{t('sold')}</span>}
        </div>
      </div>
    </article>
  );
}

import { useMemo } from 'react';
import ProductCard from './ProductCard.jsx';
import { useLang } from '../strings.js';

export function Skeletons({ n }) {
  return Array.from({ length: n }, (_, i) => <div key={i} className="skeleton" />);
}

const Grid = ({ children, ...p }) => <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4" {...p}>{children}</div>;

export function Featured({ products, loading, failed, onOpen }) {
  const { t } = useLang();
  const list = products.filter((p) => p.ok).slice(0, 3);
  return (
    <section id="featured" className="wrap py-10" aria-labelledby="feat-h">
      <div className="mb-4 flex items-center justify-between gap-4 max-[420px]:flex-col max-[420px]:items-start">
        <h2 id="feat-h" className="m-0">{t('featured')}</h2>
        <a className="btn btn-ghost whitespace-nowrap" href="#menu">{t('viewMenu')}</a>
      </div>
      <Grid aria-busy={loading}>
        {loading ? <Skeletons n={3} /> : failed ? <p>{t('loadErr')}</p> : list.map((p) => <ProductCard key={p.id} product={p} onOpen={onOpen} />)}
      </Grid>
    </section>
  );
}

// Best sellers and special offers: small sections that only appear when they have something to show.
export function Shelf({ id, title, products, onOpen }) {
  if (!products.length) return null;
  return (
    <section id={id} className="wrap py-10" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`}>{title}</h2>
      <Grid>{products.map((p) => <ProductCard key={p.id} product={p} onOpen={onOpen} showDescription={id === 'promo'} />)}</Grid>
    </section>
  );
}

export function MenuSection({ products, categories, category, setCategory, query, setQuery, loading, error, onRetry, onOpen }) {
  const { t, pick } = useLang();
  const q = query.trim().toLowerCase();
  const list = useMemo(
    () => products.filter((p) => (category === 'all' || p.c === category) && (!q || (p.n[0] + p.n[1] + p.d[0] + p.d[1]).toLowerCase().includes(q))),
    [products, category, q],
  );
  return (
    <section id="menu" className="wrap py-10" aria-labelledby="menu-h">
      <h2 id="menu-h">{t('menu')}</h2>
      <div className="mb-5 flex flex-wrap gap-3">
        <input type="search" className="input max-w-xs" placeholder={t('ph')} aria-label={t('ph')} value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="flex basis-full gap-2 overflow-x-auto pb-1" role="group" aria-label={t('catT')}>
          {[{ slug: 'all', n: [t('all'), t('all')] }, ...categories].map((c) => (
            <button key={c.slug} type="button" className="chip" aria-pressed={c.slug === category} onClick={() => setCategory(c.slug)}>{pick(c.n)}</button>
          ))}
        </div>
      </div>
      <Grid aria-busy={loading} aria-live="polite">
        {loading ? <Skeletons n={8} /> : error ? (
          <div><p>{t('loadErr')}</p><p className="muted break-words" dir="ltr">{error}</p><button type="button" className="btn" onClick={onRetry}>{t('retry')}</button></div>
        ) : list.length ? list.map((p) => <ProductCard key={p.id} product={p} onOpen={onOpen} />) : <p>{t('none')}</p>}
      </Grid>
    </section>
  );
}

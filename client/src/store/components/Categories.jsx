import { useLang } from '../strings.js';
import { productPhoto } from '../lib/images.js';

// One card per category with a picture taken from one of its products. Choosing one filters the menu below.
export default function Categories({ categories, products, onPick }) {
  const { t, pick } = useLang();
  const cards = categories.map((c) => {
    const list = products.filter((p) => p.c === c.slug);
    const sample = list.find((p) => p.ok) || list[0];
    return { ...c, count: list.length, sample };
  }).filter((c) => c.count > 0);
  if (!cards.length) return null;
  return (
    <section id="categories" className="wrap py-10" aria-labelledby="cat-h">
      <h2 id="cat-h">{t('catT')}</h2>
      <ul className="m-0 grid list-none grid-cols-2 gap-4 p-0 md:grid-cols-4">
        {cards.map((c) => (
          <li key={c.slug}>
            <a
              href="#menu" onClick={() => onPick(c.slug)}
              className="group relative block aspect-[4/3] overflow-hidden rounded-lg border border-ln bg-sf2 no-underline hover:border-cb"
            >
              {c.sample && <img src={productPhoto(c.sample)} alt="" loading="lazy" width="400" height="300" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />}
              <span className="absolute inset-x-0 bottom-0 grid gap-0.5 bg-gradient-to-t from-black/85 to-transparent p-3 pt-10 text-white">
                <span className="font-head text-2xl font-bold leading-none">{pick(c.n)}</span>
                <span className="text-sm text-white/85">{c.count === 1 ? t('catItem1') : t('catItems', { n: c.count })}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

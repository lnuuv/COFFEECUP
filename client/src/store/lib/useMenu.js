import { useCallback, useEffect, useState } from 'react';
import { pub } from '../api.js';
import { getConfig } from '../../shared/config.js';
import { fils } from '../../shared/format.js';

const bySort = (a, b) => a.sort_order - b.sort_order;
const SELECT = 'products?select=id,name_en,name_ar,description_en,description_ar,image_path,base_price,is_available,sort_order,categories(slug),product_variants(id,name_en,name_ar,price_delta,is_default,sort_order),option_groups(id,name_en,name_ar,selection,is_required,sort_order,product_options(id,name_en,name_ar,price_delta,is_default,is_available,sort_order))&order=sort_order';

// Menu, categories and public settings. Refreshes when the tab regains focus and every minute.
export function useMenu() {
  const [state, setState] = useState({ products: [], categories: [], cfg: {}, loading: true, error: '' });

  const load = useCallback(async () => {
    try {
      const [cats, prods, settings, conf] = await Promise.all([
        pub('categories?select=slug,name_en,name_ar,sort_order&order=sort_order'), pub(SELECT), pub('store_settings?select=key,value'),
        getConfig().catch(() => ({})),
      ]);
      const base = conf.url || '';
      const products = prods.map((r) => ({
        id: r.id, c: r.categories.slug, n: [r.name_en, r.name_ar], d: [r.description_en, r.description_ar],
        img: r.image_path && base ? `${base}/storage/v1/object/public/product-images/${encodeURI(r.image_path)}` : null,
        p: fils(r.base_price), ok: r.is_available,
        sz: r.product_variants.sort(bySort).map((v) => ({ id: v.id, n: [v.name_en, v.name_ar], d: fils(v.price_delta), def: v.is_default })),
        gr: r.option_groups.sort(bySort).map((g) => ({
          k: g.id, n: [g.name_en, g.name_ar], req: g.is_required, multi: g.selection === 'multiple',
          o: g.product_options.filter((o) => o.is_available).sort(bySort).map((o) => ({ id: o.id, n: [o.name_en, o.name_ar], d: fils(o.price_delta), def: o.is_default })),
        })).filter((g) => g.o.length),
      }));
      const cfg = Object.fromEntries(settings.map((x) => [x.key, x.value]));
      setState({ products, categories: cats.map((x) => ({ slug: x.slug, n: [x.name_en, x.name_ar] })), cfg, loading: false, error: '' });
    } catch (e) {
      setState((s) => (s.products.length ? s : { ...s, loading: false, error: e.message }));
    }
  }, []);

  useEffect(() => {
    load();
    const onFocus = () => load();
    const id = setInterval(() => { if (!document.hidden) load(); }, 60_000);
    window.addEventListener('focus', onFocus);
    return () => { clearInterval(id); window.removeEventListener('focus', onFocus); };
  }, [load]);

  return { ...state, reload: load };
}

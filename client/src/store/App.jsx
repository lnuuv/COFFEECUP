import { useEffect, useMemo, useState } from 'react';
import { Dialog } from '../shared/ui.jsx';
import { useSession } from '../shared/session.js';
import { useLang } from './strings.js';
import { session, pub, srv } from './api.js';
import { useMenu } from './lib/useMenu.js';
import { useCart } from './lib/useCart.js';
import Header from './components/Header.jsx';
import Hero from './components/Hero.jsx';
import Categories from './components/Categories.jsx';
import { Featured, MenuSection, Shelf } from './components/Menu.jsx';
import ProductDialog from './components/ProductDialog.jsx';
import CartDrawer from './components/CartDrawer.jsx';
import Track from './components/Track.jsx';
import Newsletter from './components/Newsletter.jsx';
import About from './components/About.jsx';
import Footer from './components/Footer.jsx';
import AccountDialog from './components/AccountDialog.jsx';
import Unsubscribe from './components/Unsubscribe.jsx';

// Search engines read this: the shop's name, phone, address and hours, taken from the dashboard Settings.
function useSeo(cfg, t, lang) {
  useEffect(() => {
    document.title = t('doc_title');
    const m = document.querySelector('meta[name="description"]');
    if (m) m.setAttribute('content', t('doc_desc'));
  }, [lang, t]);
  useEffect(() => {
    const c = cfg.contact || {}, h = (cfg.hours || {}).daily || {};
    const data = {
      '@context': 'https://schema.org', '@type': 'CafeOrCoffeeShop', name: (cfg.brand || {}).name || 'COFFEECUP',
      image: `${location.origin}/brand/coffeecup-logo.png`, url: location.origin,
      ...(c.phone ? { telephone: c.phone } : {}), ...(c.address ? { address: c.address } : {}),
      ...(h.open && h.close ? { openingHours: `Mo-Su ${h.open}-${h.close}` } : {}), servesCuisine: 'Coffee',
    };
    let el = document.getElementById('ld-json');
    if (!el) { el = document.createElement('script'); el.id = 'ld-json'; el.type = 'application/ld+json'; document.head.appendChild(el); }
    el.textContent = JSON.stringify(data);
  }, [cfg]);
}

export default function App() {
  if (location.pathname === '/unsubscribe') return <Unsubscribe />;
  return <Shop />;
}

function Shop() {
  const { t, lang, pick } = useLang();
  const sess = useSession(session);
  const menu = useMenu();
  const cart = useCart(menu.products);
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [acctOpen, setAcctOpen] = useState(false);
  const [recovery, setRecovery] = useState(null);
  const [payments, setPayments] = useState({ configured: false, provider: null });
  const [bestIds, setBestIds] = useState([]);
  const [placed, setPlaced] = useState(null);
  const [trackReq, setTrackReq] = useState(null);
  const [banner, setBanner] = useState('');

  useSeo(menu.cfg, t, lang);
  useEffect(() => { srv('/api/payments/status').then(setPayments).catch(() => {}); }, []);
  useEffect(() => { pub('rpc/best_sellers', { p_limit: 4 }).then((r) => setBestIds(r.map((x) => x.product_id))).catch(() => {}); }, []);

  // Back from the payment page, or from a password-reset email.
  useEffect(() => {
    const u = new URLSearchParams(location.search), pr = u.get('pay');
    if (pr === 'paid' || pr === 'failed') {
      setBanner(t(pr === 'paid' ? 'payOk' : 'payBad')); history.replaceState(null, '', location.pathname);
      setTimeout(() => document.getElementById('track')?.scrollIntoView(), 500);
    }
    const h = new URLSearchParams(location.hash.slice(1));
    if (h.get('type') === 'recovery' && h.get('access_token')) {
      setRecovery(h.get('access_token')); history.replaceState(null, '', location.pathname); setAcctOpen(true);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const { products, cfg } = menu;
  const byId = useMemo(() => Object.fromEntries(products.map((p) => [p.id, p])), [products]);
  const product = openId ? byId[openId] : null;
  const paused = (cfg.orders || {}).accepting === false;
  const pausedText = paused ? pick([(cfg.orders || {}).paused_message_en, (cfg.orders || {}).paused_message_ar]) : '';
  const paymentsOnline = { on: !!(payments.configured && (cfg.payment || {}).online_enabled), test: payments.provider === 'test' };

  const onPlaced = (r) => {
    setTrackReq({ ref: r.reference, phone: r.phone, n: Date.now() });
    if (r.online && r.payUrl) { try { sessionStorage.setItem('cc_t', JSON.stringify([r.reference, r.phone])); } catch { /* ignore */ } location.href = r.payUrl; return; }
    if (r.online) setBanner(`${t('payFail')} ${r.reference}`);
    else setPlaced(r);
    document.getElementById('track')?.scrollIntoView();
  };

  return (
    <>
      <Header count={cart.count} onCart={() => setCartOpen(true)} onAccount={() => setAcctOpen(true)} accountLabel={sess ? sess.email.split('@')[0] : t('acct')} />
      {paused && (
        <div role="status" className="border-b border-cu bg-sf2 px-5 py-2.5 text-center font-semibold text-cu">
          {t('paused')} {pausedText || t('pausedMore')}
        </div>
      )}
      <main id="top">
        <Hero paused={paused} />
        <Featured products={products} loading={menu.loading} failed={!!menu.error} onOpen={setOpenId} />
        <Shelf id="best" title={t('bsT')} products={bestIds.map((id) => byId[id]).filter((p) => p && p.ok)} onOpen={setOpenId} />
        <Shelf id="promo" title={t('prT')} products={products.filter((p) => p.c === 'offers' && p.ok)} onOpen={setOpenId} />
        <Categories categories={menu.categories} products={products} onPick={(slug) => { setCategory(slug); setQuery(''); }} />
        <MenuSection products={products} categories={menu.categories} category={category} setCategory={setCategory} query={query} setQuery={setQuery}
          loading={menu.loading} error={menu.error} onRetry={menu.reload} onOpen={setOpenId} />
        <About story={cfg.story} />
        <Track request={trackReq} banner={banner} />
        <Newsletter />
      </main>
      <Footer cfg={cfg} />

      <ProductDialog product={product} onClose={() => setOpenId(null)} onAdd={cart.add} />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} cart={cart} products={products} cfg={cfg} paymentsOnline={paymentsOnline} paused={paused} onPlaced={onPlaced} />
      <AccountDialog open={acctOpen} onClose={() => setAcctOpen(false)} recoveryToken={recovery} onRecovered={() => setRecovery(null)} />
      <Dialog open={!!placed} onClose={() => setPlaced(null)} title={t('okT')} labelClose={t('close')}>
        {placed && (
          <>
            <p className="m-0">{t('ok')} <b>{placed.reference}</b></p>
            {placed.prep > 0 && <p className="m-0">{t('prep', { n: placed.prep })}</p>}
            <p className="muted m-0">{t('keep')}</p>
            <button type="button" className="btn" onClick={() => { setPlaced(null); document.getElementById('track')?.scrollIntoView(); }}>{t('tGo')}</button>
          </>
        )}
      </Dialog>
    </>
  );
}

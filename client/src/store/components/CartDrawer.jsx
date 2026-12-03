import { useEffect, useState } from 'react';
import { Dialog } from '../../shared/ui.jsx';
import { fils } from '../../shared/format.js';
import { useLang } from '../strings.js';
import { callFn } from '../api.js';
import { linePrice, optionSummary } from '../lib/pricing.js';
import ProductImage from './ProductImage.jsx';
import Checkout from './Checkout.jsx';

function Lines({ cart, products }) {
  const { t, pick, money } = useLang();
  if (!cart.items.length) return <p>{t('empty')}</p>;
  return (
    <div>
      {cart.items.map((i) => {
        const p = products.find((x) => x.id === i.id);
        if (!p) return null;
        return (
          <div key={i.k} className="grid grid-cols-[56px_1fr_auto] gap-3 border-b border-ln py-3">
            <ProductImage product={p} small eager />
            <div>
              <b>{pick(p.n)}</b>
              <div className="muted">{optionSummary(p, i.o, pick)}</div>
              <div className="inline-flex items-center rounded-md border border-ln">
                <button type="button" className="h-8 w-8 text-xl" aria-label={`${t('decrease')}: ${pick(p.n)}`} onClick={() => cart.change(i.k, -1)}>−</button>
                <b className="min-w-7 text-center">{i.q}</b>
                <button type="button" className="h-8 w-8 text-xl" aria-label={`${t('increase')}: ${pick(p.n)}`} onClick={() => cart.change(i.k, 1)}>+</button>
              </div>
              <button type="button" className="link" onClick={() => cart.remove(i.k)}>{t('rm')}</button>
            </div>
            <b>{money(linePrice(p, i))}</b>
          </div>
        );
      })}
    </div>
  );
}

export default function CartDrawer({ open, onClose, cart, products, cfg, paymentsOnline, paused, onPlaced }) {
  const { t, money } = useLang();
  const [step, setStep] = useState('cart');
  const [code, setCode] = useState('');
  const [applied, setApplied] = useState(null); // { code, amount in fils }
  const [codeMsg, setCodeMsg] = useState('');

  useEffect(() => { if (open) setStep('cart'); }, [open]);
  // The discount is only a preview and depends on the cart, so it is recalculated from scratch when the cart changes.
  useEffect(() => { setApplied(null); setCodeMsg(''); }, [cart.subtotal]);

  const applyCode = async () => {
    setApplied(null); setCodeMsg('');
    if (!code.trim()) return;
    try {
      const r = await callFn('discount_for', { p_code: code.trim(), p_subtotal: cart.subtotal / 1000 });
      setApplied({ code: code.trim(), amount: fils(r[0].amount) });
    } catch (e) { setCodeMsg(t(e.message === 'discount_min_order' ? 'discMin' : 'noDisc')); }
  };
  const discount = applied ? applied.amount : 0;

  return (
    <Dialog open={open} onClose={onClose} drawer title={t('cart')} labelClose={t('close')}>
      {paused && <p role="status" className="msg rounded-md border border-cu p-3">{t('paused')}</p>}
      {step === 'cart' ? (
        <div>
          <Lines cart={cart} products={products} />
          <div className="mt-3.5 flex items-center justify-between gap-2.5">
            <input className="input" dir="ltr" autoComplete="off" placeholder={t('dc')} aria-label={t('dc')} value={code} onChange={(e) => setCode(e.target.value)} />
            <button type="button" className="btn btn-ghost" onClick={applyCode}>{t('apply')}</button>
          </div>
          <p className="muted mt-1.5" role="status">{codeMsg}</p>
          {discount > 0 && <div className="mt-2.5 flex justify-between text-mu"><span>{t('disc')}</span><span>− {money(discount)}</span></div>}
          <div className="my-2.5 mb-3.5 flex justify-between"><b>{t('total')}</b><b>{money(Math.max(cart.subtotal - discount, 0))}</b></div>
          <button type="button" className="btn w-full" disabled={!cart.items.length || paused} onClick={() => setStep('form')}>{t('co')}</button>
        </div>
      ) : (
        <Checkout
          cart={cart} products={products} cfg={cfg} paymentsOnline={paymentsOnline} discountCode={applied ? applied.code : null}
          onBack={() => setStep('cart')} onPlaced={(r) => { onClose(); onPlaced(r); }} onMenuStale={() => {}}
        />
      )}
    </Dialog>
  );
}

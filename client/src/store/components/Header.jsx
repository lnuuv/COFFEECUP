import { useLang } from '../strings.js';

export default function Header({ count, onCart, onAccount, accountLabel }) {
  const { t, toggle, ar } = useLang();
  return (
    <header className="sticky z-20 border-b border-ln bg-bg" style={{ top: 'env(safe-area-inset-top, 0px)' }}>
      <a href="#menu" className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-50 focus:rounded focus:bg-cb focus:px-3 focus:py-2 focus:text-ink">{t('skip')}</a>
      <div className="wrap flex flex-wrap items-center gap-2 py-2.5 sm:gap-4 sm:py-3">
        <a href="#top" aria-label="COFFEECUP" className="flex flex-none items-center">
          <img src="/brand/coffeecup-wordmark.png" alt="" width="135" height="45" className="h-[35px] w-[104px] object-contain sm:h-[45px] sm:w-[135px]" />
        </a>
        <nav aria-label="Main" className="ms-auto flex flex-wrap items-center justify-end gap-2 sm:gap-3.5">
          <a href="#menu" className="hidden font-medium text-tx no-underline sm:inline">{t('nMenu')}</a>
          <a href="#about" className="hidden font-medium text-tx no-underline sm:inline">{t('nAbout')}</a>
          <a href="#track" className="hidden font-medium text-tx no-underline sm:inline">{t('nTrack')}</a>
          <button type="button" className="btn btn-ghost max-w-[6rem] truncate px-3 py-2 sm:max-w-none" onClick={onAccount}>{accountLabel}</button>
          <button type="button" className="btn btn-ghost px-3 py-2" onClick={toggle} aria-label={t('lang_label')} lang={ar ? 'en' : 'ar'}>{ar ? 'EN' : 'ع'}</button>
          <button type="button" className="btn px-3 py-2" onClick={onCart}>{t('cart')}
            <b aria-live="polite" className="inline-grid h-6 min-w-6 place-items-center rounded-full bg-ink px-1 text-sm text-[#F2E9DC]">{count}</b>
          </button>
        </nav>
      </div>
    </header>
  );
}

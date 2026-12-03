import { useL } from './hooks.js';
import LangToggle from './LangToggle.jsx';

export default function Header({ tabs, tab, onTab, onSignOut, paused }) {
  const { t } = useL();
  return (
    <header className="sticky top-[env(safe-area-inset-top,0px)] z-20 border-b border-ln bg-bg">
      <div className="wrap flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
        <span className="font-head text-2xl font-bold tracking-wider" dir="ltr">COFFEE<b className="text-cu">CUP</b><small className="ms-1.5 font-body text-sm font-medium tracking-normal text-mu">{t('admin')}</small></span>
        <div className="ms-auto flex items-center gap-2">
          <LangToggle />
          <button type="button" className="btn btn-ghost btn-sm" onClick={onSignOut}>{t('signout')}</button>
        </div>
        <nav aria-label={t('sections')} className="flex w-full gap-2 overflow-x-auto pb-1">
          {tabs.map((x) => (
            <button key={x.id} type="button" className="chip" aria-pressed={x.id === tab} onClick={() => onTab(x.id)}>{t(x.key)}</button>
          ))}
        </nav>
      </div>
      {paused && (
        <div role="alert" className="bg-cb px-5 py-2 text-center font-semibold text-ink">
          {t('paused_banner')}
        </div>
      )}
    </header>
  );
}

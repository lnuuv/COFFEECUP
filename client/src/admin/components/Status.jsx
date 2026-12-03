import { useL } from './hooks.js';

export const Loading = () => { const { t } = useL(); return <p className="muted" role="status">{t('loading')}</p>; };

export function ErrorBox({ error, onRetry }) {
  const { t, fr } = useL();
  return (
    <div role="alert" className="grid gap-2">
      <p className="msg">{t('could_not_load')} {fr(error)}</p>
      {onRetry && <div><button type="button" className="btn btn-ghost" onClick={onRetry}>{t('retry')}</button></div>}
    </div>
  );
}

// A message line that screen readers announce. Always rendered, so the announcement works the first time.
export const Msg = ({ children, ok }) => (
  <p role="status" aria-live="polite" className={ok ? 'm-0 font-semibold text-tx' : 'msg'}>{children}</p>
);

export const StatusPill = ({ status }) => {
  const { t } = useL();
  const cls = status === 'new' ? 'pill pill-hot' : status === 'cancelled' ? 'pill pill-bad' : 'pill';
  return <span className={cls}>{t('st_' + status)}</span>;
};

export const Thumb = ({ src }) => (src
  ? <img src={src} alt="" width="48" height="48" loading="lazy" className="h-12 w-12 flex-none rounded-md bg-sf2 object-cover" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
  : <span aria-hidden="true" className="grid h-12 w-12 flex-none place-items-center rounded-md bg-sf2 text-cu">
    <svg viewBox="0 0 64 64" className="h-6 w-6"><path fill="currentColor" d="M10 26h36v12a14 14 0 0 1-14 14h-8a14 14 0 0 1-14-14z" /><path fill="none" stroke="currentColor" strokeWidth="4" d="M46 30h3a6 6 0 0 1 0 12h-5" /></svg>
  </span>);

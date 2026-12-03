import { useL } from './hooks.js';

export default function LangToggle() {
  const { ar, toggle, t } = useL();
  return <button type="button" className="btn btn-ghost btn-sm" onClick={toggle} aria-label={t('lang_switch')} lang={ar ? 'en' : 'ar'}>{ar ? 'EN' : 'ع'}</button>;
}

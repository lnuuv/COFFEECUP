import { useLang } from '../strings.js';

// Store details come from the dashboard Settings page. React escapes all of it, so it can only ever show as text.
export default function Footer({ cfg }) {
  const { t } = useLang();
  const b = cfg.brand || {}, c = cfg.contact || {}, h = (cfg.hours || {}).daily || {};
  const parts = [
    c.address && <span key="a">{c.address}</span>,
    c.phone && <a key="p" href={`tel:${c.phone}`} dir="ltr" className="text-tx">{c.phone}</a>,
    c.email && <a key="e" href={`mailto:${c.email}`} className="text-tx">{c.email}</a>,
    h.open && h.close && <span key="h">{t('openDaily')} <bdi>{h.open}–{h.close}</bdi></span>,
  ].filter(Boolean);
  return (
    <footer className="border-t border-ln px-5 py-7 text-center text-sm text-mu">
      {b.name && <b className="text-tx">{b.name}</b>}
      {parts.length > 0 && <div className="mt-1 flex flex-wrap justify-center gap-x-2">{parts.map((p, i) => <span key={i}>{i > 0 && '· '}{p}</span>)}</div>}
      <div className="mt-2">{t('foot')}</div>
    </footer>
  );
}

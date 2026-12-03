import { useState } from 'react';
import { useLang } from '../strings.js';
import { pub } from '../api.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The link in a newsletter email opens here. A button must be pressed, so email scanners that open links cannot unsubscribe anyone.
export default function Unsubscribe() {
  const { t, toggle, ar } = useLang();
  const token = new URLSearchParams(location.search).get('t') || '';
  const [state, setState] = useState('ask');
  const go = async () => {
    try { setState((await pub('rpc/unsubscribe_newsletter', { p_token: token })) ? 'done' : 'used'); } catch { setState('used'); }
  };
  return (
    <main className="wrap grid max-w-lg gap-4 py-16" id="top">
      <div className="flex items-center justify-between">
        <a href="/"><img src="/brand/coffeecup-wordmark.png" alt="COFFEECUP" width="135" height="45" className="h-[45px] w-[135px] object-contain" /></a>
        <button type="button" className="btn btn-ghost px-3 py-2" onClick={toggle} aria-label={t('lang_label')}>{ar ? 'EN' : 'ع'}</button>
      </div>
      <h1 className="m-0 text-5xl uppercase">{t('unT')}</h1>
      {!UUID.test(token) || state === 'used' ? <p role="status">{t('unDone')}</p>
        : state === 'done' ? <p role="status">{t('unOk')}</p>
          : (<><p>{t('unAsk')}</p><div><button type="button" className="btn" onClick={go}>{t('unBtn')}</button></div></>)}
      <a className="link w-fit" href="/">{t('unHome')}</a>
    </main>
  );
}

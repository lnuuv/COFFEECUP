import { useLang } from '../strings.js';

export default function Hero({ paused }) {
  const { t } = useLang();
  return (
    <div className="wrap grid items-center gap-10 py-14 max-md:gap-6 max-md:pt-7 md:grid-cols-[1.2fr_1fr]">
      <div className="animate-up">
        <h1 className="mb-[.35em] mt-0 font-head text-[clamp(3rem,8.5vw,6rem)] font-bold uppercase leading-[.92]">{t('h1')}</h1>
        <p className="mb-6 max-w-[32ch] text-[1.15rem] text-mu">{t('lead')}</p>
        {!paused && <a className="btn" href="#menu">{t('order')}</a>}
      </div>
      <div className="max-md:order-first max-md:max-w-[340px] animate-up rounded-2xl border border-[#49331f] bg-black p-5 [animation-delay:.15s]">
        <img src="/brand/coffeecup-logo.png" alt={t('logo_alt')} width="720" height="480" className="block h-auto w-full" />
      </div>
    </div>
  );
}

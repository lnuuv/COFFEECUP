import { useState } from 'react';
import { useAsync } from '../../shared/hooks.js';
import { Field, Check } from '../../shared/ui.jsx';
import { srv } from '../../shared/supabase.js';
import { db } from '../api.js';
import { useL } from '../components/hooks.js';
import { Loading, ErrorBox, Msg } from '../components/Status.jsx';

export default function Settings({ onStoreChanged }) {
  const { data, error, reload } = useAsync(async () => {
    const [rows, pay] = await Promise.all([
      db('store_settings?select=key,value'),
      srv('/api/payments/status').catch(() => ({ configured: false })),
    ]);
    return { S: Object.fromEntries(rows.map((r) => [r.key, r.value])), pay };
  }, []);
  if (!data) return error ? <ErrorBox error={error} onRetry={reload} /> : <Loading />;
  return <SettingsForm S={data.S} pay={data.pay} onStoreChanged={onStoreChanged} />;
}

// Changes one settings row. Missing rows are created, and fields that are not on this screen are kept.
async function saveSetting(key, value) {
  const r = await db('store_settings?key=eq.' + key, 'PATCH', { value });
  if (!r.length) await db('store_settings', 'POST', { key, value, is_public: true });
}

function Section({ id, title, children, note }) {
  return (
    <section aria-labelledby={id} className="grid gap-3 rounded-lg border border-ln bg-sf p-4">
      <h3 id={id} className="m-0 text-2xl">{title}</h3>
      {note && <p className="muted m-0">{note}</p>}
      <div className="grid gap-3 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function SettingsForm({ S, pay, onStoreChanged }) {
  const { t, fr } = useL();
  const g = (key, prop, d) => ((S[key] || {})[prop] ?? d);
  const [f, setF] = useState(() => ({
    pe: g('pickup', 'enabled', true), de: g('delivery', 'enabled', true), df: g('delivery', 'fee', 0), dm: g('delivery', 'min_order', 0),
    acc: g('orders', 'accepting', true), prep: g('orders', 'prep_minutes', 15), pme: g('orders', 'paused_message_en', ''), pma: g('orders', 'paused_message_ar', ''),
    tr: Math.round(g('tax', 'rate', 0) * 10000) / 100, ti: g('tax', 'inclusive', true),
    op: !!(g('payment', 'online_enabled', false) && pay.configured),
    bn: g('brand', 'name', ''), cp: g('contact', 'phone', '') || '', ce: g('contact', 'email', '') || '', ca: g('contact', 'address', '') || '',
    ho: g('hours', 'daily', {}).open || '', hc: g('hours', 'daily', {}).close || '',
    ste: g('story', 'title_en', ''), sta: g('story', 'title_ar', ''), sbe: g('story', 'body_en', ''), sba: g('story', 'body_ar', ''),
  }));
  const [msg, setMsg] = useState({ text: '', ok: false });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const num = (k, label, step = '0.05') => <Field label={t(label)}><input className="input" type="number" min="0" step={step} value={f[k]} onChange={set(k)} /></Field>;
  const txt = (k, label, extra = {}) => <Field label={t(label)}><input className="input" value={f[k]} onChange={set(k)} {...extra} /></Field>;

  async function save() {
    setMsg({ text: '', ok: false });
    const fee = parseFloat(f.df), min = parseFloat(f.dm), rate = parseFloat(f.tr), prep = parseInt(f.prep, 10);
    const bad = !(fee >= 0) || !(min >= 0) ? 'set_delivery' : !(rate >= 0 && rate <= 100) ? 'set_tax' : !f.bn.trim() ? 'set_brand'
      : !(prep >= 0 && prep <= 240) ? 'set_prep' : null;
    if (bad) { setMsg({ text: t('e_' + bad), ok: false }); return; }
    setBusy(true);
    try {
      const nz = (v) => v.trim() || null;
      const updates = {
        pickup: { ...S.pickup, enabled: f.pe },
        delivery: { ...S.delivery, enabled: f.de, fee, min_order: min },
        orders: { ...S.orders, accepting: f.acc, prep_minutes: prep, paused_message_en: f.pme.trim(), paused_message_ar: f.pma.trim() },
        tax: { ...S.tax, rate: Math.round(rate * 100) / 10000, inclusive: f.ti },
        payment: { ...S.payment, online_enabled: !!(pay.configured && f.op) },
        brand: { ...S.brand, name: f.bn.trim() },
        contact: { ...S.contact, phone: nz(f.cp), email: nz(f.ce), address: nz(f.ca) },
        hours: { ...S.hours, daily: { open: f.ho, close: f.hc } },
        story: { ...S.story, title_en: f.ste.trim(), title_ar: f.sta.trim(), body_en: f.sbe.trim(), body_ar: f.sba.trim() },
      };
      for (const [key, value] of Object.entries(updates)) await saveSetting(key, value);
      onStoreChanged();
      setMsg({ text: t('saved'), ok: true });
    } catch (e) { setMsg({ text: fr(e), ok: false }); }
    setBusy(false);
  }

  return (
    <div className="grid grid-cols-1 gap-5">
      <h2 className="sr-only">{t('t_st')}</h2>

      <Section id="s-intake" title={t('sec_intake')} note={t('intake_note')}>
        <div className="sm:col-span-2"><Check checked={f.acc} onChange={set('acc')}>{t('f_accepting')}</Check></div>
        {!f.acc && <p role="alert" className="msg sm:col-span-2">{t('intake_off_warning')}</p>}
        {num('prep', 'f_prep', '1')}
        <span className="hidden sm:block" />
        <Field label={t('f_paused_en')}><textarea className="input" dir="ltr" rows={2} value={f.pme} onChange={set('pme')} /></Field>
        <Field label={t('f_paused_ar')}><textarea className="input" dir="rtl" lang="ar" rows={2} value={f.pma} onChange={set('pma')} /></Field>
      </Section>

      <Section id="s-order" title={t('sec_ordering')}>
        <Check checked={f.pe} onChange={set('pe')}>{t('f_pickup')}</Check>
        <Check checked={f.de} onChange={set('de')}>{t('f_delivery')}</Check>
        {num('df', 'f_fee')}{num('dm', 'f_dmin')}
      </Section>

      <Section id="s-tax" title={t('sec_tax')}>
        {num('tr', 'f_tax_rate', '0.01')}
        <Check checked={f.ti} onChange={set('ti')}>{t('f_tax_incl')}</Check>
      </Section>

      <Section id="s-pay" title={t('sec_payments')} note={pay.configured ? t('pay_on_server', { p: pay.provider }) : t('pay_not_connected')}>
        <div className="sm:col-span-2"><Check checked={f.op} disabled={!pay.configured} onChange={set('op')}>{t('f_online')}</Check></div>
        <p className="muted m-0 sm:col-span-2">{t('pay_explain')}</p>
      </Section>

      <Section id="s-store" title={t('sec_store')}>
        {txt('bn', 'f_brand')}{txt('cp', 'phone', { dir: 'ltr', type: 'tel' })}{txt('ce', 'email', { dir: 'ltr', type: 'email' })}{txt('ca', 'address')}
        <Field label={t('f_opens')}><input className="input" type="time" value={f.ho} onChange={set('ho')} /></Field>
        <Field label={t('f_closes')}><input className="input" type="time" value={f.hc} onChange={set('hc')} /></Field>
      </Section>

      <Section id="s-story" title={t('sec_story')} note={t('story_note')}>
        <Field label={t('f_story_title_en')}><input className="input" dir="ltr" value={f.ste} onChange={set('ste')} /></Field>
        <Field label={t('f_story_title_ar')}><input className="input" dir="rtl" lang="ar" value={f.sta} onChange={set('sta')} /></Field>
        <Field label={t('f_story_body_en')}><textarea className="input" dir="ltr" rows={5} value={f.sbe} onChange={set('sbe')} /></Field>
        <Field label={t('f_story_body_ar')}><textarea className="input" dir="rtl" lang="ar" rows={5} value={f.sba} onChange={set('sba')} /></Field>
      </Section>

      <Msg ok={msg.ok}>{msg.text}</Msg>
      <div><button type="button" className="btn" disabled={busy} onClick={save}>{busy ? t('saving') : t('save_settings')}</button></div>
    </div>
  );
}

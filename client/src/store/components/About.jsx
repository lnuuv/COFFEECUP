import { useLang } from '../strings.js';

const Three = ({ items }) => (
  <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-6">
    {items.map(([h, p]) => (
      <div key={h} className="border-t-2 border-cb pt-3.5"><h3 className="m-0 mb-1.5 text-2xl">{h}</h3>{p && <p className="m-0 text-mu">{p}</p>}</div>
    ))}
  </div>
);

// Brand story (editable in the dashboard under Settings), what makes the shop different, and sample reviews.
export default function About({ story = {} }) {
  const { t, ar } = useLang();
  const title = (ar ? story.title_ar : story.title_en) || t('storyDefT');
  const body = (ar ? story.body_ar : story.body_en) || t('storyDefB');
  return (
    <>
      <section id="craft" className="wrap py-10" aria-labelledby="craft-h">
        <h2 id="craft-h">{t('crT')}</h2>
        <Three items={[[t('cr1')], [t('cr2')], [t('cr3')]]} />
      </section>
      <section id="about" className="wrap py-10" aria-labelledby="about-h">
        <h2 id="about-h">{t('nAbout')}</h2>
        <div className="mb-8 grid gap-2 md:max-w-[68ch]">
          <h3 className="m-0 text-3xl">{title}</h3>
          {body.split(/\n{2,}/).map((para) => <p key={para} className="m-0 text-lg text-mu">{para}</p>)}
        </div>
        <Three items={[[t('s1'), t('d1')], [t('s2'), t('d2')], [t('s3'), t('d3')]]} />
      </section>
      <section id="rev" className="wrap py-10" aria-labelledby="rev-h">
        <h2 id="rev-h">{t('rvT')}</h2>
        <p className="muted mt-0 text-base">{t('rvD')}</p>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-6">
          {['rv1', 'rv2'].map((k) => <figure key={k} className="m-0 border-t-2 border-cb pt-3.5"><blockquote className="m-0 mb-1.5">{t(k)}</blockquote><figcaption className="muted">{t('rvN')}</figcaption></figure>)}
        </div>
      </section>
    </>
  );
}

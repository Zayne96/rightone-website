import { useState } from 'react'; import { calm } from '../reveal'; import strip from '../values-strip.json'; import { Link } from '../router'; import { img, tees } from '../data'; import Photo, { Price } from '../components/Placeholder'; import { RighteousList, SewnEmblem, SprayMark } from '../components/Moments'; import { letters } from '../components/Drawn'; import Scene, { paths } from '../components/Scene'; import { said, strip as chainStrip, type ChainWords } from '../scenes'; import { mountSaid } from '../fx/said'; import type { ChainData } from '../fx/chain'; import ArchBand from '../bits/ArchBand';
function Rail() {
  const [on, setOn] = useState<string | null>(null);
  return <ul className={`rail ${on ? 'rail-on' : ''}`} onPointerLeave={() => setOn(null)}>{tees.map(t => <li key={t.slug} className={on === t.slug ? 'on' : ''} onPointerEnter={e => e.pointerType !== 'touch' && setOn(t.slug)}>
    <Link to={`/shop/${t.slug}`} onFocus={() => setOn(t.slug)} onBlur={() => setOn(null)}><img style={{ viewTransitionName: `tee-${t.slug}` }} src={img(`${t.slug}-back.webp`)} alt={`${t.name} tee, back. ${t.back}`} width={1100} height={1100} loading="lazy" /><span className="rail-t"><b>{t.name}</b><Price value={t.price} /></span></Link></li>)}</ul>;
}
const words = Object.fromEntries(Object.entries(strip).map(([k, v]) => [k, { ...v, d: letters(k) }])) as ChainData & ChainWords; const saidHtml = said(), chainHtml = chainStrip(paths, words);
const mSaid = (h: HTMLElement) => mountSaid(h, img);
/* the gold chain is 3D, so its code is only fetched as the section comes near */
const mChain = (h: HTMLElement) => { if (calm()) return () => {}; let off = () => {}, dead = false; const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect(); import('../fx/chain').then(m => { if (!dead) off = m.mountChain(h, words); }).catch(() => {}); }, { rootMargin: '150% 0px' }); io.observe(h); return () => { dead = true; io.disconnect(); off(); }; };
export default function Home() {
  return <>
    <div className="opening"><section className="hero"><picture><source media="(max-width: 760px)" srcSet={img('hero-tall.webp')} /><img className="hero-img" src={img('hero-wide.webp')} alt="Three men in RightOne tees, Right is Right in black, Respect in white and Cool Calm Collected in taupe, standing on stone steps in low sun" width={1916} height={821} fetchPriority="high" /></picture>
      <div className="hero-wall"><SprayMark /></div><div className="hero-cta"><img className="hero-orn" src={img('ornament.svg')} alt="" width={266} height={42} /><p>Premium streetwear<br />for a higher standard.</p><Link to="/shop" className="btn">Shop the Collection</Link></div></section>
    <Scene html={saidHtml} mount={mSaid} /></div>
    <SewnEmblem />
    <section className="drop"><div className="drop-h"><h2 className="bl">The collection</h2><p>Four tees. Quiet in front, with the statement on the back.</p><Link to="/shop" className="st">See all four</Link></div><Rail /></section>
    <section className="worn"><div className="worn-t"><h2 className="bl">Worn from behind</h2><p>Most people will read these tees after you’ve walked past.</p></div>
      <Photo className="worn-a" file="photo-home-stand.webp" alt="Stand for Something tee, seen from behind in low sun" /><Photo className="worn-b" file="photo-home-respect.webp" alt="Respect tee across the shoulders" /><Photo className="worn-c" file="photo-home-print.webp" alt="Cool Calm Collected print on taupe cotton, close up" /></section>
    <Scene html={chainHtml} mount={mChain} />
    <section className="founder"><figure><img src={img('wayne.webp')} alt="Wayne, founder of RightOne, in a black tee with a silver cross, in front of stone arches" width={1122} height={1402} loading="lazy" /><figcaption>Wayne | Founder &amp; Creative Director</figcaption></figure>
      <div><h2 className="bl">It started with a name.</h2><p>While studying in Durban, Wayne was introduced to graffiti by his late cousin, Delon Moody. Its raw energy drew him in. Here was a way to take an idea, give it a shape and leave something unmistakably yours in the world.</p><p>Wayne chose the tag <b>RytOne</b>.</p><Link to="/about" className="btn btn-line">Our story</Link></div></section>
    <ArchBand text="Stay True. Stay Righteous.   " />
    <RighteousList />
  </>;
}

import { useState } from 'react'; import { Link } from '../router'; import { img, tees, values } from '../data'; import Placeholder, { Price } from '../components/Placeholder'; import { RighteousList, SewnEmblem, SprayMark } from '../components/Moments'; import Drawn from '../components/Drawn'; import Couplet from '../components/Couplet'; import ArchBand from '../bits/ArchBand'; import GoldThreads from '../bits/GoldThreads';
function Rail() {
  const [on, setOn] = useState<string | null>(null);
  return <ul className={`rail ${on ? 'rail-on' : ''}`} onPointerLeave={() => setOn(null)}>{tees.map(t => <li key={t.slug} className={on === t.slug ? 'on' : ''} onPointerEnter={e => e.pointerType !== 'touch' && setOn(t.slug)}>
    <Link to={`/shop/${t.slug}`} onFocus={() => setOn(t.slug)} onBlur={() => setOn(null)}><img src={img(`${t.slug}-back.webp`)} alt={`${t.name} tee, back. ${t.back}`} width={1100} height={1100} loading="lazy" /><span className="rail-t"><b>{t.name}</b><Price value={t.price} /></span></Link></li>)}</ul>;
}
export default function Home() {
  return <>
    <section className="hero"><picture><source media="(max-width: 760px)" srcSet={img('hero-tall.webp')} /><img className="hero-img" src={img('hero-wide.webp')} alt="Three men in RightOne tees, Right is Right in black, Respect in white and Cool Calm Collected in taupe, standing on stone steps in low sun" width={1916} height={821} fetchPriority="high" /></picture>
      <div className="hero-wall"><SprayMark /></div><div className="hero-cta"><img className="hero-orn" src={img('ornament.svg')} alt="" width={266} height={42} /><p>Premium streetwear<br />for a higher standard.</p><Link to="/shop" className="btn">Shop the Collection</Link></div></section>
    <section className="said"><Couplet /></section>
    <SewnEmblem />
    <section className="drop"><div className="drop-h"><h2 className="bl">The collection</h2><p>Four tees. Quiet in front, with the statement on the back.</p><Link to="/shop" className="st">See all four</Link></div><Rail /></section>
    <section className="worn"><div className="worn-t"><h2 className="bl">Worn from behind</h2><p>Most people will read these tees after you’ve walked past.</p></div>
      <Placeholder className="worn-a" what="Stand for Something, worn from behind" note="Full length, low sun, portrait" /><Placeholder className="worn-b" what="Respect, worn from behind" note="Shoulders up, portrait" /><Placeholder className="worn-c" shape="detail" what="Cool Calm Collected, print close-up" note="Fabric and ink texture" /></section>
    <section className="vals"><GoldThreads level={0.34} /><h2 className="sr">Our values</h2><ul>{values.map(v => <li key={v.id}><Link to={`/values?to=${v.id}`}><Drawn id={v.id} word={v.word} /><span className="vals-l sc">{v.line}</span></Link></li>)}</ul></section>
    <section className="founder"><figure><img src={img('wayne.webp')} alt="Wayne, founder of RightOne, in a black tee with a silver cross, in front of stone arches" width={1122} height={1402} loading="lazy" /><figcaption>Wayne | Founder &amp; Creative Director</figcaption></figure>
      <div><h2 className="bl">It started with a name.</h2><p>While studying in Durban, Wayne was introduced to graffiti by his late cousin, Delon Moody. Its raw energy drew him in. Here was a way to take an idea, give it a shape and leave something unmistakably yours in the world.</p><p>Wayne chose the tag <b>RytOne</b>.</p><Link to="/about" className="btn btn-line">Our story</Link></div></section>
    <ArchBand text="Stay True. Stay Righteous.   " />
    <RighteousList />
  </>;
}

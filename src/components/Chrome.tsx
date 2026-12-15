import { useEffect, useRef, useState } from 'react';
import { siFacebook, siInstagram, siTiktok, siYoutube } from 'simple-icons';
import { Link, useRoute } from '../router'; import { nav, socials, tees, img } from '../data'; import { useBag } from '../bag'; import { Price } from './Placeholder'; import ThreadMenu from '../bits/ThreadMenu';
import wordmark from '../wordmark.svg?raw'; import crowned from '../crowned.svg?raw';
const icons = { Instagram: siInstagram, Facebook: siFacebook, TikTok: siTiktok, YouTube: siYoutube };
export const Mark = ({ svg, label, className = '' }: { svg: string; label?: string; className?: string }) => <span className={`mark ${className}`} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} dangerouslySetInnerHTML={{ __html: svg }} />;
export const Socials = () => <ul className="socials">{socials.map(([n, u]) => <li key={n}><a href={u} target="_blank" rel="noreferrer" aria-label={`RightOne on ${n}`}><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d={icons[n].path} fill="currentColor" /></svg></a></li>)}</ul>;
export function Header() {
  const { path } = useRoute(); const bag = useBag(); const [menu, setMenu] = useState(false); const [hide, setHide] = useState(false);
  useEffect(() => { let l = scrollY; const f = () => { const y = scrollY; if (Math.abs(y - l) < 6) return; setHide(y > l && y > 160); l = y; }; addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f); }, []);
  return <><div className="strip"><span>Stay True.</span><svg className="star" viewBox="0 0 10 10" aria-hidden="true"><path d="M5 0 6.3 3.7 10 5 6.3 6.3 5 10 3.7 6.3 0 5 3.7 3.7Z" fill="currentColor" /></svg><span>Stay Righteous.</span></div><header className={`head ${hide && !menu ? 'head-up' : ''}`}>
    <a className="skip" href="#main" onClick={e => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to content</a>
    <button className="plain menu-btn" onClick={() => setMenu(true)} aria-haspopup="dialog">Menu</button>
    <nav className="head-nav" aria-label="Main">{nav.map(([n, to]) => <Link key={to} to={to} className="st" aria-current={path === to || (to === '/shop' && path.startsWith('/shop')) ? 'page' : undefined}>{n}</Link>)}</nav>
    <Link to="/" className="head-logo" aria-label="RightOne, home"><Mark svg={wordmark} /></Link>
    <div className="head-right"><Socials /><button className="plain bag-btn" onClick={() => bag.setOpen(true)} aria-haspopup="dialog">Cart<span className={bag.count ? 'bag-n' : 'bag-n bag-0'}>{bag.count}</span></button></div>
    <ThreadMenu open={menu} onClose={() => setMenu(false)} path={path} />
  </header></>;
}
export function BagDrawer() {
  const bag = useBag(); const ref = useRef<HTMLDialogElement>(null); const { path } = useRoute();
  useEffect(() => { const d = ref.current!; if (bag.open && !d.open) d.showModal(); if (!bag.open && d.open) d.close(); }, [bag.open]);
  useEffect(() => bag.setOpen(false), [path]);
  return <dialog ref={ref} className="bag" aria-label="Your cart" onClose={() => bag.setOpen(false)} onClick={e => e.target === ref.current && bag.setOpen(false)}><div className="bag-in">
    <div className="bag-top"><h2 className="bl">Your cart</h2><button className="plain" onClick={() => bag.setOpen(false)}>Close</button></div>
    {!bag.lines.length ? <div className="bag-empty"><p>Nothing in here yet.</p><Link to="/shop" className="btn" onClick={() => bag.setOpen(false)}>Shop the Collection</Link></div> : <>
      <ul className="bag-lines">{bag.lines.map(l => { const t = tees.find(x => x.slug === l.slug); if (!t) return null; return <li key={l.slug + l.size}>
        <img src={img(`${t.slug}-back.webp`)} alt="" width={96} height={96} /><div><Link to={`/shop/${t.slug}`} className="st" onClick={() => bag.setOpen(false)}>{t.name}</Link><p>{t.colour}, size {l.size}</p>
          <div className="qty"><button onClick={() => bag.setQty(l.slug, l.size, l.qty - 1)} aria-label={l.qty > 1 ? `One less ${t.name}` : `Remove ${t.name}`}>−</button><span aria-live="polite">{l.qty}</span><button onClick={() => bag.setQty(l.slug, l.size, l.qty + 1)} aria-label={`One more ${t.name}`}>+</button></div></div>
        <div className="bag-r"><Price value={t.price} /><button className="st plain" onClick={() => bag.setQty(l.slug, l.size, 0)} aria-label={`Remove ${t.name}, size ${l.size}`}>Remove</button></div></li>; })}</ul>
      <div className="bag-foot"><p>Delivery and the order total will show here before anyone pays.</p><button className="btn btn-off" disabled>Checkout opens when the shop is connected</button></div></>}
  </div></dialog>;
}
export function Footer() {
  return <footer className="foot">
    <Link to="/" className="foot-logo" aria-label="RightOne, home"><Mark svg={crowned} /></Link>
    <div className="foot-cols">
      <nav aria-label="Pages"><h2>Pages</h2>{nav.map(([n, to]) => <Link key={to} to={to} className="st">{n}</Link>)}<Link to="/?to=list" className="st">The Righteous List</Link></nav>
      <nav aria-label="Help"><h2>Help</h2>{[['Size guide','/size-guide'],['FAQ','/faq'],['Shipping and returns','/shipping'],['Privacy policy','/privacy'],['Terms','/terms']].map(([n, to]) => <Link key={to} to={to} className="st">{n}</Link>)}</nav>
      <div><h2>Find us</h2><a className="st" href="mailto:info@rightone.co.za">info@rightone.co.za</a><p>Cape Town, Western Cape, South Africa</p><Socials /></div>
    </div>
    <p className="foot-note">Design preview. Prices, stock and some photos are placeholders, and nothing can be bought yet.</p>
  </footer>;
}

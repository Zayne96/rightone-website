/* Reworked from React Bits "Staggered Menu" (reactbits.dev, MIT + Commons Clause).
   Changed: no coloured layers, numbering or spinning plus. A black cloth panel drops from the top and each page name
   is pulled up along one gold stitched line. It is a real dialog: focus moves in, Escape closes, focus returns. */
import { useEffect, useRef } from 'react'; import { gsap } from 'gsap'; import { Link } from '../router'; import { nav } from '../data'; import { calm } from '../reveal'; import { Socials } from '../components/Chrome';
export default function ThreadMenu({ open, onClose, path }: { open: boolean; onClose(): void; path: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!; if (!open) { if (d.open) d.close(); return; } d.showModal(); if (calm()) return;
    const t = gsap.timeline().fromTo(d, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: .55, ease: 'power3.inOut' })
      .fromTo(d.querySelector('.menu-thread'), { scaleY: 0 }, { scaleY: 1, duration: .9, ease: 'power2.inOut' }, .25)
      .fromTo(d.querySelectorAll('.menu-item span'), { yPercent: 115 }, { yPercent: 0, duration: .7, ease: 'power3.out', stagger: .07 }, .32);
    return () => { t.kill(); gsap.set(d, { clearProps: 'clipPath' }); };
  }, [open]);
  return <dialog ref={ref} className="menu" aria-label="Menu" onClose={onClose}>
    <button className="plain menu-close" onClick={onClose}>Close</button>
    <i className="menu-thread" aria-hidden="true" />
    <nav>{nav.map(([n, to]) => <Link key={to} to={to} className="menu-item" onClick={onClose} aria-current={path === to ? 'page' : undefined}><span>{n}</span></Link>)}</nav>
    <Socials />
  </dialog>;
}

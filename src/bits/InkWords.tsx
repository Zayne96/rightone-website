/* Reworked from React Bits "Scroll Reveal" (reactbits.dev, MIT + Commons Clause).
   Changed: no blur, tilt or rise. Words darken from chalk to ink in reading order, like type being inked. */
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap'; import { ScrollTrigger } from 'gsap/ScrollTrigger'; import { calm } from '../reveal';
gsap.registerPlugin(ScrollTrigger);
export default function InkWords({ children, className = '' }: { children: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (calm()) return; const w = ref.current!.querySelectorAll('[data-w]');
    const t = gsap.fromTo(w, { opacity: .16 }, { opacity: 1, ease: 'none', stagger: .5, scrollTrigger: { trigger: ref.current, start: 'top 82%', end: 'bottom 48%', scrub: .4 } });
    return () => { t.scrollTrigger?.kill(); t.kill(); };
  }, []);
  return <p ref={ref} className={className}><span className="sr">{children}</span><span aria-hidden="true">{children.split(' ').map((x, i) => <span key={i}><span data-w style={{ display: 'inline-block' }}>{x}</span>{' '}</span>)}</span></p>;
}

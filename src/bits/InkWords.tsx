/* Reworked from React Bits "Scroll Reveal" (reactbits.dev, MIT + Commons Clause).
   Changed: no blur, tilt or rise. Words darken from chalk to ink in reading order, like type being inked. */
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap'; import { ScrollTrigger } from 'gsap/ScrollTrigger'; import { calm } from '../reveal';
gsap.registerPlugin(ScrollTrigger);
/** Each part has its own lettering. Screen readers hear one plain sentence. */
export default function InkWords({ parts, className = '' }: { parts: [cls: string, text: string][]; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (calm()) return; const w = ref.current!.querySelectorAll('[data-w]');
    const t = gsap.fromTo(w, { opacity: .16 }, { opacity: 1, ease: 'none', stagger: .5, scrollTrigger: { trigger: ref.current, start: 'top 82%', end: 'bottom 72%', scrub: .4 } });
    return () => { t.scrollTrigger?.kill(); t.kill(); };
  }, []);
  return <p ref={ref} className={className}><span className="sr">{parts.map(x => x[1]).join(' ')}</span>{parts.map(([c, text]) => <span key={text} className={c} aria-hidden="true">{text.split(' ').map((x, i) => <span key={i}><span data-w style={{ display: 'inline-block' }}>{x}</span>{' '}</span>)}</span>)}</p>;
}
/** Thread speaks in script, spray speaks in blackletter: the same pairing as the supplied lettering. */
export const OriginLine = () => <InkWords className="origin" parts={[['sc', 'Before RightOne was stitched into fabric,'], ['bl', 'it was sprayed onto concrete.']]} />;

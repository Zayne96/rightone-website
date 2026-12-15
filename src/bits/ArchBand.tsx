/* Reworked from React Bits "Curved Loop" (reactbits.dev, MIT + Commons Clause).
   Changed: bends upward to match the arch of the RightOne wordmark; has no speed of its own,
   so it only travels while the page is being scrolled and then settles; set in the brand blackletter. */
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { calm } from '../reveal';
const W = 1440;
const wrap = (v: number, l: number) => (l > 0 ? (((v % l) + l) % l) - l : v);
export default function ArchBand({ text }: { text: string }) {
  const id = 'arch' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const box = useRef<HTMLDivElement>(null), measure = useRef<SVGTextElement>(null), path = useRef<SVGTextPathElement>(null);
  const [step, setStep] = useState(0);
  useLayoutEffect(() => {
    const m = () => measure.current && setStep(measure.current.getComputedTextLength()); m();
    document.fonts?.ready.then(m); document.fonts?.addEventListener?.('loadingdone', m); return () => document.fonts?.removeEventListener?.('loadingdone', m);
  }, [text]);
  useEffect(() => {
    if (!step) return; let off = -step * .4, v = 0, last = scrollY, raf = 0, on = false;
    const put = () => path.current?.setAttribute('startOffset', `${wrap(off, step)}px`); put();
    if (calm()) return;
    const tick = () => { v *= .93; off -= v; put(); raf = Math.abs(v) > .02 && on ? requestAnimationFrame(tick) : 0; };
    const scroll = () => { const d = scrollY - last; last = scrollY; if (!on) return; v = Math.max(-26, Math.min(26, v + d * .045)); if (!raf) raf = requestAnimationFrame(tick); };
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; last = scrollY; }); io.observe(box.current!);
    addEventListener('scroll', scroll, { passive: true }); return () => { io.disconnect(); cancelAnimationFrame(raf); removeEventListener('scroll', scroll); };
  }, [step]);
  const copies = step ? Math.ceil(1800 / step) + 2 : 1;
  return <div className="arch" ref={box} aria-hidden="true"><svg viewBox={`0 0 ${W} 300`}>
    <text ref={measure} xmlSpace="preserve" style={{ visibility: 'hidden' }}>{text}</text>
    <path id={id} d={`M-120,290 Q${W / 2},40 ${W + 120},290`} fill="none" />
    <text xmlSpace="preserve"><textPath ref={path} href={`#${id}`}>{text.repeat(copies)}</textPath></text>
  </svg></div>;
}

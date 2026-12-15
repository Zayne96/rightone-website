import { useEffect, useRef, useState } from 'react'; import { calm } from '../reveal';
/** Two matching lines in one voice. Each is drawn once, left to right, then stays put. */
export default function Couplet() {
  const ref = useRef<HTMLDivElement>(null); const [on, set] = useState(calm);
  useEffect(() => { if (on) return; const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); set(true); } }, { threshold: .55 }); io.observe(ref.current!); return () => io.disconnect(); }, [on]);
  return <div ref={ref} className={`couplet ${on ? 'in' : ''}`}><p className="bl">Sprayed on concrete.</p><p className="bl">Stitched into fabric.</p></div>;
}

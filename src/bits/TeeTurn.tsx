/* Reworked from React Bits "Flip Card" (reactbits.dev, MIT + Commons Clause).
   Changed: no card. The shirt itself turns, back first, with a heavier spring so it feels like cotton.
   The glare is gone; cloth darkens as it turns away. The back print goes on in front of you, then you can turn it. */
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { animate, motion, useMotionTemplate, useMotionValue, useReducedMotion, useTransform, type AnimationPlaybackControls } from 'motion/react';
import { createReveal, calm, type Reveal } from '../reveal';
import { img, type Tee } from '../data';
const snap = (d: number) => Math.round(d / 180) * 180; const isFront = (d: number) => Math.abs(Math.round(d / 180)) % 2 === 1;
export function PrintedBack({ tee, className = '' }: { tee: Tee; className?: string }) {
  const cv = useRef<HTMLCanvasElement>(null); const [live, setLive] = useState(false); const [inked, setInked] = useState(() => calm());
  useEffect(() => {
    if (calm()) return; let r: Reveal | null = null, dead = false, c: AnimationPlaybackControls | undefined;
    createReveal(cv.current!, { kind: 'print', before: img(`${tee.slug}-blank.webp`), after: img(`${tee.slug}-back.webp`), map: img(`${tee.slug}-map.png`) }).then(x => {
      if (dead) return x?.destroy(); setInked(true); if (!x) return; r = x; setLive(true); c = animate(0, 1, { duration: 1.9, delay: .65, ease: [.4, 0, .3, 1], onUpdate: v => x.set(v), onComplete: () => setLive(false) });
    }).catch(() => setInked(true));
    return () => { dead = true; c?.stop(); r?.destroy(); };
  }, [tee.slug]);
  return <span className={`printed ${className}`} style={inked ? undefined : { background: `url(${img(`${tee.slug}-blank.webp`)}) 0 0/100% 100%` }}><img src={img(`${tee.slug}-back.webp`)} alt={`${tee.name} tee in ${tee.colour.toLowerCase()}, back. ${tee.back}`} width={1100} height={1100} style={{ opacity: live || !inked ? 0 : 1 }} /><canvas ref={cv} aria-hidden="true" style={{ opacity: live ? 1 : 0 }} /></span>;
}
export default function TeeTurn({ tee, front, onChange, print = false }: { tee: Tee; front: boolean; onChange(f: boolean): void; print?: boolean }) {
  const reduce = useReducedMotion(); const turn = useMotionValue(front ? 180 : 0); const spin = useRef<AnimationPlaybackControls | null>(null);
  const grip = useRef<{ id: number; x: number; base: number; w: number; moved: boolean; v: number; t: number; last: number } | null>(null);
  const tf = useMotionTemplate`perspective(1600px) rotateY(${turn}deg)`; const face = useTransform(turn, t => Math.abs(Math.cos(t * Math.PI / 180)));
  const shade = useMotionTemplate`brightness(${useTransform(face, f => .55 + .45 * f)})`;
  const go = (to: number, velocity = 0) => { spin.current?.stop(); if (reduce) turn.jump(to); else spin.current = animate(turn, to, { type: 'spring', stiffness: 62, damping: 15, mass: 1.15, velocity }); if (isFront(to) !== front) onChange(isFront(to)); };
  useEffect(() => { const b = snap(turn.get()); if (isFront(b) !== front) { const to = isFront(b) ? b - 180 : b + 180; spin.current?.stop(); if (reduce) turn.jump(to); else spin.current = animate(turn, to, { type: 'spring', stiffness: 62, damping: 15, mass: 1.15 }); } /* eslint-disable-next-line */ }, [front]);
  useEffect(() => () => spin.current?.stop(), []);
  const down = (e: PointerEvent<HTMLDivElement>) => { if (e.button || reduce) return; spin.current?.stop(); e.currentTarget.setPointerCapture(e.pointerId); grip.current = { id: e.pointerId, x: e.clientX, base: turn.get(), w: e.currentTarget.clientWidth, moved: false, v: 0, t: performance.now(), last: turn.get() }; };
  const move = (e: PointerEvent) => { const g = grip.current; if (!g || g.id !== e.pointerId) return; const d = e.clientX - g.x; if (!g.moved && Math.abs(d) < 6) return; g.moved = true; const deg = g.base + d / g.w * 200, n = performance.now(); g.v = (deg - g.last) / Math.max(8, n - g.t) * 1000; g.last = deg; g.t = n; turn.set(deg); };
  const up = () => { const g = grip.current; if (!g) return; grip.current = null; const b = snap(turn.get()); if (!g.moved) return go(isFront(b) ? b - 180 : b + 180); go(snap(turn.get() + g.v * .14), g.v); };
  return <div className="turn" style={{ viewTransitionName: `tee-${tee.slug}` }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onDragStart={e => e.preventDefault()}>
    <motion.div className="turn-shade" style={{ filter: shade }}><motion.div className="turn-in" style={{ transform: tf }}>
      <div className="turn-face" aria-hidden={front}>{print ? <PrintedBack tee={tee} /> : <img src={img(`${tee.slug}-back.webp`)} alt={`${tee.name} tee, back. ${tee.back}`} width={1100} height={1100} />}</div>
      <div className="turn-face turn-front" aria-hidden={!front}><img src={img(`${tee.slug}-front.webp`)} alt={`${tee.name} tee, front. ${tee.front}`} width={1100} height={1100} /></div>
    </motion.div></motion.div>
  </div>;
}

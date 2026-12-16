import { useEffect, useRef, useState, type FormEvent } from 'react'; import { animate } from 'motion/react';
import { mountLeak, signWall, type Leak } from '../fx/leak'; import { createReveal, calm, type Reveal } from '../reveal'; import { img } from '../data'; import { Link } from '../router';
/** The supplied RightOne lettering, sprayed onto the wall once, then left alone. */
export function SprayMark() {
  const cv = useRef<HTMLCanvasElement>(null); const [s, set] = useState<'wait' | 'live' | 'done'>(() => calm() ? 'done' : 'wait');
  useEffect(() => {
    if (calm()) return; let r: Reveal | null = null, dead = false, c: { stop(): void } | undefined; const safe = setTimeout(() => !dead && !r && set('done'), 3500);
    createReveal(cv.current!, { kind: 'spray', map: img('spray-map.png') }).then(x => { if (dead) return x?.destroy(); if (!x) return set('done'); r = x; set('live'); c = animate(0, 1, { duration: 2.3, delay: .35, ease: [.35, .1, .4, 1], onUpdate: v => x.set(v), onComplete: () => set('done') }); }).catch(() => set('done'));
    return () => { dead = true; clearTimeout(safe); c?.stop(); r?.destroy(); };
  }, []);
  return <div className={`spray spray-${s}`}><h1 className="sr">RightOne. Stay True. Stay Righteous.</h1><div className="spray-word"><img src={img('rightone-ink.webp')} alt="" width={1400} height={455} /><canvas ref={cv} aria-hidden="true" /></div><img className="spray-script" src={img('script.webp')} alt="" width={1267} height={168} /></div>;
}
/** The supplied embroidery photo, sewn stitch by stitch as you scroll. Scrolling back unpicks it. */
export function SewnEmblem() {
  const sec = useRef<HTMLElement>(null), cv = useRef<HTMLCanvasElement>(null), txt = useRef<HTMLDivElement>(null); const [flat, setFlat] = useState(() => calm());
  useEffect(() => {
    if (flat) return; let r: Reveal | null = null, dead = false, cur = 0, raf = 0, near = false, shone = false, sh: { stop(): void } | undefined;
    const goal = () => { const b = sec.current!.getBoundingClientRect(); return Math.min(1, Math.max(0, (-b.top + innerHeight * .25) / ((b.height - innerHeight) * .9 + innerHeight * .25))); };
    const tick = () => { const g = goal(); cur += (g - cur) * .16; if (Math.abs(g - cur) < .0006) cur = g; r?.set(cur); txt.current?.classList.toggle('in', cur > .9);
      if (cur > .995 && !shone && r) { shone = true; sh = animate(-.1, 1.5, { duration: 1.5, ease: 'easeInOut', onUpdate: v => r?.sheen(v), onComplete: () => r?.sheen(-1) }); } if (cur < .9) shone = false;
      raf = cur === g ? 0 : requestAnimationFrame(tick); };
    const kick = () => { if (near && r && !raf) raf = requestAnimationFrame(tick); };
    const io = new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near && !r && !dead) { const p = createReveal(cv.current!, { kind: 'sew', before: img('emblem-chalk.webp'), after: img('emblem-sewn.webp'), map: img('emblem-map.png'), focus: [.335, .055, .725, .885] }); p.then(x => { if (dead) return x?.destroy(); if (!x) return setFlat(true); r = x; kick(); }).catch(() => setFlat(true)); io.disconnect(); near = true; } }, { rootMargin: '120% 0px' });
    io.observe(sec.current!); addEventListener('scroll', kick, { passive: true });
    return () => { dead = true; io.disconnect(); cancelAnimationFrame(raf); removeEventListener('scroll', kick); sh?.stop(); r?.destroy(); };
  }, [flat]);
  return <section ref={sec} className={`sewn ${flat ? 'sewn-flat' : ''}`} aria-label="The RightOne emblem, embroidered in ivory and gold on black cloth"><div className="sewn-pin">
    {flat ? <img src={img('emblem-sewn.webp')} alt="" /> : <canvas ref={cv} aria-hidden="true" />}
    <div ref={txt} className={`sewn-text ${flat ? 'in' : ''}`}><h2 className="bl">More Than Streetwear.</h2><p className="sc">A Standard for Life.</p><Link to="/about" className="btn btn-line">Our story</Link></div>
  </div></section>;
}
/** The Righteous List. The first name goes up on the wall as it is typed and never leaves this screen. */
export function RighteousList() {
  const [name, setName] = useState(''); const [sent, setSent] = useState(false); const [err, setErr] = useState('');
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget); const m = String(f.get('email') || ''); if (!/^\S+@\S+\.\S+$/.test(m)) return setErr('Enter your email address, like name@example.com.'); if (!f.get('ok')) return setErr('Tick the box so we know you want these emails.'); setErr(''); setSent(true); };
  const sec = useRef<HTMLElement>(null), wall = useRef<HTMLParagraphElement>(null), leak = useRef<Leak | null>(null);
  useEffect(() => { const l = leak.current = mountLeak(sec.current!, img('plaster.webp')); return () => l.off(); }, []); useEffect(() => { signWall(wall.current!, name); if (name) leak.current?.touch(); }, [name]); useEffect(() => leak.current?.flood(sent), [sent]);
  return <section ref={sec} className="list" id="list"><div className="list-wall" aria-hidden="true"><p ref={wall} className={`bl list-name ${sent ? 'is-gold' : ''}`} /></div>
    <div className="list-form"><h2 className="bl">The Righteous List</h2>
      {sent ? <div className="list-done" role="status"><p>That works. This is a preview, so nothing was sent or saved. Once the email service is connected, this is where you’ll see that you’re on the list.</p><button className="btn" onClick={() => { setSent(false); setName(''); }}>Start again</button></div> :
      <form onSubmit={submit} noValidate><p>Be the first to hear about new collections, upcoming drops and RightOne updates.</p>
        <label><span>First name <small>(optional)</small></span><input name="first" autoComplete="given-name" maxLength={14} value={name} onChange={e => setName(e.target.value)} /></label>
        <label>Email address<input name="email" type="email" autoComplete="email" required aria-invalid={err.startsWith('Enter') || undefined} aria-describedby={err ? 'list-err' : undefined} /></label>
        <label className="check"><input type="checkbox" name="ok" /><span>Email me RightOne news. I can unsubscribe at any time. <Link to="/privacy" className="st">Privacy policy</Link></span></label>
        {err && <p className="err" id="list-err" role="alert">{err}</p>}<button className="btn">Join the Righteous List</button></form>}
    </div></section>;
}

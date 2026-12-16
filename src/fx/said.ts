/*
 * Sprayed on concrete. Stitched into fabric. One section, two plain lines. The first goes on as spray
 * and clears to solid black; the second is filled in thread by thread. Both end as ordinary text.
 */
import { createReveal, type Kind, type Reveal } from '../reveal'; import { canvas, still } from './quad';
export function mountSaid(host: HTMLElement, img: (n: string) => string): () => void {
  if (still()) return () => {}; const lines = [...host.querySelectorAll<HTMLElement>('[data-line]')]; let dead = false, raf = 0; const open: Reveal[] = []; host.classList.add('is-waiting');
  const show = () => host.classList.remove('is-waiting'); const safe = setTimeout(show, 6000);
  const play = (r: Reveal, ms: number) => new Promise<void>(ok => { const t0 = performance.now(); const f = (n: number) => { if (dead) return; const k = Math.min(1, Math.max(0, (n - t0) / ms)); r.set(k); k < 1 ? raf = requestAnimationFrame(f) : ok(); }; raf = requestAnimationFrame(f); });
  const ready = Promise.all(lines.map(async l => { const kind = l.dataset.line as Kind, c = canvas(l, 'said-ink', false), r = await createReveal(c, { kind, map: img(`said-${kind}-map.webp`) }); if (!r) throw 0; if (dead) r.destroy(); else open.push(r); r.set(0); return { l, c, r }; }));
  const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect(); ready.then(async all => { clearTimeout(safe); for (const [i, x] of all.entries()) { await play(x.r, i ? 2600 : 2100); if (dead) return; x.l.classList.add('is-set'); x.c.remove(); x.r.destroy(); } show(); }).catch(() => { lines.forEach(l => l.querySelector('canvas')?.remove()); show(); }); }, { threshold: .55 }); io.observe(host.querySelector('[data-lines]')!);
  return () => { dead = true; clearTimeout(safe); cancelAnimationFrame(raf); io.disconnect(); open.forEach(r => r.destroy()); lines.forEach(l => l.querySelector('canvas')?.remove()); show(); };
}

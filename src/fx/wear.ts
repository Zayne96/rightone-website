/* Wear a name. He stands with his back to you and changes tee as you scroll, or as you choose a name. */
import { clamp, still } from './quad';
export function mountWear(host: HTMLElement): () => void {
  const figs = [...host.querySelectorAll<HTMLElement>('[data-fig]')], names = [...host.querySelectorAll<HTMLElement>('[data-name-to]')]; let cur = -1, hold = false, z = 1; const calm = still(); if (!calm) host.classList.add('is-live');
  const show = (i: number) => { if (i === cur) return; cur = i; figs.forEach((f, k) => { if (k === i) { f.style.zIndex = String(++z); f.classList.remove('is-on'); void f.offsetWidth; f.classList.add('is-on'); } }); names.forEach((n, k) => n.classList.toggle('is-on', k === i)); };
  const scroll = () => { if (hold) return; const b = host.getBoundingClientRect(); show(calm ? 0 : Math.min(figs.length - 1, Math.floor(clamp(-b.top / Math.max(1, b.height - innerHeight)) * figs.length * .999))); };
  const on = names.map((n, i) => { const a = () => { hold = true; show(i); }, o = () => { hold = false; }; n.addEventListener('pointerenter', a); n.addEventListener('focus', a); n.addEventListener('pointerleave', o); n.addEventListener('blur', o); return () => { n.removeEventListener('pointerenter', a); n.removeEventListener('focus', a); n.removeEventListener('pointerleave', o); n.removeEventListener('blur', o); }; });
  scroll(); addEventListener('scroll', scroll, { passive: true }); return () => { removeEventListener('scroll', scroll); on.forEach(f => f()); host.classList.remove('is-live'); };
}
/* Photos settle into their frames as they arrive. */
export function mountPics(root: ParentNode): () => void {
  if (still()) return () => {}; const p = [...root.querySelectorAll<HTMLElement>('.pic-img')]; let raf = 0; const run = () => { raf = 0; for (const i of p) { const b = i.parentElement!.getBoundingClientRect(); if (b.bottom < -80 || b.top > innerHeight + 80) continue; const k = clamp((innerHeight - b.top) / (innerHeight + b.height)); i.style.transform = `scale(${(1.16 - .10 * k).toFixed(4)}) translateY(${((k - .5) * -3.4).toFixed(2)}%)`; } }; const kick = () => { raf ||= requestAnimationFrame(run); };
  run(); addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick); return () => { cancelAnimationFrame(raf); removeEventListener('scroll', kick); removeEventListener('resize', kick); };
}

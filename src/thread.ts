/*
 * One gold thread for three values. It comes in from the edge, parts to go round each word, closes
 * behind it, passes through the star and carries on. Scrolling pulls it through once; then it stays.
 * Without this script the thread is simply there, complete.
 */
export function mountThread(host: HTMLElement): () => void {
  const parts = [...host.querySelectorAll<HTMLElement>('[data-pull]')]; let spans: [number, number][] = [], cur = 0, raf = 0, dead = false;
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  const size = () => { const w = parts.map(e => Math.max(1, e.getBoundingClientRect().width) * (e.dataset.pull === 'word' ? 1.25 : 1)), all = w.reduce((a, b) => a + b, 0); let at = 0; spans = w.map(v => { const a = at / all; at += v; return [a, at / all]; }); };
  const put = () => parts.forEach((e, i) => e.style.setProperty('--d', clamp((cur - spans[i][0]) / (spans[i][1] - spans[i][0])).toFixed(4)));
  const goal = () => { const b = host.getBoundingClientRect(), tall = Math.min(b.height, innerHeight * .8); return clamp((innerHeight * .86 - b.top - b.height * .12) / (tall * .55 + innerHeight * .22)); };
  const tick = () => { const g = Math.max(cur, goal()); cur += (g - cur) * .09; if (g - cur < .0008) cur = g; put(); raf = cur < g && !dead ? requestAnimationFrame(tick) : 0; };
  const kick = () => { if (!raf && cur < 1 && !dead) raf = requestAnimationFrame(tick); }; const re = () => { size(); put(); kick(); };
  size(); put(); host.classList.add('is-pulling'); kick(); addEventListener('scroll', kick, { passive: true }); addEventListener('resize', re);
  return () => { dead = true; cancelAnimationFrame(raf); removeEventListener('scroll', kick); removeEventListener('resize', re); host.classList.remove('is-pulling'); parts.forEach(e => e.style.removeProperty('--d')); };
}

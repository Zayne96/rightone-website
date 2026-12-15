/* Reworked from React Bits "Threads" (reactbits.dev, MIT + Commons Clause).
   Changed: ninety white lines at an angle become nine strands of one gold thread. They are twisted tight on the
   left, loosen slightly to the right, shade like spun cotton, and bow when the pointer comes close, then pull straight. */
import { useEffect, useRef } from 'react';
import { calm } from '../reveal';
export default function GoldThreads({ level = .5 }: { level?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!, x = c.getContext('2d'); if (!x) return; const still = calm();
    let w = 0, h = 0, raf = 0, on = false, t = 0, mx = .5, my = .5, pull = 0, want = 0; const N = 9;
    const size = () => { const d = Math.min(devicePixelRatio || 1, 2); w = c.clientWidth; h = c.clientHeight; c.width = w * d; c.height = h * d; x.setTransform(d, 0, 0, d, 0, 0); draw(); };
    const draw = () => {
      x.clearRect(0, 0, w, h); pull += (want - pull) * .07;
      for (let i = 0; i < N; i++) {
        const k = i / (N - 1) - .5; x.beginPath();
        for (let px = -10; px <= w + 10; px += 8) {
          const u = px / w, loose = .0035 + Math.pow(u, 2.2) * .05;
          const small = w < 760, base = level + (small ? .08 : 0) + (small ? .07 : .2) * Math.sin(u * 3.4 + .5 + t * .05) * (1 - .25 * u) + .03 * Math.sin(u * 8 + t * .11);
          const tw = Math.sin(u * w * .035 + i * 1.7) * .0022;
          const bow = Math.exp(-Math.pow((u - mx) * 5, 2)) * (my - base) * .55 * pull;
          const y = (base + bow + k * loose * 2 + tw + k * u * .04 * Math.sin(t * .13 + i)) * h; px < -5 ? x.moveTo(px, y) : x.lineTo(px, y);
        }
        x.lineWidth = i % 3 === 1 ? 1.5 : 1; x.strokeStyle = ['#C9A74C', '#E3C778', '#8F7330'][i % 3]; x.globalAlpha = .55 + .4 * (1 - Math.abs(k) * 1.4); x.stroke();
      }
      x.globalAlpha = 1;
    };
    const tick = () => { t += .03; draw(); raf = on ? requestAnimationFrame(tick) : 0; };
    const ro = new ResizeObserver(size); ro.observe(c);
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf && !still) raf = requestAnimationFrame(tick); }); io.observe(c);
    const host = c.parentElement!; const move = (e: PointerEvent) => { const r = c.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width; my = (e.clientY - r.top) / r.height; want = 1; }; const out = () => { want = 0; };
    host.addEventListener('pointermove', move); host.addEventListener('pointerleave', out);
    return () => { on = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); host.removeEventListener('pointermove', move); host.removeEventListener('pointerleave', out); };
  }, [level]);
  return <canvas ref={ref} className="threads" aria-hidden="true" />;
}

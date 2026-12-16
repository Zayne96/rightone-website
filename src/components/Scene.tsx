import { useEffect, useRef } from 'react'; import { img } from '../data'; import type { Paths } from '../scenes';
/** The set pieces are plain HTML shared with the Gridline edition (src/scenes.ts). This puts one on the page and starts its effect. */
export const paths: Paths = { img, to: r => { const [a, h] = r.split('#'); return `#${a || '/'}${h ? `?to=${h}` : ''}`; } };
export default function Scene({ html, mount }: { html: string; mount?: (el: HTMLElement) => () => void }) {
  const ref = useRef<HTMLDivElement>(null); useEffect(() => mount?.(ref.current!.firstElementChild as HTMLElement), [html, mount]);
  return <div ref={ref} style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: html }} />;
}

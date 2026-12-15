import type { ReactNode } from 'react';
/* Temporary blocks, drawn as paper pattern pieces: the stage a garment is at before it is finished.
   Delete the <Placeholder> and drop in an <img> when the real photo arrives. */
export default function Placeholder({ what, note, shape = 'back', dark = false, className = '' }: { what: string; note?: string; shape?: 'back' | 'detail' | 'scene'; dark?: boolean; className?: string }) {
  return <figure className={`ph ${dark ? 'ph-dark' : ''} ${className}`}>
    <svg viewBox="0 0 400 420" preserveAspectRatio="xMidYMid meet" aria-hidden="true" fill="none" stroke="currentColor">
      {shape === 'back' && <>
        <path d="M150 62 Q200 88 250 62 L318 88 L378 196 L318 226 L302 196 L306 384 L94 384 L98 196 L82 226 L22 196 L82 88 Z" strokeWidth="1.6" />
        <path d="M155 74 Q200 98 245 74 L311 99 L363 192 L323 212 L291 160 L295 373 L105 373 L109 160 L77 212 L37 192 L89 99 Z" strokeWidth="1.1" strokeDasharray="7 5" />
        <path d="M200 150 V330 M194 160 L200 148 L206 160 M194 320 L200 332 L206 320" strokeWidth="1.1" />
        <path d="M98 240 l-9 0 M302 240 l9 0 M200 384 l0 -9 M118 76 l5 8 M282 76 l-5 8" strokeWidth="1.6" />
        <rect x="140" y="112" width="120" height="150" strokeWidth="1" strokeDasharray="2 5" />
      </>}
      {shape === 'detail' && <>
        {Array.from({ length: 15 }, (_, i) => <path key={i} d={`M${40 + i * 22} 60 V360`} strokeWidth=".7" opacity=".5" />)}{Array.from({ length: 14 }, (_, i) => <path key={'h' + i} d={`M40 ${60 + i * 23} H348`} strokeWidth=".7" opacity=".5" />)}
        <circle cx="194" cy="210" r="92" strokeWidth="1.6" /><circle cx="194" cy="210" r="82" strokeWidth="1.1" strokeDasharray="7 5" />
      </>}
      {shape === 'scene' && <>
        <path d="M70 384 V190 A90 90 0 0 1 250 190 V384" strokeWidth="1.6" /><path d="M84 384 V190 A76 76 0 0 1 236 190 V384" strokeWidth="1.1" strokeDasharray="7 5" />
        <path d="M292 384 V96 H352 V384 M280 96 H364 M280 82 H364 M304 110 V384 M322 110 V384 M340 110 V384" strokeWidth="1.1" /><path d="M30 384 H380" strokeWidth="1.6" />
      </>}
    </svg>
    <figcaption><b>Placeholder</b><span>{what}</span>{note && <small>{note}</small>}</figcaption>
  </figure>;
}
export function Price({ value, big }: { value: number | null; big?: boolean }) {
  if (value !== null) return <span className={`price ${big ? 'price-big' : ''}`}>{new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR', maximumFractionDigits: 0 }).format(value)}</span>;
  return <span className={`price price-ph ${big ? 'price-big' : ''}`}><span aria-hidden="true">R000</span><small>Placeholder price</small></span>;
}
export const Todo = ({ children }: { children: ReactNode }) => <div className="todo"><b>Placeholder</b><div>{children}</div></div>;

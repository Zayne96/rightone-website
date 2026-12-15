import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Slug } from './data';
/* The commerce layer. Pages only ever call these functions, so a real shop can replace the inside later. */
export interface Line { slug: Slug; size: string; qty: number }
interface Bag { lines: Line[]; count: number; open: boolean; setOpen(b: boolean): void; add(l: Line): void; setQty(slug: Slug, size: string, qty: number): void }
const C = createContext<Bag>(null!);
export const useBag = () => useContext(C);
const KEY = 'rightone-bag';
export function BagProvider({ children }: { children: ReactNode }) {
  const [lines, set] = useState<Line[]>(() => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } });
  const [open, setOpen] = useState(false);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch { /* private mode */ } }, [lines]);
  const same = (a: Line, s: Slug, z: string) => a.slug === s && a.size === z;
  return <C.Provider value={{ lines, open, setOpen, count: lines.reduce((n, l) => n + l.qty, 0),
    add: l => { set(x => x.some(y => same(y, l.slug, l.size)) ? x.map(y => same(y, l.slug, l.size) ? { ...y, qty: Math.min(9, y.qty + l.qty) } : y) : [...x, l]); setOpen(true); },
    setQty: (s, z, q) => set(x => q < 1 ? x.filter(y => !same(y, s, z)) : x.map(y => same(y, s, z) ? { ...y, qty: Math.min(9, q) } : y)) }}>{children}</C.Provider>;
}

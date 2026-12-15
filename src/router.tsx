import { flushSync } from 'react-dom'; import { createContext, useContext, useEffect, useState, type AnchorHTMLAttributes, type ReactNode } from 'react';
const read = () => { const h = location.hash.replace(/^#/, '') || '/'; return h.startsWith('/') ? h : '/'; };
const Ctx = createContext('/');
export function Router({ children }: { children: ReactNode }) {
  const [p, set] = useState(read);
  useEffect(() => { const f = () => { const go = () => flushSync(() => set(read())); if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(go); else go(); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  return <Ctx.Provider value={p}>{children}</Ctx.Provider>;
}
/** "/values?to=loyalty" gives { path: "/values", to: "loyalty" } */
export const useRoute = () => { const [path, q] = useContext(Ctx).split('?'); return { path, to: new URLSearchParams(q).get('to') }; };
export const Link = ({ to, ...r }: { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) => <a href={`#${to}`} {...r} />;

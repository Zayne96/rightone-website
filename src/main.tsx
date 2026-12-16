import { StrictMode, useEffect, useLayoutEffect } from 'react'; import { createRoot } from 'react-dom/client'; import Lenis from 'lenis'; import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './style.css'; import './scenes.gen.css'; import { mountPics } from './fx/wear'; import { Router, useRoute } from './router'; import { BagProvider } from './bag'; import { BagDrawer, Footer, Header } from './components/Chrome'; import { tees } from './data'; import { calm } from './reveal';
import Home from './pages/Home'; import { Product, Shop } from './pages/Shop'; import { About, Values } from './pages/Story'; import { Contact, Info, isInfo, Lost } from './pages/Other';
let lenis: Lenis | null = null;
const titles: Record<string, string> = { '/': 'RightOne | Premium streetwear from Cape Town', '/shop': 'Shop | RightOne', '/about': 'Our Story | RightOne', '/values': 'Our Values | RightOne', '/contact': 'Contact | RightOne' };
function App() {
  const { path, to } = useRoute(); const tee = tees.find(t => path === `/shop/${t.slug}`);
  useEffect(() => { if (calm()) return; lenis = new Lenis({ lerp: .13, smoothWheel: true, prevent: n => !!n.closest?.('dialog') }); lenis.on('scroll', ScrollTrigger.update); let r = 0; const f = (t: number) => { lenis?.raf(t); r = requestAnimationFrame(f); }; r = requestAnimationFrame(f); return () => { cancelAnimationFrame(r); lenis?.destroy(); lenis = null; }; }, []);
  useLayoutEffect(() => { document.title = tee ? `${tee.name} tee | RightOne` : titles[path] ?? 'RightOne'; const go = () => { const el = to && document.getElementById(to); const y = el ? el.getBoundingClientRect().top + scrollY : 0; lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y); }; go(); const t = setTimeout(() => { if (to) go(); ScrollTrigger.refresh(); }, 350); return () => clearTimeout(t); }, [path, to]);
  const page = path === '/' ? <Home /> : path === '/shop' ? <Shop /> : tee ? <Product key={tee.slug} t={tee} /> : path === '/about' ? <About /> : path === '/values' ? <Values /> : path === '/contact' ? <Contact /> : isInfo(path) ? <Info path={path} /> : <Lost />;
  useEffect(() => mountPics(document), [path]);
  return <><Header /><main id="main" tabIndex={-1} key={path}>{page}</main><Footer /><BagDrawer /></>;
}
createRoot(document.getElementById('root')!).render(<StrictMode><Router><BagProvider><App /></BagProvider></Router></StrictMode>);

// Builds ../gridline (a normal static site) and, with --single, self-contained pages in ../gridline-single.
import { build } from 'esbuild'; import { cpSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'; import { pages } from './pages.ts';
const root = new URL('../', import.meta.url).pathname, out = root + 'gridline/'; mkdirSync(out, { recursive: true });
cpSync(root + 'public', out, { recursive: true, filter: s => !s.endsWith('ornament.webp') }); 
// the shared set-piece styles go in with the matching Gridline breakpoint; the React edition gets its own copy
const [sBase, s767, sFx] = readFileSync(root + 'src/scenes.css', 'utf8').split(/\/\*@\w+\*\/\n/); { const c = readFileSync(root + 'gridline-src/style.css', 'utf8'), a = c.indexOf('@media (max-width: 991px)'), b = c.indexOf('@media (max-width: 767px) {\n') + 28; writeFileSync(out + 'style.css', c.slice(0, a) + sBase + c.slice(a, b) + s767 + c.slice(b) + '\n' + sFx); writeFileSync(root + 'src/scenes.gen.css', `/* made from scenes.css by gridline-src/build.mjs */\n${sBase}@media (max-width: 767px) {\n${s767}}\n${sFx}`.replaceAll('url(img/', 'url(/img/')); }
 cpSync(root + 'gridline-src/host', out, { recursive: true });
await build({ entryPoints: [root + 'gridline-src/site.ts'], bundle: true, minify: false, format: 'iife', target: 'es2021', outfile: out + 'site.js', charset: 'utf8' });
await build({ entryPoints: [root + 'gridline-src/chain.ts'], bundle: true, minify: true, format: 'iife', target: 'es2021', outfile: out + 'chain.js', charset: 'utf8', loader: { '.svg': 'text' } });
for (const [n, h] of Object.entries(pages)) writeFileSync(out + n, h);
if (process.argv.includes('--single')) {
  const dir = root + 'gridline-single/', small = root + 'gridline-single-img/'; mkdirSync(dir, { recursive: true }); const type = { webp: 'image/webp', png: 'image/png', woff2: 'font/woff2', svg: 'image/svg+xml' };
  const uri = n => { const s = small + n.split('/').pop(), f = existsSync(s) ? s : out + n; return `data:${type[n.split('.').pop()]};base64,${readFileSync(f).toString('base64')}`; };
  const css = readFileSync(out + 'style.css', 'utf8').replace(/url\(((?:img|fonts)\/[^)]+)\)/g, (_, n) => `url(${uri(n)})`), js = readFileSync(out + 'site.js', 'utf8').replace(/<\/script/gi, '<\\/script');
  for (const [n, h] of Object.entries(pages)) { const need = new Set(); if (h.includes('data-spray')) need.add('spray-map.png'); if (h.includes('data-sew')) ['emblem-chalk.webp', 'emblem-sewn.webp', 'emblem-map.png'].forEach(x => need.add(x)); if (h.includes('data-tag')) need.add('rightone-ink.webp'); const p = /data-print="([^"]+)"/.exec(h)?.[1]; if (p) [`${p}-blank.webp`, `${p}-back.webp`, `${p}-map.png`].forEach(x => need.add(x));
    const assets = `<script>window.RO_ASSETS=${JSON.stringify(Object.fromEntries([...need].map(x => [x, uri('img/' + x)])))}</script>\n`;
    writeFileSync(dir + n, h.replace('<link rel="stylesheet" href="style.css">', () => `<style>\n${css}</style>`).replace('<link rel="icon" href="favicon.svg" type="image/svg+xml">\n', '').replace(/src="(img\/[^"]+)"/g, (_, x) => `src="${uri(x)}"`).replace('<script src="site.js" defer></script>', () => `${assets}<script>\n${js}</script>`)); } }

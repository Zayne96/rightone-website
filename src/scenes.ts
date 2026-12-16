/*
 * The set pieces, written once and used by both editions. Each is complete and readable as plain
 * HTML; the scripts in src/fx bring it to life when the browser can.
 */
import { tees, values } from './data.ts';
export interface Paths { img: (n: string) => string; to: (route: string) => string }
export type ChainWords = Record<string, { w: number; h: number; t: string; b: string; k: number; dx: number; dy: number; l: number; r: number; d: string[] }>;
/** A stand-in photo. Swap the file and delete the caption when the real one arrives. */
export const pic = (p: Paths, cls: string, file: string, w: number, h: number, alt: string, tag = 'Placeholder') => `<figure class="pic ${cls}">
  <img class="pic-img" src="${p.img(file)}" width="${w}" height="${h}" loading="lazy" alt="${alt}">
  <figcaption class="pic-tag">${tag}</figcaption>
</figure>`;
export const said = () => `<section class="said" data-said>
  <div class="said-lines" data-lines>
    <p class="said-top bl" data-line="spray">Sprayed on concrete.</p>
    <p class="said-end bl" data-line="stitch">Stitched into fabric.</p>
  </div>
</section>`;
const STAR = '<svg class="star" viewBox="0 0 10 10" aria-hidden="true"><path d="M5 0 6.3 3.7 10 5 6.3 6.3 5 10 3.7 6.3 0 5 3.7 3.7Z" fill="currentColor"/></svg>';
export const strip = (p: Paths, W: ChainWords) => `<section class="vals" data-chain>
  <div class="vals-pin">
    <h2 class="sr">Our values</h2>
    <ul class="vals-list" role="list">
${values.map((v, i) => { const o = W[v.id]; return `      <li class="vals-item" style="--l:${o.l};--r:${o.r}">
${i ? `        <span class="vals-star">${STAR}</span>\n` : ''}        <span class="vals-tie"></span>
        <a class="vals-link" href="${p.to('/values#' + v.id)}">
          <svg class="vals-word vals-${v.id}" viewBox="0 0 ${o.w} ${o.h}" role="img" aria-label="${v.word}" data-plate="${v.id}"><g fill="currentColor" fill-rule="evenodd" transform="translate(${o.dx} ${o.dy}) scale(${o.k})">${o.d.map(x => `<path d="${x}"/>`).join('')}</g><g fill="none" stroke="#C9A74C" stroke-width="7" stroke-linejoin="round"><path d="${o.t}"/><path d="${o.b}"/></g></svg>
          <span class="vals-text">${v.line.includes('. ') ? v.line.replace('. ', '.<br>') : v.line.replace(' carry', '<br>carry')}</span>
        </a>
        <span class="vals-tie vals-tie-out"></span>
      </li>`; }).join('\n')}
    </ul>
  </div>
</section>`;
export const sunHead = () => `<header class="sun" data-sun>
  <h1 class="sun-title bl" data-face="title">Our Values</h1>
  <p class="sun-sub sc" data-face="sub">A standard for life.</p>
</header>`;
export const pour = (p: Paths) => `<section class="pour" data-pour>
  <p class="sr">Stay True. Stay Righteous.</p>
  <div class="cast" data-cast><img class="cast-still" src="${p.img('script-gold.webp')}" width="2600" height="382" loading="lazy" alt=""></div>
  <a class="btn btn-gold" href="${p.to('/shop')}">Shop the Collection</a>
</section>`;
export const wear = (p: Paths) => `<section class="wear" data-wear>
  <div class="wear-pin">
    <div class="wear-figs" aria-hidden="true">
${tees.map((t, i) => `      <img class="wear-fig${i ? '' : ' is-on'}" data-fig src="${p.img(`wear-${t.slug}.webp`)}" width="1190" height="1190" loading="lazy" alt="">`).join('\n')}
    </div>
    <div class="wear-text">
      <h2 class="wear-title bl">Wear a name that means something to you.</h2>
      <p class="wear-script sc">Stay True. Stay Righteous.</p>
      <ul class="wear-names" role="list">
${tees.map((t, i) => `        <li><a class="wear-name${i ? '' : ' is-on'}" data-name-to href="${p.to(`/shop/${t.slug}`)}">${t.name}</a></li>`).join('\n')}
      </ul>
      <div class="close-btns">
        <a class="close-btn btn btn-gold" href="${p.to('/shop')}">Shop the Collection</a>
        <a class="close-btn btn btn-line" href="${p.to('/#list')}">Join the Righteous List</a>
      </div>
    </div>
  </div>
</section>`;

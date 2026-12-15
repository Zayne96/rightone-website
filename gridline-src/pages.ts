// Writes the Gridline edition: one plain HTML file per page. Run: node gridline-src/build.mjs
import { readFileSync } from 'node:fs';
import { tees, sizes, chart, nav, socials, values, type Tee } from '../src/data.ts';
import { siFacebook, siInstagram, siTiktok, siYoutube } from 'simple-icons';
const icon: Record<string, { path: string }> = { Instagram: siInstagram, Facebook: siFacebook, TikTok: siTiktok, YouTube: siYoutube };
const svg = (n: string) => { const [, w, h] = /viewBox="\S+ \S+ (\S+) (\S+)"/.exec(readFileSync(new URL(`../public/img/${n}.svg`, import.meta.url), 'utf8'))!; return `<img class="mark" src="img/${n}.svg" width="${Math.round(+w)}" height="${Math.round(+h)}" alt="">`; };
const file: Record<string, string> = { '/': 'index.html', '/shop': 'shop.html', '/about': 'about.html', '/values': 'values.html', '/contact': 'contact.html' };
const price = (cls = '') => `<p class="${cls ? cls + ' ' : ''}price"><span class="price-amount">R000</span> <span class="price-note">Placeholder price</span></p>`.replace('</span> <span', '</span><span');
const art: Record<string, string> = {
  back: '<path d="M150 62 Q200 88 250 62 L318 88 L378 196 L318 226 L302 196 L306 384 L94 384 L98 196 L82 226 L22 196 L82 88 Z" stroke-width="1.6"/><path d="M155 74 Q200 98 245 74 L311 99 L363 192 L323 212 L291 160 L295 373 L105 373 L109 160 L77 212 L37 192 L89 99 Z" stroke-width="1.1" stroke-dasharray="7 5"/><path d="M200 150 V330 M194 160 L200 148 L206 160 M194 320 L200 332 L206 320" stroke-width="1.1"/><rect x="140" y="112" width="120" height="150" stroke-dasharray="2 5"/>',
  detail: Array.from({ length: 15 }, (_, i) => `<path d="M${40 + i * 22} 60 V360" stroke-width=".7" opacity=".5"/>`).join('') + Array.from({ length: 14 }, (_, i) => `<path d="M40 ${60 + i * 23} H348" stroke-width=".7" opacity=".5"/>`).join('') + '<circle cx="194" cy="210" r="92" stroke-width="1.6"/><circle cx="194" cy="210" r="82" stroke-width="1.1" stroke-dasharray="7 5"/>',
  scene: '<path d="M70 384 V190 A90 90 0 0 1 250 190 V384" stroke-width="1.6"/><path d="M84 384 V190 A76 76 0 0 1 236 190 V384" stroke-width="1.1" stroke-dasharray="7 5"/><path d="M292 384 V96 H352 V384 M280 96 H364 M280 82 H364 M304 110 V384 M322 110 V384 M340 110 V384" stroke-width="1.1"/><path d="M30 384 H380" stroke-width="1.6"/>'
};
const ph = (cls: string, shape: string, what: string, note: string, dark = false) => `<figure class="${cls} ph${dark ? ' ph-dark' : ''}">
  <svg class="ph-art" viewBox="0 0 400 420" fill="none" stroke="currentColor" aria-hidden="true">${art[shape]}</svg>
  <figcaption class="ph-cap${dark ? ' ph-cap-dark' : ''}">
    <span class="ph-tag${dark ? ' ph-tag-dark' : ''}">Placeholder</span>
    <span class="ph-what">${what}</span>
    <span class="ph-note${dark ? ' ph-note-dark' : ''}">${note}</span>
  </figcaption>
</figure>`;
const todo = (t: string, cls = '') => `<div class="${cls ? cls + ' ' : ''}todo">
  <span class="ph-tag">Placeholder</span>
  <p>${t}</p>
</div>`;
const social = (cls = '') => `<ul class="${cls ? cls + ' ' : ''}socials">
${socials.map(([n, u]) => `  <li><a class="social" href="${u}" target="_blank" rel="noreferrer" aria-label="RightOne on ${n}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="${icon[n].path}" fill="currentColor"/></svg></a></li>`).join('\n')}
</ul>`;
const drawn = (id: string, dark: boolean) => readFileSync(new URL(`../public/img/word-${id}${dark ? '-bone' : ''}.svg`, import.meta.url), 'utf8').replace('<svg ', `<svg class="value-img value-img-${id}" role="img" aria-label="${id[0].toUpperCase() + id.slice(1)}" `);
const STAR = '<svg class="star" viewBox="0 0 10 10" aria-hidden="true"><path d="M5 0 6.3 3.7 10 5 6.3 6.3 5 10 3.7 6.3 0 5 3.7 3.7Z" fill="currentColor"/></svg>';
const strip = JSON.parse(readFileSync(new URL('../src/values-strip.json', import.meta.url), 'utf8'));
const sewnWord = (id: string, word: string) => { const o = strip[id], d = [...readFileSync(new URL(`../public/img/word-${id}.svg`, import.meta.url), 'utf8').matchAll(/<path d="([^"]+)"/g)].map(m => m[1]); return `<svg class="vals-word vals-${id}" viewBox="0 0 ${o.w} ${o.h}" role="img" aria-label="${word}" data-pull="word"><g fill="currentColor" fill-rule="evenodd" transform="translate(${o.dx} ${o.dy}) scale(${o.k})">${d.map(x => `<path d="${x}"/>`).join('')}</g><g class="vals-gold" fill="none" stroke="#C9A74C" stroke-width="7" stroke-linejoin="round"><path pathLength="1" d="${o.t}"/><path pathLength="1" d="${o.b}"/></g></svg>`; };
const header = (cur: string) => `<div class="strip"><span>Stay True.</span><svg class="star" viewBox="0 0 10 10" aria-hidden="true"><path d="M5 0 6.3 3.7 10 5 6.3 6.3 5 10 3.7 6.3 0 5 3.7 3.7Z" fill="currentColor"/></svg><span>Stay Righteous.</span></div>
<header class="head" data-head>
  <a class="skip" href="#main">Skip to content</a>
  <button class="menu-btn plain" type="button" data-menu>Menu</button>
  <nav class="head-nav" aria-label="Main">
${nav.map(([n, to]) => `    <a class="head-link st" href="${file[to]}"${to === cur ? ' aria-current="page"' : ''}>${n}</a>`).join('\n')}
  </nav>
  <a class="head-logo" href="index.html" aria-label="RightOne, home">${svg('wordmark-gold')}</a>
  <div class="head-right">
    ${social('head-socials')}
    <button class="cart-btn plain" type="button" data-cart><span>Cart</span><span class="cart-count" data-count>0</span></button>
  </div>
</header>`;
const help = [['Size guide', 'size-guide.html'], ['FAQ', 'faq.html'], ['Shipping and returns', 'shipping.html'], ['Privacy policy', 'privacy.html'], ['Terms', 'terms.html']];
const footer = `<footer class="foot">
  <a class="foot-logo" href="index.html" aria-label="RightOne, home">${svg('logo-gold')}</a>
  <div class="foot-cols">
    <nav class="foot-col" aria-label="Pages">
      <h2 class="foot-head">Pages</h2>
${[...nav.map(([n, to]) => [n, file[to]]), ['The Righteous List', 'index.html#list']].map(([n, h]) => `      <a class="foot-link st" href="${h}">${n}</a>`).join('\n')}
    </nav>
    <nav class="foot-col" aria-label="Help">
      <h2 class="foot-head">Help</h2>
${help.map(([n, h]) => `      <a class="foot-link st" href="${h}">${n}</a>`).join('\n')}
    </nav>
    <div class="foot-find foot-col">
      <h2 class="foot-head">Find us</h2>
      <a class="foot-link st" href="mailto:info@rightone.co.za">info@rightone.co.za</a>
      <p class="foot-place">Cape Town, Western Cape, South Africa</p>
      ${social('foot-socials')}
    </div>
  </div>
  <p class="foot-note">Design preview. Prices, stock and some photos are placeholders, and nothing can be bought yet.</p>
</footer>`;
const page = (title: string, cur: string, main: string, desc = 'RightOne is premium streetwear from Cape Town. Stay True. Stay Righteous.') => `<!DOCTYPE html>
<html lang="en-ZA">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#F3EEE5">
<meta name="description" content="${desc}">
<title>${title}</title>
<meta property="og:type" content="website">
<meta property="og:site_name" content="RightOne">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:image" content="https://zayne96.github.io/rightone-website/gridline/img/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="style.css">
<script>document.documentElement.classList.add("js")</script>
</head>
<body>
${header(cur)}
<main id="main" tabindex="-1">
${main}
</main>
${footer}
<script src="site.js" defer></script>
</body>
</html>
`;
const couplet = `<div class="said-lines" data-write>
  <p class="said-top bl">Sprayed on concrete.</p>
  <p class="said-end bl">Stitched into fabric.</p>
</div>`;
const storyLine = '<p class="story-line bl">Before RightOne was stitched into fabric, it was sprayed onto concrete.</p>';
const wayne = 'Wayne, founder of RightOne, in a black tee with a silver cross, in front of stone arches';
const home = page('RightOne | Premium streetwear from Cape Town', '/', `<div class="opening">
<section class="hero">
  <img class="hero-img" src="img/hero-wide.webp" width="1916" height="821" alt="Three men in RightOne tees, Right is Right in black, Respect in white and Cool Calm Collected in taupe, standing on stone steps in low sun">
  <img class="hero-img-tall" src="img/hero-tall.webp" width="941" height="1672" loading="lazy" alt="Three men in RightOne tees standing on stone steps in low sun">
  <div class="hero-wall">
    <h1 class="sr">RightOne. Stay True. Stay Righteous.</h1>
    <div class="spray-word" data-spray>
      <img class="spray-img" src="img/rightone-ink.webp" width="1400" height="455" alt="">
    </div>
    <img class="spray-script" src="img/script.webp" width="1267" height="168" alt="" data-script>
  </div>
  <div class="hero-cta">
    <img class="hero-orn" src="img/ornament.svg" width="266" height="42" alt="" data-orn>
    <p class="hero-text">Premium streetwear<br>for a higher standard.</p>
    <a class="hero-btn btn" href="shop.html">Shop the Collection</a>
  </div>
</section>
<section class="said">
${couplet}
</section>
</div>
<section class="sewn" data-sew>
  <div class="sewn-pin">
    <img class="sewn-img" src="img/emblem-sewn.webp" width="1672" height="941" alt="The RightOne emblem, embroidered in ivory and gold on black cloth">
    <div class="sewn-text">
      <h2 class="sewn-title bl">More Than Streetwear.</h2>
      <p class="sewn-line sc">A Standard for Life.</p>
      <a class="sewn-link btn btn-line" href="about.html">Our story</a>
    </div>
  </div>
</section>
<section class="drop">
  <div class="drop-head">
    <h2 class="drop-title bl">The collection</h2>
    <p class="drop-text">Four tees. Quiet in front, with the statement on the back.</p>
    <a class="drop-link st st-on" href="shop.html">See all four</a>
  </div>
  <ul class="rail">
${tees.map((t, i) => `    <li class="rail-item${i === 0 ? ' rail-first' : ''}${i % 2 ? ' rail-low' : ''}">
      <a class="rail-link" href="${t.slug}.html">
        <img class="rail-img" style="view-transition-name:tee-${t.slug}" src="img/${t.slug}-back.webp" width="1100" height="1100" alt="${t.name} tee, back. ${t.back}">
        <div class="rail-text">
          <p class="rail-name">${t.name}</p>
          ${price('rail-price')}
        </div>
      </a>
    </li>`).join('\n')}
  </ul>
</section>
<section class="worn">
  <div class="worn-text">
    <h2 class="worn-title bl">Worn from behind</h2>
    <p class="worn-copy">Most people will read these tees after you’ve walked past.</p>
  </div>
  ${ph('worn-a', 'back', 'Stand for Something, worn from behind', 'Full length, low sun, portrait')}
  ${ph('worn-b', 'back', 'Respect, worn from behind', 'Shoulders up, portrait')}
  ${ph('worn-c', 'detail', 'Cool Calm Collected, print close-up', 'Fabric and ink texture')}
</section>
<section class="vals" data-thread>
  <h2 class="sr">Our values</h2>
  <ul class="vals-list" role="list">
${values.map((v, i) => `    <li class="vals-item" style="--l:${strip[v.id].l};--r:${strip[v.id].r}">
${i ? `      <span class="vals-star" data-pull="star">${STAR}</span>\n` : ''}      <span class="vals-tie" data-pull="tie"></span>
      <a class="vals-link" href="values.html#${v.id}">
        ${sewnWord(v.id, v.word)}
        <span class="vals-text">${v.line.includes('. ') ? v.line.replace('. ', '.<br>') : v.line.replace(' carry', '<br>carry')}</span>
      </a>
      <span class="vals-tie vals-tie-out" data-pull="tie"></span>
    </li>`).join('\n')}
  </ul>
</section>
<section class="founder">
  <figure class="founder-pic">
    <img class="founder-img" src="img/wayne.webp" width="1122" height="1402" loading="lazy" alt="${wayne}">
    <figcaption class="caption">Wayne | Founder &amp; Creative Director</figcaption>
  </figure>
  <div class="founder-text">
    <h2 class="founder-title bl">It started with a name.</h2>
    <p class="founder-copy">While studying in Durban, Wayne was introduced to graffiti by his late cousin, Delon Moody. Its raw energy drew him in. Here was a way to take an idea, give it a shape and leave something unmistakably yours in the world.</p>
    <p class="founder-copy">Wayne chose the tag <b>RytOne</b>.</p>
    <a class="founder-btn btn btn-line" href="about.html">Our story</a>
  </div>
</section>
<div class="arch" aria-hidden="true" data-arch>
  <svg class="arch-svg" viewBox="0 0 1440 300"><path id="arch-path" d="M-120,290 Q720,40 1560,290" fill="none" stroke="none"/><text xml:space="preserve"><textPath href="#arch-path">Stay True. Stay Righteous.   Stay True.</textPath></text></svg>
</div>
<section class="list" id="list">
  <div class="list-wall" aria-hidden="true">
    <p class="list-name bl" data-name>Your name here</p>
  </div>
  <div class="list-form">
    <h2 class="list-title bl">The Righteous List</h2>
    <form class="form" novalidate data-form="list">
      <p>Be the first to hear about new collections, upcoming drops and RightOne updates.</p>
      <label class="field"><span>First name <small>(optional)</small></span><input class="input" name="first" autocomplete="given-name" maxlength="14"></label>
      <label class="field"><span>Email address</span><input class="input" name="email" type="email" autocomplete="email" data-need="Enter your email address, like name@example.com."></label>
      <label class="check"><input class="check-box" type="checkbox" name="ok" data-need="Tick the box so we know you want these emails."><span>Email me RightOne news. I can unsubscribe at any time. <a class="st st-on" href="privacy.html">Privacy policy</a></span></label>
      <button class="list-btn btn" type="submit">Join the Righteous List</button>
    </form>
    <div class="form-done" role="status" data-done hidden>
      <p>That works. This is a preview, so nothing was sent or saved. Once the email service is connected, this is where you’ll see that you’re on the list.</p>
      <button class="btn" type="button" data-again>Start again</button>
    </div>
  </div>
</section>`);
const shop = page('Shop | RightOne', '/shop', `<section class="shop">
  <div class="shop-head">
    <h1 class="shop-title bl">The collection</h1>
    <div class="shop-tools">
      <label class="shop-search"><span class="sr">Search the tees</span><input class="input" type="search" placeholder="Search the tees" data-search></label>
      <div class="seg" role="group" aria-label="Layout">
        <button class="seg-btn seg-on" type="button" aria-pressed="true" data-layout="laid">Laid out</button>
        <button class="seg-btn" type="button" aria-pressed="false" data-layout="grid">Grid</button>
      </div>
    </div>
  </div>
  <ul class="items" data-items>
${tees.map((t, i) => `    <li class="item-${['one', 'two', 'three', 'four'][i]}" data-words="${`${t.name} ${t.colour} ${t.back} ${t.front}`.toLowerCase()}">
      <a class="item-pic" href="${t.slug}.html" aria-label="${t.name}, ${t.colour}">
        <img class="item-back" style="view-transition-name:tee-${t.slug}" src="img/${t.slug}-back.webp" width="1100" height="1100" alt="">
        <img class="item-front" src="img/${t.slug}-front.webp" width="1100" height="1100" alt="">
      </a>
      <div class="item-text">
        <h2 class="item-name"><a class="st" href="${t.slug}.html">${t.name}</a></h2>
        ${price('item-price')}
        <p class="item-note">${t.colour}. Sizes and stock to be confirmed.</p>
        <button class="item-turn st plain" type="button" data-side>See the front</button>
      </div>
    </li>`).join('\n')}
  </ul>
  <div class="none" data-none hidden>
    <p>No tee matches that. Try a colour, like black, or a word from the print.</p>
    <button class="btn" type="button" data-clear>Show all four</button>
  </div>
</section>`);
const product = (t: Tee) => { const next = tees[(tees.indexOf(t) + 1) % tees.length]; return page(`${t.name} tee | RightOne`, '/shop', `<section class="prod-top" data-product="${t.slug}" data-title="${t.name}" data-colour="${t.colour}">
  <div class="stage stage-${t.slug}">
    <div class="turn" style="view-transition-name:tee-${t.slug}" data-turn>
      <div class="turn-in">
        <div class="turn-back" data-print="${t.slug}"><img class="turn-img" src="img/${t.slug}-back.webp" width="1100" height="1100" alt="${t.name} tee in ${t.colour.toLowerCase()}, back. ${t.back}"></div>
        <div class="turn-front"><img class="turn-img" src="img/${t.slug}-front.webp" width="1100" height="1100" alt="${t.name} tee, front. ${t.front}"></div>
      </div>
    </div>
    <div class="seg" role="group" aria-label="Side of the tee">
      <button class="seg-btn seg-on" type="button" aria-pressed="true" data-face="back">Back</button>
      <button class="seg-btn" type="button" aria-pressed="false" data-face="front">Front</button>
    </div>
  </div>
  <div class="buy">
    <a class="buy-up st st-on" href="shop.html">All tees</a>
    <h1 class="buy-title bl">${t.name}</h1>
    ${price('buy-price')}
    <p class="buy-text">${t.back} ${t.front}</p>
    <div class="opt">
      <h2 class="opt-head">Colour</h2>
      <p class="swatch"><span class="swatch-chip" style="background:${t.hex}"></span><span>${t.colour}</span></p>
    </div>
    <div class="opt" role="radiogroup" aria-labelledby="size-head">
      <h2 class="opt-head" id="size-head">Size</h2>
      <div class="sizes">
${sizes.map(s => `        <label class="size-opt"><input class="size-radio" type="radio" name="size" value="${s}"><span class="size-face">${s}</span></label>`).join('\n')}
      </div>
      <p class="err" role="alert" data-size-error hidden>Choose a size first.</p>
      <a class="opt-link st st-on" href="size-guide.html">Size guide</a>
    </div>
    <div class="buy-row">
      <div class="qty"><button class="qty-btn" type="button" aria-label="One less" data-less>−</button><span class="qty-num" aria-live="polite" data-qty>1</span><button class="qty-btn" type="button" aria-label="One more" data-more>+</button></div>
      <button class="buy-btn btn" type="button" data-add>Add to Cart</button>
    </div>
    <details class="fold" open>
      <summary class="fold-head">Fabric and care</summary>
      ${todo('Fabric, weight in gsm and washing instructions from Wayne.', 'fold-todo')}
    </details>
    <details class="fold fold-next">
      <summary class="fold-head">Fit</summary>
      ${todo('How it fits, and the length, width and sleeve of each size.', 'fold-todo')}
    </details>
    <details class="fold fold-next">
      <summary class="fold-head">Delivery and returns</summary>
      ${todo('Countries, costs, delivery times and the returns policy.', 'fold-todo')}
    </details>
  </div>
</section>
<section class="more" aria-label="More photos">
  ${ph('more-a', 'back', `${t.name}, worn from behind`, 'Portrait photo')}
  ${ph('more-b', 'detail', 'Print close-up', 'Ink texture')}
  ${ph('more-c', 'detail', 'Collar and crown neck label', 'Inside the neck')}
  ${ph('more-d', 'scene', `${t.name}, on location`, 'Landscape photo')}
</section>
<a class="next" href="${next.slug}.html">
  <span class="next-label">Next tee</span>
  <span class="next-name bl">${next.name}</span>
  <img class="next-img" src="img/${next.slug}-back.webp" width="1100" height="1100" loading="lazy" alt="">
</a>`, `${t.name} tee in ${t.colour.toLowerCase()} from RightOne. ${t.back}`); };
const about = page('Our Story | RightOne', '/about', `<section class="shift" data-captions="The tag on a wall in Durban|The meaning that grew with it|The name since 2023">
  <div class="shift-pin">
    <h1 class="sr">Our Story. A name worth living up to.</h1>
    <div class="tag-stage" data-tag>
      <img class="shift-logo" src="img/rightone-ink.webp" width="1400" height="455" alt="">
    </div>
    <p class="shift-caption">The name since 2023</p>
  </div>
</section>
<section class="story">
  <div class="story-head">
    <h2 class="story-title bl">Our Story</h2>
    <p class="story-sub sc">A name worth living up to.</p>
  </div>
  <div class="story-a">
    <figure class="story-pic">
      <img class="story-img" src="img/wayne.webp" width="1122" height="1402" alt="${wayne}">
      <figcaption class="caption">Wayne | Founder &amp; Creative Director</figcaption>
    </figure>
    <div class="story-text">
      ${storyLine}
      <div class="prose">
        <p>While studying in Durban, Wayne was introduced to graffiti by his late cousin, Delon Moody. Its raw energy drew him in. Here was a way to take an idea, give it a shape and leave something unmistakably yours in the world.</p>
        <p>Wayne chose the tag <b>RytOne</b>.</p>
        <p>At the time, it was a name to put on a wall. It would become an identity he carried far beyond his student days, and the beginning of the dream that would eventually become RightOne.</p>
        <p>As RytOne evolved into <b>Righteous One</b>, the meaning grew with it. Leaving a mark came with a question: what would that mark stand for?</p>
        <p>For Wayne, the answer was Respect, Loyalty and Integrity. Respect in the way you treat people. Loyalty to the people and principles that shape you. Integrity in the decisions you make when taking a shortcut would be easier.</p>
      </div>
    </div>
  </div>
  <div class="story-b">
    <div class="prose">
      <p>That creative thread ran through Righteous Designs, Righteous Photography and nearly two decades in the clothing industry. Design, imagery and clothing became different ways of expressing the same instinct: to create something with an identity of its own.</p>
      <p>In 2023, that journey became <b>RightOne</b>.</p>
      <p>Today, from Cape Town, Wayne is bringing it to life through premium streetwear rooted in the culture that first inspired him. The ambition is personal: to create clothing people feel connected to, with a visual identity they recognise and values they share.</p>
    </div>
    ${ph('story-ph', 'scene', 'Durban, RytOne tags or early sketches', 'Anything from the archive, even phone scans')}
  </div>
  <div class="story-c prose">
    <p>RightOne is for people finding their own direction. People who remember who stood beside them. People with ambitions worth pursuing and principles worth keeping as they grow.</p>
    <p>A dream that began during Wayne’s student days now carries an invitation: bring your own story, your own ambition and your own reasons for staying true.</p>
  </div>
</section>
<section class="close">
  <h2 class="close-title bl">Wear a name that means something to you.</h2>
  <p class="close-script sc">Stay True. Stay Righteous.</p>
  <div class="close-btns">
    <a class="close-btn btn btn-gold" href="shop.html">Shop the Collection</a>
    <a class="close-btn btn btn-line" href="index.html#list">Join the Righteous List</a>
  </div>
</section>`);
const photo = ['Respect: two people greeting each other', 'Loyalty: friends together on the steps', 'Integrity: hands finishing a garment'];
const valuesPage = page('Our Values | RightOne', '/values', `<header class="values-head">
  <h1 class="story-title bl">Our Values</h1>
  <p class="story-sub sc">A standard for life.</p>
</header>
${values.map((v, i) => { const d = i === 1; return `<section class="value${d ? ' value-dark' : ''}" id="${v.id}"${d ? ' data-threads="0.5"' : ''}>
  <h2 class="value-word" data-word="${v.id}">${drawn(v.id, d)}</h2>
  <p class="value-line${d ? '-left' : ''} sc">${v.line}</p>
  <div class="value-prose${d ? '-left' : ''} prose">
${v.body.map(b => `    <p>${b}</p>`).join('\n')}
  </div>
  ${ph(`value-ph${d ? '-right' : ''}`, i === 2 ? 'detail' : 'scene', photo[i], 'The photo from the mockup, as a separate file', d)}
</section>`; }).join('\n')}
<section class="close">
  <p class="close-script-big sc">Stay True. Stay Righteous.</p>
  <div class="close-btns">
    <a class="close-btn btn btn-gold" href="shop.html">Shop the Collection</a>
  </div>
</section>`);
const contact = page('Contact | RightOne', '/contact', `<section class="contact">
  <div class="contact-text">
    <h1 class="contact-title bl">Contact</h1>
    <a class="contact-mail st st-on" href="mailto:info@rightone.co.za">info@rightone.co.za</a>
    <p>Cape Town, Western Cape, South Africa</p>
    ${social('contact-socials')}
  </div>
  <div class="contact-panel">
    <form class="contact-form form" novalidate data-form="contact">
      <label class="field"><span>Name</span><input class="input" name="name" autocomplete="name" data-need="Enter your name."></label>
      <label class="field"><span>Email</span><input class="input" name="email" type="email" autocomplete="email" data-need="Enter your email address, like name@example.com."></label>
      <label class="field"><span>Enquiry type</span><select class="input" name="type"><option>General question</option><option>An order</option><option>Sizing</option><option>Press or collaboration</option></select></label>
      <label class="field"><span>Order number <small>(optional)</small></span><input class="input" name="order"></label>
      <label class="field-wide field"><span>Message</span><textarea class="input" name="message" rows="6" data-need="Write a message."></textarea></label>
      <button class="contact-btn btn" type="submit">Send message</button>
    </form>
    <div class="form-done" role="status" data-done hidden>
      <h2>Your message is ready to go</h2>
      <p>This is a preview, so nothing was sent. When the mailbox is connected, messages will go to info@rightone.co.za. Until then, please email directly.</p>
      <button class="btn" type="button" data-again>Write another message</button>
    </div>
  </div>
</section>`);
const info = (title: string, body: string) => page(`${title} | RightOne`, '', `<section class="info">
  <h1 class="info-title bl">${title}</h1>
  <div class="info-body">
    ${body}
  </div>
</section>`);
const table = `<table class="size-table">
      <thead>
        <tr><th class="size-cell" scope="col">Size</th><th class="size-cell" scope="col">Chest (in)</th><th class="size-cell" scope="col">Chest (cm)</th></tr>
      </thead>
      <tbody>
${chart.map(r => `        <tr><th class="size-cell" scope="row">${r[0]}</th><td class="size-cell">${r[1]}</td><td class="size-cell">${r[2]}</td></tr>`).join('\n')}
      </tbody>
    </table>
    <p>Wrap the tape loosely around the fullest part of your chest, just below the underarm, and keep it level. These are body measurements, not shirt measurements.</p>`;
export const pages: Record<string, string> = {
  'index.html': home, 'shop.html': shop, ...Object.fromEntries(tees.map(t => [`${t.slug}.html`, product(t)])), 'about.html': about, 'values.html': valuesPage, 'contact.html': contact,
  'size-guide.html': info('Size guide', table + '\n    ' + todo('The chart above is the one supplied. Shirt width, length, shoulder and sleeve still have to be measured.')),
  'faq.html': info('Frequently asked questions', todo('Questions and approved answers from Wayne.')), 'shipping.html': info('Shipping and returns', todo('Delivery countries, costs and times, customs duties, and how returns work.')),
  'privacy.html': info('Privacy policy', todo('Approved wording on what the shop and The Righteous List collect, and why.')), 'terms.html': info('Terms', todo('Approved store terms.')),
  '404.html': page('Page not found | RightOne', '', `<section class="lost">
  <h1 class="lost-title bl">Wrong wall.</h1>
  <p>There’s nothing at this address.</p>
  <a class="lost-btn btn" href="shop.html">Shop the Collection</a>
</section>`)
};

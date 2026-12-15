# RightOne website

Design preview for RightOne, premium streetwear from Cape Town. Nothing can be bought yet and the forms do not send anything.

- Run it: `npm install`, then `npm run dev`
- Build it: `npm run build`. The finished React site goes into `docs/`.

## Live addresses
- `https://zayne96.github.io/rightone-website/` opens the Gridline edition
- `https://zayne96.github.io/rightone-website/docs/` is the React edition

## Replacing placeholders
- **Prices:** set `price` for each tee in `src/data.ts`, as a number in rand. It updates everywhere.
- **Photos:** search for `<Placeholder` in `src/pages`. Each one says which photo belongs there.
- **Fabric, fit, delivery, policies:** search for `<Todo>` in `src/pages`.
- **Search engines:** the preview is hidden from them. Remove the `robots` line in `index.html`, `react.html` and the pages in `gridline/` at launch.

See `COMPONENTS.md` for the React Bits pieces and `NOTICE.md` for licences.

## Gridline edition
`gridline/` is the same design as plain HTML, one stylesheet and one script, made to be opened and edited in [Gridline](https://zayne96.github.io/gridline/).

- It is built from `gridline-src/` with `node gridline-src/build.mjs`. Running that again overwrites edits made in Gridline, so treat `gridline/` as the master once you start editing there.
- It is live on GitHub Pages (main branch, root folder). In Gridline, import `https://zayne96.github.io/rightone-website/gridline/`. All pages then appear in Gridline's page menu and Publish saves back here.
- Changes in `gridline/` do not reach the React version in `src/`, or the other way round.

### Temporary preview link
Connect this repository to a static host (Cloudflare Pages, Netlify or Vercel), branch `main`, no build command, and serve the `gridline` folder. `_headers` (Cloudflare, Netlify) and `vercel.json` (Vercel) let Gridline import the link and ask search engines not to list it. Remove the `X-Robots-Tag` line in `gridline-src/host/` and `gridline/` when the real site launches.

## The two big scenes
- `src/paint.ts` is the spray can on the About page. It follows the centre line of each letter (`src/strokes.ts`), rolls over old names, and sprays the supplied logo through a stencil.
- `src/thread.ts` is the values strip on the home page. One gold thread goes round Wayne's three words, the same ivory and gold as the emblem. Its path is in `src/values-strip.json`.
Both versions of the site use the same two files. With reduced motion on, they show the finished logo and the finished strip.

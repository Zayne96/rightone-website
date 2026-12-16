# RightOne website

Design preview for RightOne, premium streetwear from Cape Town. Nothing can be bought yet and the forms do not send anything.

- Run it: `npm install`, then `npm run dev`
- Build it: `npm run build`. The finished React site goes into `docs/`.

## Live addresses
- `https://zayne96.github.io/rightone-website/` opens the Gridline edition
- `https://zayne96.github.io/rightone-website/docs/` is the React edition

## Replacing placeholders
- **Prices:** set `price` for each tee in `src/data.ts`, as a number in rand. It updates everywhere.
- **Photos:** every stand-in photo is `public/img/photo-*.webp` and `public/img/wear-*.webp`. Save the real one under the same name, then delete its tag (`<Photo` in `src/pages`, `pic(` in `gridline-src/pages.ts`). The tees were rendered in Blender from the supplied prints. The three Values photos are enlarged from Wayne's mockup.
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

## The big scenes
- `src/paint.ts` is the spray can on the About page. It follows the centre line of each letter (`src/strokes.ts`), rolls over old names, and sprays the supplied logo through a stencil.
- `src/fx/chain.ts` is the values strip on the home page: Wayne's three words as nameplates on one gold chain (three.js, loaded only when the section is near).
- `src/fx/sun.ts` is the low sun on the Values page heading. `src/fx/pour.ts` pours Wayne's script in gold. `src/fx/leak.ts` is the light leak behind the Righteous List. `src/fx/wear.ts` changes the tee at the end of Our Story.
- `src/fx/said.ts` sprays the first line and stitches the second in "Sprayed on concrete. Stitched into fabric." The timing is in `public/img/said-*-map.webp`, made from the lettering itself: changing the words means making new maps.
- Their HTML is in `src/scenes.ts` and their styles in `src/scenes.css`, shared by both versions. Run `node gridline-src/build.mjs` before `npm run build`.
Both versions of the site use the same two files. With reduced motion on, they show every section finished and still.

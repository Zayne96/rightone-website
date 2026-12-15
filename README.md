# RightOne website

Design preview for RightOne, premium streetwear from Cape Town. Nothing can be bought yet and the forms do not send anything.

- Run it: `npm install`, then `npm run dev`
- Build it: `npm run build`. The finished site goes into `docs/`, which is the folder GitHub Pages serves.

## Replacing placeholders
- **Prices:** set `price` for each tee in `src/data.ts`, as a number in rand. It updates everywhere.
- **Photos:** search for `<Placeholder` in `src/pages`. Each one says which photo belongs there.
- **Fabric, fit, delivery, policies:** search for `<Todo>` in `src/pages`.
- **Search engines:** the preview is hidden from them. Remove the `robots` line in `index.html` at launch.

See `COMPONENTS.md` for the React Bits pieces and `NOTICE.md` for licences.

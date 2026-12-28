# Abdulaziz Nuri, portfolio

Source of [abdunuri.me](https://www.abdunuri.me).

*Nur* means light. The name stands in a mountain lake at dawn, and the dot of the "i" in Nuri is a small sun. As you scroll, the sun travels on, and the blocks of the name fly after it and build the next place, one for every project, until night.

## Run it

```bash
npm install
npm run dev     # http://localhost:3000
npm run lint
npm run build   # static site in out/
```

Vercel builds and deploys `main`.

## Where things are

| To change | Edit |
| --- | --- |
| Projects, skills, work, links | `src/data/index.ts` |
| Page text and order | `src/app/page.tsx` |
| The one-page overview at `/overview/`, which also prints as a CV | `src/app/overview/` |
| What each place is built of | `src/scene/shapes.ts` |
| Camera, sky, light, and the separate framing for phones | `src/scene/shots.ts` |
| How blocks fly, and how they answer the pointer | `src/scene/blocks.ts` |
| Sky, mountains and water | `src/scene/air.ts` |
| Glow, shafts of light, film tone, quiet areas behind words | `src/scene/lens.ts` |
| Scrolling, layout, input, slowing down on weak devices | `src/scene/world.ts` |
| Which devices get the light phone version | `src/scene/lite.ts` |

To add a project: add it to `projects`, add a `<Shot>` in `page.tsx`, write a shape for it, and add a shot with the same `id` at the same position in `shots.ts`, and save a 480×360 picture of it as `public/places/<id>.webp` for the overview.

All blocks are one draw call. Their places live in a texture, and the vertex shader moves them from one shape to the next. Phones and tablets draw the same places in one light pass: plain boxes lit per corner, no shadows or glow passes, and a small mirror, and a firm pixel limit. If a device still can't keep up, the scene is drawn on every second frame while the page itself keeps scrolling at full speed. Small phone chips start that way. Resolution and the mirror go next, and movement stops last. Open the page with `?fps` to see the frame rate on a device, or with `?fps=test` to let it scroll by itself and compare settings. With reduced motion turned on, the page cuts between places instead of flying. Without WebGL or JavaScript, the same content stands on painted skies.

Built with Next.js, TypeScript and Three.js. Type is Funnel Display and Funnel Sans, and `src/scene/slats.json` holds the letters of the name cut into columns from [Funnel Display](https://github.com/google/fonts/tree/main/ofl/funneldisplay) (SIL Open Font License).

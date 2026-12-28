# Abdulaziz Nuri, portfolio

Source of [abdunuri.me](https://www.abdunuri.me).

*Nur* means light. The dot of the "i" in Nuri is a small sun that leaves the name and hops through a 3D world as you scroll, from dawn to night. Every project is a model you can set going.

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
| Skies, camera and sun for each section | `src/scene/stations.ts` (keep the colours in `globals.css` in step) |
| The 3D models | `src/scene/models.ts` |
| Scrolling, light, shadows, input | `src/scene/world.ts` |

To add a project: add it to `projects`, add a station with the same `id` in the same position, and register a model for it in `world.ts`.

The page is plain HTML first. The 3D world loads afterwards, and visitors without WebGL or JavaScript get the same content on flat colours. With reduced motion turned on, the camera cuts between scenes instead of flying.

Built with Next.js, TypeScript and Three.js. `src/scene/glyphs.json` holds letter outlines from the [Anybody](https://github.com/google/fonts/tree/main/ofl/anybody) typeface (SIL Open Font License).

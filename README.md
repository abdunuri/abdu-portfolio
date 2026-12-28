# Abdulaziz Nuri, portfolio

Source of [abdunuri.me](https://www.abdunuri.me).

*Nur* means light. The page is ink on paper, and colour only shows where the small sun, the dot of the "i" in Nuri, is shining. Visitors carry it with the pointer, or drag it on a phone. Left alone, it visits each drawing and sets it going.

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
| Framing, wash colour and trees of each drawing | `src/scene/drawings.ts` |
| The 3D models behind the drawings | `src/scene/models.ts` |
| Outlines, hatching, watercolour, nightfall, the sun | `src/scene/ink.ts` |
| Where the sun goes, input, layout | `src/scene/world.ts` |

To add a project: add it to `projects`, place it in `page.tsx` with a `<Drawing id>`, add a view with the same `id`, and register a model for it in `world.ts`. Then save a still of it as `public/drawings/<id>.webp`.

The page is plain HTML first. The stills in `public/drawings` stand in until the live drawings load, and stay for visitors without WebGL or JavaScript. With reduced motion turned on, or on a computer that can't keep up, nothing moves by itself.

Built with Next.js, TypeScript and Three.js. Headings and the letter outlines in `src/scene/glyphs.json` are [Shantell Sans](https://github.com/google/fonts/tree/main/ofl/shantellsans), and the text is Alegreya Sans (both SIL Open Font License).

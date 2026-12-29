# Harsh Javeri: portfolio

Live at <https://harshjaveri.github.io>.

React, TypeScript and Vite, with three.js for the drone in the hero.

```bash
npm install
npm run dev      # local preview
npm run build    # output in dist/, host it anywhere
```

## Edit

All text, links, projects and skills are in `src/content.ts`.

Fields left empty, such as `email`, `linkedin` or a project's `year`, stay off the page.

## Publish

Every push to `main` builds the site and publishes it with GitHub Pages: see `.github/workflows/pages.yml`.
In the repository settings, Pages must have **GitHub Actions** as its source.

## Images

`public/work/<name>-800.webp` and `-1600.webp`, 4:3. To use a real photo, save it at both
sizes under the same name and change that project's `imageNote`.

The artwork is rendered by `tools/render.py` (Blender's Python module) and compressed by
`tools/optimize.py`. The quadcopter uses the geometry stored in `quadcopter_sim.SLDASM`.

## Logo

`src/components/Logo.tsx` draws the mark in the header and footer. `public/logo-light.svg` is for dark
backgrounds, `logo-dark.svg` for light ones. `favicon.svg` and the two PNGs are the browser and phone icons.

## How it is put together

| Path | What it does |
| --- | --- |
| `src/lib/drone.ts` | Hero drone: flight, lean, exploded view. Loads after the text. The mesh is `drone.bin`, made by `tools/export_drone.py` |
| `src/lib/nav.ts` | Path planning demo on the navigation project: occupancy grid, A*, path smoothing, pure pursuit |
| `src/components` | One component and one stylesheet per section |
| `src/pages` | Home and project pages, routed by `#hash` so any static host works |
| `src/styles/base.css` | Colours, type, spacing, reveal and reduced-motion rules |

## Licence

[MIT](LICENSE). If you reuse the code, please replace the name, logo, text and projects with your own.
Licences of the bundled libraries and font are in `public/third-party-licences.txt`.

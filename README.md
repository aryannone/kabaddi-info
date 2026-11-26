# Kabaddi: interactive guide

Two versions of an interactive kabaddi website built from three research documents:
- the Research Brief (points 1–4)
- the Research Contribution (points 5–9)
- the Development Report 2026 (points 10–13)

| Page | What it is |
|---|---|
| `versions.html` | Page to pick a version (the site root `/` serves the full 3D version on Vercel) |
| `full-3d.html` | **Version A**: a fixed 3D court that every chapter drives as you scroll |
| `mixed.html` | **Version B**: a 3D court at the top, then 2D diagrams and interactive tools |

Shared code lives in `shared/`:
- `content.js`: all text and data, so edit this file to change wording
- `widgets.js`: the cant game, scoreboard simulator, revival and All-Out demos, timeline and other interactive pieces
- `court3d.js`: the three.js court, players and camera
- `base.css`: colours, fonts and component styles

## Run locally
It's a static site with no build step. Serve the folder:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Deploy
Drag the folder into Netlify, or turn on GitHub Pages for the repository (deploy from the main branch, root folder).

# kabaddi-info

An interactive 3D kabaddi website built from the research brief (points 1–4) and the research contribution (points 5–8).

`full-3d.html` is the site: a fixed 3D court that every chapter drives as you scroll. On Vercel the root `/` serves it.

`play.html` (served at `/play`) is an action kabaddi match against the computer, five raids each: you steer the raider, hold your breath, make hand (×3), toe (×2) and scorpion (×1) touches, dodge dives with dubki, lion jump and frog jump (paid for with a momentum meter), stretch for the line, and time your tackles on defence. `shared/action.js` drives the raids on the 3D court; `shared/game.js` holds the match rules and can be tested on its own.

Shared code lives in `shared/`:
- `content.js`: all text and data, so edit this file to change wording
- `widgets.js`: the cant game, scoreboard simulator, revival and All-Out demos and other interactive pieces
- `action.js`: the playable raid and tackle controller used by the Play page
- `game.js`: match rules for the Play page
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

# kabaddi-info

An interactive 3D kabaddi website built from the research brief (points 1–4) and the research contribution (points 5–8).

`full-3d.html` is the site: a fixed 3D court (in Pro Kabaddi colours: blue mat, red-orange lobbies) that every chapter drives as you scroll. Chapter 3 acts out every raid move, tackle, card and foul at match speed, with slow motion at the key moment and a half-speed replay. On Vercel the root `/` serves it.

`play.html` (served at `/play`) is a timing game against the computer, five raids each. The raider and defenders move on their own; you tap arrow sequences (↑ ← → ↓, or the on-screen pad on phones) and land the last arrow on a three-colour meter: early, perfect or late. On a raid you choose each touch (hand ×3, toe ×2, scorpion ×1 once your josh reaches 60) or go home, try the bonus when six or more defenders are on the mat, and dodge tackles in slow motion. On defence you time the tackle. `shared/seq.js` runs the raids on the 3D court; `shared/game.js` holds the match rules and can be tested on its own.

Shared code lives in `shared/`:
- `content.js`: all text and data, so edit this file to change wording
- `widgets.js`: the cant game, scoreboard simulator, revival and All-Out demos and other interactive pieces
- `seq.js`: the timing game (arrow sequences, meter, choices) used by the Play page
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

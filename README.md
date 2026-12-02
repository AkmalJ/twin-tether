# Twin Tether

[![make.fun bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Twin Tether rank](https://make.fun/badge/best-arcade-game-20261201-2000/AkmalJ/twin-tether/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Twin Tether reward](https://make.fun/badge/best-arcade-game-20261201-2000/AkmalJ/twin-tether/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An original neon arena arcade game for the make.fun bounty
[Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000).

**Two ships. One beam. No guns.** You steer the cyan ship; the magenta ship is
your mirror image through the arena centre, and the glowing tether between
them is your only weapon. Drag the beam through hostiles to cut them — but
never let one touch either ship.

## How to play

- **WASD / arrow keys** steer the cyan ship; the **mouse** works too (ship A chases your pointer)
- **Enter** start / retry · **P** pause · **M** mute
- Hostiles: red **Seekers** hunt the cyan ship, orange **Drifters** hunt the magenta one,
  green **Splitters** break into two Splitlings, and the **Hexwarden** boss guards every 5th wave
- Kills build a **combo chain** (up to x9). Drops grant **WIDE** tether, **AEGIS** shield,
  **CHRONO** slow-motion and rare **+LIFE**
- 3 lives. The HUD keeps score top-centre, lives top-left, wave top-right, and a
  game-over screen with your final score and run stats

## Run it

The game is plain static files — serve the folder and open it in desktop Chrome:

```
node -e "require('http').createServer((q,s)=>{const f=require('fs'),p=require('path');const u=q.url.split('?')[0];const file=p.join('game',u==='/'?'index.html':u);f.readFile(file,(e,d)=>{if(e){s.statusCode=404;s.end()}else{s.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':'text/html');s.end(d)}})}).listen(8080)"
```

then visit http://localhost:8080 — no network requests, no build step, all art
and sound are generated in code (canvas + WebAudio synth).

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored
`vendor/makefun-game.ts` library:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are deterministic renders of the game's own staged states —
open `game/index.html?shot=title|wave3|boss|over` to reproduce them.

## License

MIT — see `LICENSE`.

# Monsoon Quadrupole

An HTML5 Canvas 2D electromagnetic physics game set across rain-soaked monsoon landscapes. Steer through curved water channels, flip individual and simultaneous quadrupole polarities, ride X-PINCH and amber Z-PINCH fields, manage rising tides and muddy runoff hazards, and guide ions to the sanctuary vortex.

## Play Locally

Open `index.html` directly in any modern browser, or serve the folder with any static server:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Levels

1. **Calm Terrace** — Beginner-friendly starter level with one wide collector channel, two opposing quadrupole poles, and three aligned rain-cores.
2. **Split Lane Monsoon** — Two curved collector channels divided by a central splitter island, three quadrupole poles, F-key ion routing, and muddy runoff hazards.
3. **Horseshoe Bend Monsoon** — Sharp horseshoe-shaped channel around a rock peninsula, three high-strength poles, faster ions, curvature compensation, complex runoff hazards, and an F-key spillway diversion gate.

## Controls

| Input | Action |
|---|---|
| `WASD` / `Arrow Keys` | Steer |
| `Space` / Click empty space / Right-click | Flip player polarity (`+` / `−`) |
| `1` – `4` / Click pole | Toggle individual quadrupole pole polarity |
| `E` / `Q` / `Shift + Click` | Toggle all poles simultaneously (`X-PINCH` / `Z-PINCH`) |
| `F` | Toggle splitter lane (Level 2) / Spillway diversion gate (Level 3) |
| `P` / `Esc` | Pause / Resume |
| `R` | Restart current level |
| `M` | Mute / Unmute SFX |

## Features

- Responsive `1280×720` DPR-scaled HTML5 canvas with aspect-ratio-preserving framing
- Layered monsoon landscapes: green hills, mist bands, flooded paddy terraces, curved stone water channels, and wind-driven rain
- Moving `+` / `−` ion generation with electromagnetic focusing, defocusing, stability tracking, and collector capture scoring
- 28-second monsoon tide cycle (`CALM`, `RISING`, `CREST`, `DRAINING`) with flooding wave overlay, water surges, spreading runoff, overflow warnings, and submerged control levers
- Live HUD displaying Level, Sector, Cores, Ions, Stability, Combo multiplier, Score, Tide countdown timer, Field mode, and Polarity
- Persistent sequential level unlocking (`localStorage`), Victory summary, Game Over retry flow, Level Selection menu, procedural Web Audio SFX, and ambient pentatonic BGM

## Project Structure

- `index.html` — `1280×720` game frame, HUD, menu, pause, level clear, victory, and game over overlays
- `style.css` — Responsive framing, HUD badges, animations, and overlay styles
- `game.js` — Main loop, input handling, tide cycle, ion spawning, splitter/spillway mechanics, and progression
- `physics.js` — Quadrupole force computation, player/obstacle collisions, ion focusing/stability, and curved channel bottleneck physics
- `level.js` — Level definitions for Calm Terrace, Split Lane Monsoon, and Horseshoe Bend Monsoon
- `renderer.js` — Layered monsoon landscapes, flowing water channels, quadrupole flux lines, ions, hazards, tide overlay, and particles
- `audio.js` — Procedural Web Audio API rain bed, ambient monsoon BGM, and sound effects

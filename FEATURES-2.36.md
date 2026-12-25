# Canopy 2.36.0 — The Loadout workbench

The Loadout screen is a gunsmith's bench seen from above: a walnut top, the gun lying on a stitched canvas mat, your three guns and their details on leather pads, and tools, magazines, rounds, a scope and a suppressor round the edges.

- Same buttons, keys, parts, list of guns and stats as before. Only the look and where things sit changed.
- The gun now lies flat on the mat instead of swaying. Dragging still turns it.
- The art is original. The spare parts are the game's own gun parts; `bench-art.cjs` draws everything into `art/bench-*.webp` (about 0.5 MB).
- Small windows leave out the tools so the text has room.

Code: `src/workbench.css`, `src/pvp.html`, `src/gunBench.js`, `build.cjs`. To look at it: `node build.cjs --out=Checks/Bench.html --qa && node bench-look.cjs`. Match rules and network messages are unchanged.

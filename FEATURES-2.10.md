# Canopy 2.10.0 · Mission 2, The Man on the Ridge

Story Mode only. Built on 2.9.0.

- Second playable mission in six chapters: a night climb, a rope bridge under a searchlight, a duel with three snipers, the signal station, a last stand against thirty soldiers, and dawn.
- Elias joins the squad. Hayes returns in a clean uniform. Baker is computer-controlled in solo and the second player in co-op.
- Stealth: guards only notice what they could see or hear until someone raises the alarm. The searchlight can be dodged or shot out.
- Snipers show a glint before firing, one at a time. Crouching behind the ledge sandbags blocks every shot.
- Three scenes: arrival, the station door, and dawn. Elias, Hayes and Baker have subtitles only. They have no recorded voices in this mission yet.
- A joining player always gets the host's mission. Story rooms use label canopy-pacific-v6, so everyone in a squad needs 2.10.0.

## Code

- `src/ridge.js`: terrain, scenery, soldiers, companions, scenes. `ridgeLand` in `world.js` switches the terrain on only while the mission runs, around world x 230.
- `data/missions/02-ridge`: steps, dialogue, manifest. Steps may set `rain`, `haze`, `music` and `voices`.
- Mission 1 modules check the mission id, so other missions can reuse chapter numbers.

Test with `npm run test:ridge`. `ridge-danger-qa.cjs` prints damage per minute at each difficulty.

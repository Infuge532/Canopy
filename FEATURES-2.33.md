# Canopy 2.33.0 — Japanese villages, quiet story

- **Both villages rebuilt as Japanese villages.** Plaster and timber buildings with tiled and thatched roofs, paper screens, tatami, shop curtains, lanterns that light at night, a torii shrine, a temple, a ryokan, a tea house and a forge. Built in code in `src/nihon.js` and `src/nihonArt.js`.
- **The villagers are Japanese.** Kimono, work clothes, hakama, straw hats and reshaped faces (`src/nihonDress.js`), a bow in place of the wave, new names and lines. Mission 3's text uses the new names.
- **New village names.** Mango Crossing is Mankatsuji. Orchid Flats is Randaira. Mission file ids still say `mango`.
- **No footstep sounds in story missions**, yours or anybody's. Guards still hear you. Free roam and PvP keep footsteps.

The co-op protocol is now 24, so both players need this version. PvP `VERSION` is still 32.

Checks: `town-qa.cjs`, `mango-play-qa.cjs`, `mango-rules-qa.cjs`, `mango-duo-qa.cjs`, `story-steps-qa.cjs`. `town-look.cjs` takes stills of the villages and villagers.

The villages and the footsteps were each checked on their own branch. The merged build was built and signed but not run.

Not checked: play by hand, Windows. `resident-qa`, `portrait-data-qa` and four checks in `ears-qa` already failed on 2.32.0.

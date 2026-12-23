# Canopy 2.29.0 — Real scopes and an AI that hears footsteps

On top of 2.28.0. The effects work (`bodycam-combat`) is not in this build.

- **Scopes**: only the glass zooms, the gun stays up and the world around it blurs (`src/scopeGlass.js`). Every sight has one dot and no ring; snipers have thin crosshair lines with a red dot.
- **Lasers**: all seven snipers have one, and other players see it (`src/laserSight.js`). There is no off switch.
- **Footsteps**: PvP bots, soldiers and mission guards hear walking, jogging and sprinting, less through walls and on lower difficulties. Crouched, prone or still is silent (`src/ears.js`).

No message formats changed: PvP `VERSION` stays 29, the co-op protocol 22.

Checked on the combined build: `ears-qa`, `scopes-look-qa`, `scopes-arena-qa` and the gunworks, legendary, upgrade, gun-powers and updater tests. Testing was then stopped at the owner's request, so `scope-qa` did not finish and the missions and other PvP checks were not run. Not checked: Windows and play by hand. Scoping in draws the world twice; in the two-player test a frame took about 39 ms scoped and 20 ms from the hip.

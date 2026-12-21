# Canopy 2.25.0 — Hearing (Siege-style sound)

Sound is now information. Everyone else is heard through one shared path, `src/hearing.js`, called from `CharacterCore.step`, so PvP players, bots, soldiers, partners and villagers all use it.

- **Proximity by movement:** sprint ~30 m, jog ~24 m, walk ~16 m, crouch-walk ~6.5 m, prone ~2.6 m. Standing still is silent.
- **Surfaces:** every step sounds like what it lands on — dirt, leaves, gravel, stone/concrete, wood, metal, grates, cloth, rubber, water. On PvP maps the surface is read from the material under the foot (`DuelMaps.underfoot`), so container roofs ring, decks knock, grates rattle.
- **3D placement:** HRTF panning, so front/back and above/below are readable.
- **Walls and floors muffle** (low-pass + quieter per layer, up to 3), but you can still hear through them.
- **HDR ducking:** gunfire near you pushes quiet sounds down for a moment (`GunSound.play` → `Hearing.loud`).
- **Team-mates' steps are half as loud** as enemies', so the enemy stands out.
- **Also heard:** landings, sprint gear rattle, reloads (mag out, mag in, charge), weapon swaps.
- **Your own steps** use the same surface sounds, softer and centred.

No network change: everything is worked out from the poses players already send.

QA: `node build.cjs --out=Checks/Hear.html --qa && node hearing-qa.cjs` (practice match vs a bot). `arena-qa.cjs` still passes.
Not yet checked by ear in a real match, or on Windows.

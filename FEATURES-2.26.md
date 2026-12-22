# Canopy 2.26.0 — Guns, reloads, footsteps, screens and two big maps

Four branches in one build. Includes everything in 2.25.4, which was never published.

- **Screens** (`mode-screens`): Canopy and PvP Arena each have their own screen, and the mode cards no longer flash black on hover. See `FEATURES-2.25.4.md`.
- **Guns** (`gun-realism`): all 50 rebuilt with new parts, finishes and lighting, and new first-person motion (`src/gunMotion.js`). Damage, fire rate, recoil, magazines and reload times are unchanged.
- **Reloads** (`better-reloads-footsteps`): one continuous motion for every gun, with hands fitted to each gun's shape (`src/reloadWorks.js`).
- **Footsteps** (`better-reloads-footsteps`): running is heard from much farther away; crouched and prone are silent (`src/hearing.js`).
- **Maps** (`hotel-drydock-maps`): The Meridian, an abandoned hotel, and Drydock, a cargo ship. PvP `VERSION` is 28, so both players need this build.

Merge notes: `ReloadWorks` places both hands on every frame, so it also works the bolt between shots, following `GunMotion.bolt`. Bolts turn and slide on one path in both files. An automatic run dry stays open until its handle is let go. The knocks in `choreo` replace the separate reload taps.

QA passed: upgrade, legendary, gun-powers, gunworks and custom-cast tests, `reload-smooth-qa`, `reload-qa`, `lobby-realms-qa`, `arena-qa`. Not finished: `grand-qa`, `match-qa` (failures on the maps branch were never explained), hearing, feed and gun-feel checks, co-op, Windows, and play by hand.

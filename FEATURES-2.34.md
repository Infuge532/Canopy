# Canopy 2.34.0 — breaking where you hit it, battering ram, new menus, gun parts

- **Things break where you hit them.** Rails go one bar at a time, walls and crates break with ragged edges, and bullet holes are redrawn for each material. See `FEATURES-realistic-breaking.md`.
- **Battering ram.** In the last slot in Duels and First to 10, and in the backpack in free roam. Stone and heavy steel hold. The loadout screen lists it with what everyone carries.
- **Free roam buildings break** the same way. They hold in story missions. Damage is not saved, or sent to someone who joins later.
- **New minimap.** See `FEATURES-minimap.md`.
- **New menus and loadout screen**, with guns that come apart, and every other screen in the same look. See `FEATURES-menus.md` and `FEATURES-hud.md`.
- **Gun parts.** Every named part on all 45 guns can be swapped, for PvP matches with your own guns. See `FEATURES-parts.md`.

PvP `VERSION` is 34 and the co-op protocol is 25, so everyone needs this version. Both branches had taken PvP 33 separately; it was never released.

Checked on the merged code: the release check, and the upgrade, legendary, gun power and custom character tests. `gunworks-test` has the 5 map failures it had before.

Not checked: the merged build was never played. Checks were stopped at Eli's request before the new screens had been gone through in a real browser. The first time Loadout is opened from the menu the game freezes for about 3 seconds (one browser, profiler on), much of it in `prepareKitIcons`; the second opening was quick. Starting a match took more than 6 seconds with several browsers running at once and was not timed alone. `gun-parts-test`, `options-test`, `world-test` and `updater-test` did not finish on the merge. Windows was not run. `hud06-qa.cjs` still refers to the old minimap's `atlas`.

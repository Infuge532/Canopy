# Canopy 2.31.0 — Walls that stay down, gun cleanup

- Thick walls on all six PvP maps break to grenades and stay broken for the whole match. More plaster, boarded windows, glass and crates break too. Details in `FEATURES-bodycam-combat.md`.
- Tempest, Stormcaller, Mirage, Tidecaller and Bramble are removed (45 guns left). Their numbers stay `null` in `gunCards`, so loop over `gunIds`.
- Lantern, Frostbite and Ricochet are stronger. Starfall is fixed in PvP.

PvP `VERSION` is now 31 and the co-op protocol is 23, so everyone needs this update to play together.

**The combined build was released without a test run, at the owner's request.** Not checked: Windows, play by hand, and bots walking through broken walls in the merged build.

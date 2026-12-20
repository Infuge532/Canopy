# Canopy 2.21.0 · Powers in PvP, and 20 more guns

Built on 2.20.2. Both players need 2.21.0: the arena version is 23 and the co-op protocol is 21.

## Powers now work in PvP
They were switched off there on purpose. The shooter's machine decides who is hurt and sends it like any other hit; every other machine draws the effect. Damage is milder than in survival (`DUEL` in `src/legendPowers.js`).

| Gun | Power | In a duel |
|---|---|---|
| Tempest | Electric body | same |
| Dragonbreath | Last shell breathes fire | up to 70, then 10 a second for 3 s |
| Eclipse | Pitch black body | same, no loot |
| Wraith | Nearly invisible for 3 s after a kill | same, on every screen |
| Leviathan | Round sticks and blows up after 1 s | 50 for the hit, up to 45 for the blast |
| Frostbite (new, Legendary) | Each hit slows the target for 1.6 s | same |
| Bloodmoon (new, Legendary) | Each hit heals 6 | heals 5 |
| Stormcaller (new, Mythic) | Every 4th hit calls lightning | up to 30 more |
| Singularity (new, Mythic) | Black hole pulls rivals in for 2.6 s, then collapses. One every 4 s | 6 per tick up close, up to 30 at the end |

## New guns
Uncommon: Kestrel, Cricket, Hornet, Ranger, Jackal, Drover, Falcon. Rare: Boar .50, Bulldog, Mantis, Condor, Badger, Gator, Rhino, Longbow, Mule. All turn up in crates and can be picked for PvP. The loadout screen is sorted by rarity.

Models come from `longGun` and `sidearm` in `src/arsenal.js`: a new gun is one line of parts plus a row in each table.

## Checks
`power-arena-qa.cjs` (every power in a linked 1v1) and `power-solo-qa.cjs` (the new powers and guns in survival).

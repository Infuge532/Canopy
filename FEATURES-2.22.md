# Canopy 2.22.0 · PvP overhaul, a new weapon bar and 14 new guns

Built on 2.21.0. Both players need 2.22.0: the arena version is 26, the co-op protocol is 22 and story rooms are `canopy-pacific-v11`. Other versions are turned away, because poses now carry sliding and climbing.

## Weapon bar
Bottom right, flat and white, without boxes. A side view of the gun in hand, its rounds and magazine size, whether you are on the hip or the sights, and whether the gun is automatic or fires one per pull. Beside it are the quick slots and throwables, each an icon over its key. The one in hand is underlined, and an empty one is a dot. It works for all 50 guns, supplies, the knife and bare hands. Code: `src/gunBar.js` and `src/gunBar.css`.

## PvP
- Takedowns that both players see (`duelKills.js`).
- Gun feel: aim and sprint-out times per gun, separate camera and gun recoil, staged reloads, hit marks for body, head and kill, layered sound (`gunFeel.js`).
- Faster vaults and climbs (`mantle.js`).
- Dying in first person, with a simple fade in the settings (`deathView.js`).
- A new duel map, Sluice (`sluice.js`).
- Duel mode: one life a round, 40 second rounds, the same guns for both sides, first to 6 (`match.js`).
- New loadout screen, final-kill replay, and win and loss screens with a rematch.

## Looks
Worn metal and wood on the guns (`gunFinish.js`), and dirt, wear and contact shadows on the buildings (`buildFinish.js`).

## Checks
`gun-bar-qa.cjs`, `gun-feel-qa.cjs`, `mantle-qa.cjs`, `death-qa.cjs`, `arena-takedown-qa.cjs`, `arena-motion-qa.cjs`, `sluice-qa.cjs`, `match-qa.cjs` and `match-four-qa.cjs`. Not tested: a match between two computers over the internet, and the Windows download on a real Windows PC.

## The guns
| # | Gun | Rarity | Power |
|---|---|---|---|
| 36 | Rivet Gun | Uncommon | A hit pins the target: 1 s if a wall or tree is within 2 m behind it, 0.4 s in the open. A nail is left in the wall. |
| 37 | Flare Pistol | Uncommon | One flare per load. The target burns for 4 s (8 every half second), and the flare lights the spot for 8 s. |
| 38 | Brush Cutter | Uncommon | Fast, light rounds that go through up to two thin walls, planks or fences (under about 0.4 m). Bushes never stopped bullets in Canopy, so this is the extra. |
| 39 | Harpoon Rifle | Rare | One harpoon per load, on a line. A hit drags the target to 2 m from you. |
| 40 | Yellowjacket | Legendary | Rounds bend toward an enemy within about 6° of your aim, if nothing is in the way. Renamed from "Hornet", because 2.21 already has an uncommon Hornet. |
| 41 | Ricochet | Legendary | Rounds bounce off walls and the ground up to three times. |
| 42 | Ironwood | Legendary | 100-round belt. Holding the trigger speeds it from 500 to 1250 rounds a minute over 2.2 s. |
| 43 | Mirage | Legendary | Every reload leaves a shimmering copy of you for 5 s. Enemies within 45 m that were after you walk toward it and shoot it instead. |
| 44 | Tidecaller | Legendary | Pump shotgun. Each shot also sends a wave 12 m ahead that knocks enemies onto the ground for 1.3 s. |
| 45 | Lantern | Legendary | Enemies you hit glow for 6 s, drawn over walls and smoke. |
| 46 | Bramble | Legendary | 80-round machine gun. Rounds that hit the ground or a wall grow thorns for 7 s; enemies in them take 9 every half second. |
| 47 | Hydra | Mythic | Pump shotgun. Each pellet that hits splits into three pieces that fly 7 m on: through a body, or back off a wall. |
| 48 | Storm Crown | Mythic | Scoped bolt rifle. Lightning strikes where the round lands (80 within 2 m) and jumps to up to four more enemies within 9 m of each other (70, 55, 40, 30). |
| 49 | Starfall | Mythic | Hold the trigger for 1 s to charge (a marker shows where it lands), let go to fire. A meteor lands there a second later: 240 at the centre, out to 6 m. Never hurts you or your partner. |

The four regular guns turn up like any other uncommon or rare gun. The seven legendary and three mythic guns drop from the same loot tables as the others, with the same orange and pink crate glow. Each rarity's overall odds are unchanged; there are more guns to share them.

## The new guns in PvP
Every new gun can be picked, like the other legendary and mythic guns since 2.20.2. Powers work with milder duel numbers (`DUEL` in `src/legendPowers.js`): Rivet holds 0.5 s, Harpoon pulls to 3 m, Tidecaller knocks a rival back and stops them firing for 0.8 s, Lantern shows the glow to the shooter's team, thorns do 4, Storm Crown 35 at the spot and 25 per jump, a meteor up to 70. Damage per round is in `bite` in `src/pvp.js`.

## The new guns in co-op
The host decides all damage, pins, pulls and knocks, as before. A guest's shots ask for the power and the host tells the guest what to draw. A guest's Ricochet, Hydra and Brush Cutter hits that go around or through cover still count on the host.

## Code for the new guns
Powers: `src/legendPowers.js` (the "2.22 guns" section). Hooks: `resolveAttack`, `attack`, `refill` and the enemy aim in `src/game.js`; `WeaponSpring.shoot`; `firePellets` in `src/arsenal.js`; `wound` in `src/pvp.js`. Models: `longGun` and `sidearm` in `src/arsenal.js`, with new muzzles (spear, crown, triple, star, thorn, lantern).

## Checks for the new guns
`gun-powers-test.cjs` (npm run test:powers) runs every power in Node in a small stand-in world, including co-op and PvP messages. It is part of npm run test:release. In-game look and feel still need a play test.

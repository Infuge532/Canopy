# Canopy 2.20.0 · Powers for the legendary and mythic guns

Built on 2.19.0. Everything from it stays as it was. Protocol stays 20, but both players need 2.20.0 for the powers to work and show in co-op.

| Gun | Power |
|---|---|
| Eclipse | Bodies turn pitch black and carry Eclipse loot. |
| Tempest | Bodies crackle with lightning: glowing veins, arcs, a blue light and a twitch as they fall. |
| Dragonbreath | Fire Breath: the last shell in the drum also breathes a 10 m cone of fire. Survivors burn for 3 seconds. |
| Wraith | Ghost Walk: a kill makes you nearly invisible for 3 seconds. Shooting ends it, after a 0.4 second grace. |
| Leviathan | Depth Charge: the round sticks where it lands and blows up a second later (5 m). |

- Fire Breath and Depth Charge never hurt either player. They do hurt villagers.
- All of it is off in PvP, where these guns are not allowed.

## Eclipse loot
Search a blacked-out body for triple cash, the usual loot and Eclipse items. Both traders buy them, and they can go in the stash.

| Item | Sells for | Chance (leader) |
|---|---|---|
| Eclipse shard | $60 | always (always 2) |
| Black sun coin | $110 | 45% (80%) |
| Corona ring | $240 | 20% (45%) |
| Umbra heart | $420 | 8% (20%) |
| Eclipse crown | $1000 | 2.5% (8%) |

## Where it lives
`src/legendKills.js` holds the looks of the bodies, `src/legendPowers.js` the three powers, `src/economy.js` the loot. `burstAt` in `src/charges.js` is the one explosion that grenades, stickies and Depth Charge share.

## Checks
The owner chose to release without in-game testing. One check ran in the game: a single Eclipse shot drops a rival and blacks out the whole body. `npm run test:legend` covers the Eclipse and Tempest work and has not had a full run. Fire Breath, Ghost Walk and Depth Charge have no game test yet.

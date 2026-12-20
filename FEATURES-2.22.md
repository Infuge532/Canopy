# Canopy 2.22.0 · PvP overhaul and a new weapon bar

Built on 2.21.0. Both players need 2.22.0: the arena version is 25, the co-op protocol is 22 and story rooms are `canopy-pacific-v11`. Other versions are turned away, because poses now carry sliding and climbing.

## Weapon bar
Bottom right, flat and white, without boxes. A side view of the gun in hand, its rounds and magazine size, whether you are on the hip or the sights, and whether the gun is automatic or fires one per pull. Beside it are the quick slots and throwables, each an icon over its key. The one in hand is underlined, and an empty one is a dot. It works for all 36 guns, supplies, the knife and bare hands. Code: `src/gunBar.js` and `src/gunBar.css`.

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

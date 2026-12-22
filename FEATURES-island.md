# Free roam island (branch `new-free-roam-map`, on 2.26.0, unreleased)

Free roam and Survival now take place on a new island, about 850 m across. The old valley is still in the build, because the story missions and the PvP maps use it.

- **Fourteen named places**: Port Calder, Santa Vela, Condor Airfield, Kestrel Dam, Redstone Quarry, Halcyon Station, Fort Anselm, Temple of Ixora, Pelican Stilts, Broadleaf Farm, Ironwood Mill, Coral Bay Hotel, Cape Lantern and Crossroads Fuel. All names and designs are original.
- **Two villages**: Mango Crossing (town hall, climbable clock tower, school, football pitch, fruit market) and Orchid Flats (pagoda, flower terraces, rice paddies, glass houses).
- **Guards**: each place is held by men on the ground and on roofs. There are 17 in all, so the nearest place fills first. Clearing one pays $60 to $150 or so.
- **Also moved**: lodges, bandit camps, supply drops, loot, bears, foxes, bounties, parachute landings and the map.
- **Water**: deep water carries the player. A current turns swimmers back 505 m out.
- **Saves**: protocol 23, so both players need this build. Older saves open in Santa Vela and keep health, items and cash.

Files: `isle.js` (plan and land), `isleView.js` (drawing, floors), `isleWoods.js` (trees), `isleKit.js` (building parts), `isleSites.js` (places), `isleLife.js` (starts, guards, loot). `valley()` is true for story and PvP.

# Canopy 2.19.0 · Every gun upgradable, legendary and mythic guns, drop-in characters

Built on 2.18.1 (round PvP arena for 1v1 and 2v2, three-gun loadout, co-op enemy fix) and 2.17.0 (story cast detail, gun parts per game, respawn and save freeze fix). Everything from those stays as it was.

## Gun upgrades for every gun
- Every gun you own now shows up at the gunsmith (Ivo in Mango Crossing, Kira in Orchid Flats), including the ones found in camps, drops and stashes, and the five new guns.
- Parts tab: scope, silencer and bigger mag fit the found guns too, where they make sense. Guns with a built-in scope take no scope; the Trench 12, Sawed-Off and Dragonbreath take no scope; the Sawed-Off takes no silencer; the .44 Magnum and Sawed-Off keep their own round count.
- New Tune-ups tab: five stats for each gun, three levels each.
  - Damage: +8% a level. Head shots still drop as before.
  - Fire rate: +6% a level.
  - Reload: +12% a level.
  - Recoil: 15% less kick a level. On shotguns the pellets also spread 12% tighter.
  - Range: +10% a level, and the SMG and shotguns keep their damage farther out.
- Prices go up each level and with how rare the gun is.
- Crates and lodge boxes that used to give spare parts give a free tune-up once every part for your guns is bought.

## Upgrades last one game
- As in 2.17.0, parts belong to one game, and now tune-ups do too. A new game starts with plain guns. A saved game brings back its own parts and tune-ups. Nothing is kept on the device, and any copy an older version kept there is cleared.
- 2.17.0 saves load with their parts. Saves from before 2.17.0 load with plain guns.
- Co-op: each shot carries its gun's damage and range levels, so a partner's upgrades count on the host. Protocol stays 20. PvP duels use stock guns, as in 2.17.0.

## New guns
Two new rarities above the old ones, with their own colours: Legendary (orange) and Mythic (red-pink, with a slow glow in the backpack and slots).

| Gun | Rarity | Kind | Chest hit | Fire rate | Range | Mag |
|---|---|---|---|---|---|---|
| Tempest | Legendary | Auto rifle | 64 | 732 rpm | 95 m | 40 |
| Dragonbreath | Legendary | Auto drum shotgun | 23 × 10 pellets | 200 rpm | 44 m (full damage to 12 m) | 12 |
| Eclipse | Legendary | Heavy scoped rifle | 390 | 52 rpm | 220 m | 5 |
| Wraith | Mythic | Auto rifle | 94 | 882 rpm | 120 m | 50 |
| Leviathan | Mythic | Scoped semi-auto | 246 | 300 rpm | 200 m | 12 |

- Each has its own model, moving bolt and sounds. Eclipse and Leviathan have built-in scopes.
- All five take gunsmith tune-ups and the parts that fit (no scope on Dragonbreath, Eclipse or Leviathan). Tune-ups cost more on rarer guns.
- Finding one shows a "Legendary gun" or "Mythic gun" card, and the crate glows orange or red-pink before you open it.

## Exact stats
- The backpack's gun panel and the new-gun card show the exact figure beside every bar: damage, rounds a minute, range in metres, rounds.
- Under the bars, a table lists everything: chest and leg hit, head shot, chest hits to drop a rival, damage per second, fire rate and mode, range, full-damage range for the SMG and shotguns, pellet spread, magazine, reload time, recoil and any tune-ups. The numbers come from the same tables the shots use, so they change when you tune a gun.

## Random loot
- Every crate, stash, cache and supply drop rolls its gun by rarity when you open it. A rarity's chance is shared by the guns of it you don't have yet.
- Where the rare ones turn up most: hidden stashes, then supply drops and arms crates. Yard crates and plain boxes rarely hold one.
- Every other box (lodge supplies, medicine, savings and so on) now has a small chance of a gun too.
- Hidden stashes: one still holds Midas. The other eight are rolled when you open them: a gun about half the time, otherwise valuables, a part or kit, chosen at random.
- Arms crates no longer hold the camp's own gun; they hold a random gun while you are missing any.

## Camp guns on the wall
- Viper AK, Ridge Hammer and Blackwater hang on two hooks on the right-hand wall of the boss's tent in their camp. Walk up and press E to take it off the wall. It stays there until you own that gun. In co-op each player takes their own.
- The yard gun rack now holds ordinary guns only.

## Saves and co-op
- 2.17 and 2.16 saves load as they are, with their guns. A 2.17.0 save brings back its own parts; older saves start with plain guns, as in 2.17.0.
- Co-op works best with both players on 2.18. A 2.17 partner can still join, but they don't know the new guns: they won't see the model in your hands, and shots from a new gun may count as a stock rifle or not count on their side.

## Drop-in characters (MetaHumans)
- Any rigged .glb character, MetaHumans included, can be dropped into data/characters/custom with a small settings file and is built into the game. It is fitted to height, stands on the ground, walks, turns and waves.
- A switched-off stand-in test person shows the format. Steps for exporting a MetaHuman through Blender are in docs/METAHUMANS.md.

## PvP screen
- The whole loadout screen can be reached in small windows, and the result is in view when a match ends.

## Tests
- No browser: npm run test:release (build, upgrade-test, legendary-test, custom-cast-qa and release-check on the production build).
- Browser: npm run test:gunsmith, test:camps and test:loadout.

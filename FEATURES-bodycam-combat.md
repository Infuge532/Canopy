# Bodycam-style combat (2.30.0, thick walls added in 2.31.0)

The first version was released in 2.30.0. The thick walls and extra breakables below were added in 2.31.0. PvP protocol is now 31 (shared with the gun cleanup, which also changed it), so everyone needs this version to play together.

**Bullet impacts.** Stone, metal, wood, plaster, tile, dirt and glass each have their own hole, debris and sound. Everyone in the match sees the same holes.

**Glass.** The first shot leaves a hole with cracks round it. More shots shatter the pane. Big guns and blasts blow it out at once. Shards fall, stay on the floor and crunch underfoot.

**Breakable things.** Thin partitions (The Meridian), guest-room doors, wooden crates and bottles break from gunfire, melee and explosives. Holes can be seen and shot through, by players and bots. A round loses power going through thin material.

**Thick walls.** On all six PvP maps, grenades and other blasts blow holes in brick, concrete, plaster and log walls. Bullets only chip them. Pictures and trim fall with the wall, rubble stays, and bots learn to use the new openings.

**Damage lasts the whole match.** Walls, glass, crates and doors stay broken from round to round. A new match starts whole.

**More to break.** Plaster partitions with glass, boarded windows, plank screens and more crate stacks, balanced between the two ends of each map.

**Kills and blood.** A head shot drops the body where it stands. A leg shot pitches it over, an arm or shoulder shot spins it, and a chest shot can send it staggering back. There is a finer mist, blood that runs down walls, and a smear behind a body that slides down one. The Clean / Cinematic / Graphic setting still decides how much shows.

**Sound and camera.** Near misses crack past, blasts ring the ears, and with the body camera on, dust and blood fleck the lens. Being hit jolts the view.

## Where it does not reach

- Outer boundary walls never break, or players could leave the map.
- Shipping containers, ship steel and the gatehouse walls that protect spawns stay solid. Timber posts and studs stay up.
- The Ring's houses break only during a PvP match.
- Free roam and the story have breakable windows, not breakable walls.

## Checks

- `smash-qa.cjs <build> [map]`: two linked copies; same damage on both, hostile messages, damage kept between rounds, whole again for a new match, firefight frame times.
- `smash-duo-qa.cjs`: the same in co-op.
- `smash-bots-qa.cjs <build>`: free roam, and sight lines opening through a hole.
- `smash-holes-qa.cjs <build> <map>`: bots find routes through blown holes.
- `fall-qa.cjs <build>`: eighty falls, each must end on the floor.
- `smash-look.cjs`, `fall-look.cjs`: stills.

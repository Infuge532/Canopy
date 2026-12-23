# Bodycam-style combat (unreleased, branch `bodycam-combat`, built on 2.28.0)

Network protocol is now 30, so everyone needs this version to play together.

**Bullet impacts.** Stone, metal, wood, plaster, tile, dirt and glass each have their own hole, debris and sound. Everyone in the match sees the same holes.

**Glass.** The first shot leaves a hole with cracks round it. More shots shatter the pane. Big guns and blasts blow it out at once. Shards fall, stay on the floor and crunch underfoot.

**Breakable things.** Thin partitions (The Meridian), guest-room doors, wooden crates and bottles break from gunfire, melee and explosives. Holes can be seen and shot through, by players and bots. A round loses power going through thin material. Concrete and steel only chip. Everything is whole again each round.

**Kills and blood.** A head shot drops the body where it stands. A leg shot pitches it over, an arm or shoulder shot spins it, and a chest shot can send it staggering back. There is a finer mist, blood that runs down walls, and a smear behind a body that slides down one. The Clean / Cinematic / Graphic setting still decides how much shows.

**Sound and camera.** Near misses crack past, blasts ring the ears, and with the body camera on, dust and blood fleck the lens. Being hit jolts the view.

## Where it does not reach

- The Yard, The Ruins and Sluice have little or no window glass, so there it is mostly crates and bottles.
- The ragged partitions upstairs in The Meridian do not break.
- Free roam and the story have breakable windows, not breakable walls.

## Checks

- `smash-qa.cjs <build> [map]`: two linked copies; same damage on both, hostile messages, reset, firefight frame times.
- `smash-duo-qa.cjs`: the same in co-op.
- `smash-bots-qa.cjs <build>`: free roam, and sight lines opening through a hole.
- `fall-qa.cjs <build>`: eighty falls, each must end on the floor.
- `smash-look.cjs`, `fall-look.cjs`: stills.

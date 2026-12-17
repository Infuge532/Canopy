# Canopy 2.6.0 · Airstrip ambush

Story Mode changes, built on 2.5.2 (guns and explosives).

- The bear whose territory is the landing strip stays away during the mission. Free Roam and Survival keep it.
- The transport plane is solid: fuselage, gear, propellers, tail, cargo door and boarding stairs. Players can duck under the wings. It also stops bullets.
- New step `ambush` between `home` and `extract`. A 15 second cutscene, then 30 soldiers attack from the west, opposite the prison trail. Jackson and the ten rescued men fight back and draw fire but cannot die. Only players can. A retry from the checkpoint goes straight to the fight.
- Japanese soldiers wear blue in every chapter. The minimap and field map show them as blue dots and Americans as green diamonds.
- Supply crates on the west side of the strip give cover.
- The muzzle light no longer recompiles every material on the first shot.

## Code

- `Canopy/Source/src/ambush.js`: roster, running lanes, cutscene, ally and target rules, map marks.
- `Canopy/Source/src/airframe.js`: hull boxes, measured from Transport.glb on its wheels.
- `data/missions/01-bamboo`: the new step and the `ambush` dialogue. Jackson's two new lines are subtitles only. They have no recorded voice yet.

Story rooms use a new room label, so every player in a squad needs 2.6.0. Old solo checkpoints still open.

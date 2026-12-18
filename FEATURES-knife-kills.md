# Canopy · Knife kills

- Stabs from the front cycle through four first-person kills: the original heart stab first, then a backhand, an overhead stab and a low gut stab in random order. All four play before any repeats, and a miss does not use up a turn.
- From behind, the knife starts a third-person takedown: headlock, throat slit, drop, then back to first person (about 3 s). "Slit throat" shows on screen when it is available. The player cannot be hurt during it.
- Enemies that have not noticed you no longer see behind their backs while you crouch, walk (Alt) or stand still. Jogging, sprinting or shooting gives you away. The airstrip ambush is unchanged.
- A landed knife kill always kills, including story enemies with extra health.
- Blood follows Settings > Impact effects. In duo, the partner sees the takedown if both players have this build. In story squads the others see only the result.

Code: src/knifeKills.js, with hooks in encounter.js, gestures.js, troops.js, replication.js, squadActors.js, bloodFX.js and game.js.
Motion is keyed in code on the 60 fps grid (knifeTakes, cutPath). It is not authored in Blender yet, which docs/CANOPY_RULES.md asks for.
Test: npm run test:knife

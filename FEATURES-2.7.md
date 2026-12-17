# Canopy 2.7.0 · Airstrip ambush rework

Built on 2.6.0. Story Mode only.

- The ground west of the strip no longer drops 3 m into a trench. It carries on at runway height with gentle rises and dips and blends into the hills and the two huts.
- Dense jungle on that side: extra trees about every 3 m and tall brush. The trees there draw farther out during the fight.
- The 30 soldiers start deep in the trees and slip forward to their own trunk. In the fight they hide, lean out on a side with a clear view, fire, duck back and sometimes move to another tree. The last three, or anyone still hiding after 150 s, come out of the trees.
- Seven crate stacks (the second is left free for the player). Jackson and the ten men crouch behind them and pop up to shoot. Hits while crouched land on the crates. Each man hits harder: 30% for 24-36 instead of 42% for 15-24, and fires faster while up.
- New cutscene shots inside the jungle.

Story rooms use label canopy-pacific-v3: everyone in a squad needs 2.7.0.

Code: src/ambush.js (cover AI, jungle grid, crates, cutscene), src/theatreWorld.js (shelf, jungle area), src/world.js, src/reach.js (jungle trees and brush), src/game.js (hooks in rival AI).

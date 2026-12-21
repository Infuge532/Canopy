# Canopy 2.24.1

Built on 2.24.0.

## Guns
- New shared parts used by every modern found gun and the AR-07: a holographic sight with an arched hood, battery cap and throw-lever clamp; an enclosed micro red dot; a three-prong flash hider and a turned suppressor; a rounded handguard with a hand stop; an ergonomic stippled grip; an open-frame carbine stock with cheek weld and castle nut; a more curved magazine with ribs and a shaped floorplate; a turned weapon light; a swept angled foregrip.
- Profiles now have rounded corners (`F()` fillets) and turned parts use a lathe (`kit.lathe`).
- The AR-07's holo sits 5.6 cm over the rail on a short riser instead of 8.6 cm. Aiming reads the height from the rifle (`rig.userData.sightY`).

## Crates
- Bandit crate boards use generated wood grain with knots, weathering and three tones; corner posts and braces are darker.
- Supply drop panels are chipped olive paint.
- Stencils sit below the padlock.
- The textures are made once, the first time a crate is built (about 0.3 s more than before, measured in Node).

## 1v1 final kill replay
- At the end of a 1v1 match the replay follows the killing bullet from behind in slow motion, then the camera pulls back and up while the loser falls at 0.3 speed, before the win screen. 2v2 keeps the old replay. Reduced motion turns it off.

## Checks
- `npm run test:release` passes. The AR-07 test now checks that the optic and aim height match.
- Not checked in a browser here: browser downloads are disabled in this environment.

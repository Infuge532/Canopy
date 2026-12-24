# True to life (on top of 2.34.0, not released)

A pass over how the game looks, aimed at body-camera footage. Presentation only:
no damage, AI, network or score changes. No new downloaded assets.

- **Leaves** (`src/foliage.js`, new): scanned tree crowns are made of over a thousand
  small sprays instead of a few big leaves. Light comes through them, they keep
  their thickness with distance. Painted moss, creepers and fallen leaves replace
  the flat sheets on the PvP maps. Grass is finer and no longer black.
- **Water**: muddy river water instead of turquoise.
- **Light** (`mapMood.js`, `lighting.js`, `cinema.js`): stronger sun, thinner fog,
  neutral white, a second wider ring of contact shadow. The gun in hand takes the
  light of lamps in the room.
- **Blood** (`bloodFX.js`, `contactFX.js`): spatter built from hundreds of drops,
  dark where it is deep; pools with an uneven edge that reflect the room they are
  in; small torn wounds, with the runs drawn in the cloth.
- **Bullet holes and shots** (`impactFX.js`, `stride.js`): wider range of hole sizes,
  more dust that hangs longer, thinner sparks, a muzzle flash that lights the room.
- **Holes, second pass**: a skin of plaster or stone flakes off in angular pieces with a
  rough pit and the bore inside it; brick shows under plaster. Shipping containers and
  the Last Stop surfaces were marked and sounded as wood: they now look and sound like
  what they are (`skinLooks` in `world.js`; how they stop rounds is unchanged).
- **Other people's shots** (`ShotLight` in `stride.js`): a new flash shape each shot, smoke,
  and light on the walls round the shooter. It shares the one muzzle light, so no light is
  ever added to the scene.
- **Gun near lamps** (`mapMood.js`, `gunFinish.js`): lit from the side the lamp is on.
- **Fixed**: the wound of a head shot no longer floats in the air after the head is gone.

Stills: `maps-look.cjs`, `smash-look.cjs`, `fall-look.cjs`. Speed: `maps-speed.cjs`.

# Canopy 2.24.3

All art and layouts are original to Canopy. Nothing is copied from any other
game: no names, logos, fonts, maps or screen layouts.

## Front end
- Main menu sits on full-screen key art rendered from Canopy's own AR-07.
- Mode select and the campaign screen sit on a jungle path at sunset, with
  light rays through the trees, rendered from the game's own scanned plants,
  ground and sky textures. Game paused keeps the live game visible behind the menu.
- Tab bar along the top (Lobby, Patrols, Settings, sound, full screen) with an
  underline on hover.
- Big stacked menu list (Deploy, Reset, Inventory, Controls), numbered, with a
  light plate that slides in under the item you point at, and staggered
  entrance animation.
- Loading screen is one full-screen image (Canopy's marksman rifle) with a
  slow push-in, an operation line, the mission title, a short intel paragraph,
  the progress bar and rotating intel tips.

## PvP guns
- The issued pistol now uses the new modern sidearm model, so PvP and the field
  both carry it. Long guns and found pistols were already on the new models.
- The SMG on key 7 is still the older model.

## Dev Test Gun (testing only)
- In a PvP room, on the gun screen, press \ to put the Dev Test Gun in the
  chosen slot. Press \ again to take it out. The slot turns striped orange and
  reads DEV.
- Its rounds lock onto the rival nearest your aim and go through walls, for
  400 damage a hit.
- It is always named Dev Test Gun: in the slot, in the kill feed and on the
  death screen. It is not disguised as another gun.
- PvP rooms are private (room codes only). To take it out of a build, set
  DEV_GUN to false at the top of the arena code (src/pvp.js).

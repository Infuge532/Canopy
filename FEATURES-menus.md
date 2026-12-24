# The menus, rebuilt

- **One bar on every menu:** Play, Loadout, Settings. Q and E (or a controller's bumpers) step through them. Loadout opens from anywhere, with or without a room, and the guns picked there are the ones every room uses.
- **Loadout screen.** The gun's name in large type, your three guns as cards on the left, the gun itself large in the middle, then type, ammo, attachments and rarity, and what you carry beside it: knife, grenades, sticky bombs, bandages.
- **Click the gun and it comes apart** into the parts it is built from, each with its name on a line. Click again and it goes back together. Drag turns it. F, or Y on a controller, does the same. In a PvP room, clicking one of your guns opens it on this screen already apart.
- **Change gun** (C) opens the list, with the same types, rarities, stats and comparison as before.
- The PvP room, both lobbies, mode select, missions, settings, pause, loading, story room, help, backpack and report screens share the same look.

What changed place: the Settings buttons in the lobby and on mode select are gone, since the bar has one. Settings now fills the screen. The old rotating bay, its key art (`art/menu.jpg`), `frontend.css` and `lobby.css` are gone.

How a gun comes apart: `Arsenal.pieces(i)` runs the gun's own builder and keeps its parts separate instead of joining them. The builders name what they make with `kit.as('Barrel')`. A new gun built with GunWorks comes apart by itself; one built by hand needs those calls, or it all counts as the receiver. `gunBench.js` places the parts and the names.

Code: `src/gunBench.js`, `src/frontBar.js`, `src/frontBar.html`, `src/menus.css`, and the room half of `src/pvp.js` and `src/pvp.html`. Match rules and network messages are the same, so PvP `VERSION` and the co-op protocol are unchanged.

Checked by running the whole game in Node with a software graphics card, and by laying the screens out with a stand-in for a browser. Not checked: a real browser or the desktop app, a real controller, two real players, Windows. The browser QA scripts were pointed at the new buttons but not run.

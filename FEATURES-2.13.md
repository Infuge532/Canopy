# Canopy 2.13.0 · Gun slots and a new inventory

- **Bar beside the ammo.** The knife (1) and five slots (2 to 6) are always on screen next to the ammo count, with a picture and the rounds left in each gun.
- **Any slot holds any gun or item.** A gun you find always gets a slot: an empty one first, then it moves a supply to the backpack, and once all five are guns it trades places with the one in hand. Nothing is lost.
- **New inventory on I.** Drag between slots and backpack, right click to move in or out, or point at something and press 2 to 6. It lists only what you are carrying.
- **Item guide** in Settings shows every gun and item there is, what you have found, and where the guns are.
- Mouse wheel steps through filled slots. Changing guns breaks off a reload. Story missions start with the four issued guns in slots.
- Guns from older saves that never had a slot get one when the save loads.

Co-op protocol is unchanged (18).

Code: src/loadout.js, src/loadout.css, src/inventory.js. Test: npm run test:loadout

# Gun parts (branch `gun-parts`)

Every named part on all 45 guns can be swapped on the Loadout screen: 514 places on the guns, 1,411 parts to swap in.

- **How:** take a gun apart (F, or click it), then click a part or its name. The parts that fit line up under the gun, each with a picture and what it changes. Pointing at one tries it on the gun, a click fits it. A dashed name with a + is a place with nothing on it yet. Keys: left and right go through the parts, up and down through the places, Enter fits, Esc closes. A controller works the same way. "Standard gun" puts everything back.
- **Sights:** every gun takes iron sights, a red dot, a holo sight, a combat scope (1.5×) and a scope (2.5×). Long guns also take a long-range scope (4.5×), and the sniper rifles have their own. What you see when aiming is what the sight on the gun does.
- **Trade-offs:** a part that helps with one thing costs another. Damage never changes, so a gun needs as many hits as before.
- **Where they count:** PvP matches with your own three guns (1v1, 2v2, practice). Duels give both sides the same standard guns. Bots, guns picked up from the ground, free roam, co-op and the story use standard guns; the Gunsmith's upgrades there are unchanged.
- **Online:** each player's machine tells the others what is on their guns (`fit`), so a rival's gun looks and sounds as they built it. Both need this version (PvP 33).
- **Saved** in this browser under `canopy-gun-parts`, apart from the three guns, so an older saved loadout loads as before.

Suppressed guns do not show the shooter on a rival's minimap and carry only 12 m to bots. This now also goes for the two guns that come with a suppressor, Blackwater and Bulldog. A weapon light is on while its gun is out. Two pistols (Kestrel, Ricochet) had their red dot 1.3 cm under the line of aim; that is fixed.

Not on every gun: a revolver, a sawed-off and a flare gun take no muzzle part, laser or light, pistols take no foregrip or stock, and a bipod goes only on long guns.

Code: `src/gunParts.js` (places, parts, what they do, the picks), `src/partPicker.js` (the row of parts), `src/gunBench.js` (the gun on show), and the shapes in `gunWorks.js` and `arsenal.js`. `npm run test:parts` builds every part of every gun without a browser.

# The minimap, rebuilt

- **It draws the real place.** Walls with their doorways, cover, stairs, water, paths, trees and buildings, taken from the game's own collision and terrain. The walled PvP maps used to show as blank green.
- **Every storey has its own map.** On The Meridian, Drydock and Last Stop it changes floor half way up the stairs. Marks on another floor carry a small tick up or down.
- **It stays up.** It used to fade out about three seconds into a match. J still hides it, and the body camera still keeps a bare screen in free roam.
- **You stand below the middle**, so more of the map is what lies ahead. It is sharper, larger, and turns on every frame.
- **M in PvP** opens the whole map in place while you keep playing. It used to open the jungle's field map. In free roam and story M is as before.
- **Fewer marks.** Building numbers and far-off camp marks are gone from it; the field map still has them. The mission, a chosen waypoint, a partner, the supply drop and the cache stay on the rim when they are out of view.
- **Last Stop** shows the track in red when a train is due.
- Settings: the radius choices are now 18, 25 and 36 m. A radius saved by an older version goes back to 25 m.

What it shows about enemies in PvP: the spot a rival fired from, for two seconds. It does not follow them, and a rival who is not shooting never shows. Everyone in the room gets the same. Nothing new is sent, so PvP `VERSION` and the co-op protocol are unchanged.

In story missions guards show within 16 m, as before, though the map now reaches further.

Code: `src/minimap.js` and `src/minimap.css`. The full map (M) is still in `src/trail.js`. A module adds marks to both with `fieldMarks`; `edge:true` keeps one on the rim.

Checked by running the whole game in Node with a stand-in for the graphics card: all seven PvP maps with bots, three missions, free roam. Not checked: a real screen, two real players, Windows. `release.sha256` still belongs to 2.33.0.

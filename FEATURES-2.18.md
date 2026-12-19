# Canopy 2.18.0

- **New PvP arena, 1v1 or 2v2.** A round force field over the middle of the map. Only the players are inside: no patrols, villagers, bears or plane intro. First to 10 wins, then Ready for a rematch.
- **New loadout screen.** Pick three guns, with pictures and stats. All eleven guns are shown. Midas cannot be picked: it lies in the middle of the arena.
- **Guns and bandages in the houses.** Press E to take them. They come back after 25 seconds, Midas after 60.
- **Built for PvP.** Own damage numbers, head shots count double, three-second respawn, kill feed, team colours and team-mate tags.

Everyone in a room needs this version. Code: src/pvp.js. Test: npm run test:arena

## 2.18.1

- **Co-op enemies fixed.** The player who joins "Two players vs AI" gets working soldiers again. Camp leaders have 240 health, and the joining game rejected anything over 100.

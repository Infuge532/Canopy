# Canopy 2.25.4 — Two front doors

Canopy and PvP Arena no longer share one sign-in screen (`src/lobby.*`, `#lobby[data-realm]`).

- **PvP Arena:** opens straight to its own screen with no sign-in. Type a name, then create a room, practice with bots or enter a friend's code. Pick one of the five maps, shown with in-game pictures (`art/map-*.jpg`); your room opens on it.
- **Canopy:** the live jungle with big choices for Survive 10 Nights, Free Roam and Duo, previous games, and a strip that shows the ten days and nights to scale. Profiles and saved games are unchanged.
- **Mode cards:** the Canopy and Story Mode cards no longer flash black on hover (`src/preview.js` resized the canvas before its next picture was ready). Only one card opens at a time.

QA: `node build.cjs --out=Checks/Arena.html --qa`, then `lobby-realms-qa.cjs`, `lobby-join-qa.cjs` and `arena-qa.cjs` pass. Not run: `save-qa.cjs`, `theatre-qa.cjs`.

# CANOPY 1.8.0 • Civilian reactions and village doors

This release adds Feature 1 to Canopy 1.7.0. The game uses Three.js and JavaScript. The desktop app packages the same game in Electron. Every file in the code ZIP is complete, with its path preserved.

## Try it in Classic

1. Check **1.8.0** on the lobby. Choose **Classic**. Hold Shift and click **Temple Trail** twice for **Mango Crossing** or once for **Orchid Flats**. Click **Deploy**.
2. Stay in the square with the starting equipment visible. Residents who see an armed player or patrol react, then head for home or the trees. Give them time to reach their destination. At Mango Crossing, Palm House (17A) is diagonally ahead to the left. The doors face the square on the two northern homes.
3. Walk up to a closed door from the porch side. Face it and press **E** when **Locked door / Breach** appears. If you changed the interact binding, use the displayed key.
4. Click **Kick Down**, **Shoot Down** or **Cut Down**. The number keys **1**, **2**, **3** select the corresponding row. Arrow keys and Enter also work. **Escape** cancels without opening the door.
5. Each choice plays a different third-person scene with a progress strip, sound, dust and wood fragments. When the scene ends, walk inside in first person. A forced door stays open until the round resets.
6. For a calm visit, approach from outside the settlement with **0** selected before anyone sees you. Nearby patrols can still start a reaction. You can disable patrols in Classic.
7. To try co-op, both players need 1.8.0. Use the usual host and join buttons. In the survival map, the survey markers for Mango Crossing and Orchid Flats are 17 and 18. Only the person who chooses an action switches cameras.

## Game rules

There are ten residents across two settlements with four houses and two workplaces each. Residents cycle between the village paths and their homes. They check for nearby visible threats at intervals. Each has a home assignment. One resident in each village prefers the woods, and others can divert there when a route or doorway is unavailable. A door waits for the threshold to clear before it closes. An occupied house will not lock a player inside.

Residents remain present and use the game's normal contact and health checks in either location. The door and walls block contact. Civilian encounters do not count toward patrol totals. A resident who reached shelter stays inside even after the entry opens. These choices are staged game scenes with the existing clothed character rig. They leave the player's selected equipment and ammunition unchanged. They do not add an inventory requirement.

## Complete files and placement

Paths in the table start at **Canopy/Source/** unless noted. For a fresh checkout, use the full source ZIP. To apply the smaller code ZIP to a clean 1.7.0 checkout, first make a backup. Extract so the two copies of **Canopy/Source/build.cjs** line up. Keep the existing art and engine files. Replace the listed files in that copy. Merge local edits separately if you changed the same files.

| File | Change | Purpose |
| --- | --- | --- |
| `src/refuge.js` | Create | Builds eight hinged doors and their moving colliders. Manages homes, daily visits, sight checks, pathfinding, panic, shelter, contact and health. |
| `src/breach.js` | Create | Handles the interaction, choice, timed third-person scenes, partner display and camera recovery. |
| `src/breach.html` | Create | Defines the modal, three buttons, cancel control and progress indicator. |
| `src/breach.css` | Create | Styles the dialog, keyboard focus and progress strip. |
| `src/refugeNet.js` | Create | Encodes room snapshots and validates guest requests and host updates. |
| `src/newVillages.js` | Replace | Installs the moving doors on village houses. |
| `src/villagers.js` | Replace | Connects resident initialization, daily schedules, animation and round resets. |
| `src/supplies.js` | Replace | Gives the nearby locked-door prompt priority over other interactions. |
| `src/bindings.js` | Replace | Integrates keyboard focus and controller menu navigation. |
| `src/game.js` | Replace | Initializes the stand-ins, routes input, runs door updates and handles first-person camera and contact. |
| `src/brawl.js` | Replace | Includes residents in close contact checks. |
| `src/replication.js` | Replace | Sends armed status and routes village updates through the room's existing data channel. |
| `src/survival.js` | Replace | Sets the room protocol to 7 so incompatible versions cannot silently disagree. |
| `build.cjs` | Replace | Assembles the new modules and embeds the CSS and HTML in the single-file game. |
| `package.json`, `package-lock.json`, `desktop/package.json` | Replace | Update the version and add the village test command. |
| `refuge-qa.cjs` | Create | Exercises solo behavior, door geometry, pathing, all three scenes, camera return and reset. |
| `duo-qa.cjs`, `villager-qa.cjs`, `desktop/smoke.cjs` | Replace | Check both players, peaceful visits and the packaged Windows app. |
| `release.sha256`, `source-archive.py` | Replace | Verify the release and include test evidence with the source. |
| `README.md`, `FEATURE-1.md` at the archive root | Replace README and add this guide | Launch, controls, building and tests. |

## Build and verify

From `Canopy/Source`, use Node 24 to build and check the self-contained production file. The bundled assets are already present in the full source ZIP.

```sh
node build.cjs
node verify-build.cjs
```

The result is `Canopy/Canopy.html`. The release hash checks the untouched 1.8.0 output. For automated tests, install Chrome and use the pinned development tools.

```sh
npm ci
npm run test:village
node duo-qa.cjs Final180
```

The duo test uses two Chrome worlds and an actual local WebRTC data channel with local signaling. It does not exercise the public matchmaking service or an internet connection between separate machines. The production build excludes the test console. The root README covers native packaging and the unsigned macOS build.

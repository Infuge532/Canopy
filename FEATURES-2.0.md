# Canopy 2.0.0

## Quick check

Close older Canopy windows. Start the app in the **Canopy 2.0.0** folder and check the lobby version. In Classic, hold Shift and click Temple Trail twice for Mango Crossing. Deploy and let the residents reach their homes. Walk diagonally ahead and left to Palm House (17A), face the door and press **E**. Choose a row with the mouse or press **1**, **2** or **3**. The camera returns to first person after the entrance opens.

For the other additions, both room members need 2.0.0. The desktop game and the browser build use different local storage. Use the same app, machine and profile to see your saves.

| Feature | What to try |
| --- | --- |
| 1 • Movement | The support foot plants, the pelvis shifts, and the raised foot comes back down before control returns. Both doors and the camera use timed Blender curves. The three sequences run for 106, 96 and 138 frames at 60 fps. The room partner keeps their own view. Villagers have separate Blender actions for daily movement, reactions and shelter. |
| 2 • Wounds | Nonfatal hits on patrols leave marks that follow the exact animated triangle. A leg injury changes gait and speed. Torso injuries reduce speed and activity. Some injured patrols try to reach nearby cover. |
| 3 • Surrender | The first surviving shot gives a patrol a 10% chance to drop its held prop, raise its hands and leave. This is an independent roll for each eligible patrol. A surrendered character remains present and can still take damage. |
| 4 • Stacking | Dropped patrol bodies settle on other bodies. Moving the supporting one wakes the bodies resting on it. Clothing surfaces can overlap slightly because the colliders approximate the body. Villagers use a separate Blender fall rig. |
| 5 • Placement | Equip a supply and press **Z**, or select **Place** in the inventory. Aim at a clear horizontal surface. A mint preview shows a valid location. Left-click to confirm, right-click to cancel. Press **E** near a placed supply to collect it again. Rebind Z in settings if needed. |
| 6 • Save and leave | Press **Escape** during play, then choose **Save and leave**. Select **Previous games** in the profile lobby. Choose a solo or free-roam checkpoint to resume, or **Reopen room** as host. The original guest can use **Rejoin** on their profile or type the same room code. Confirm a replacement device only after checking with your partner. Both players must be connected while saving a duo game. |
| 7 • Villagers | Open [the character guide](VILLAGERS.md) for the Blender workflow and the alternative licensed-model workflow. This build uses original modeled residents with authored motion and near, middle and distant detail levels. They remain stylized. |

Each save is a local, encrypted profile checkpoint. It records player state, inventory, NPCs, doors, local routines, placements, bodies, field objects, animals, time and progression. Wait for a door scene to finish before saving. Short-lived camera effects, sounds, particles and incomplete hand gestures restart or clear. Clearing app data can remove the saves. Public room creation and reconnection depend on network conditions and availability of the room code.

## Complete code and editable sources

The full source ZIP builds by itself. The smaller change ZIP contains the complete changed files for an existing **1.8.0** checkout. To use it, back up your checkout and extract the ZIP so the two copies of `Canopy/Source/build.cjs` align. Merge any local edits to those files. See the root README for packaging. All paths below start in **Canopy/Source**.

| Feature | New files | Existing files changed |
| --- | --- | --- |
| 1 | `performance-studio.py`, `door-reference.cjs`, `cast/door-reference.json`, `cast/Threshold.blend`, `cast/threshold.json`, `src/performance.js`, `action-qa.cjs`, `take-reel.cjs` | `src/breach.js`, `src/refuge.js` |
| 2 and 3 | `src/condition.js`, `patrol-qa.cjs` | `src/game.js`, `src/models.js`, `src/replication.js`, `duo-qa.cjs` |
| 4 | `src/stacking.js`, `stacking-qa.cjs` | `src/motion.js`, `src/carryMotion.js`, `src/campcraft.js` |
| 5 | `src/placement.js`, `placement-workbench.py`, `cast/PlacementReach.blend` | `src/itemMotion.js`, `src/bindings.js`, `src/ui.html`, `src/inventory.js`, `src/game.js`, `src/campcraft.js` |
| 6 | `src/save.js`, `src/save.html`, `src/save.css`, `save-qa.cjs` | `src/duoLink.js`, `src/survival.js`, `src/game.js`, `src/replication.js`, `src/lobby.js` |
| 7 | `resident-actions.py`, `resident-qa.cjs` | `assets/villager.blend`, `assets/villager.glb`, `villager-workbench.py`, `src/villagers.js`, `src/refuge.js` |
| Release | Root guides and project animation instructions | `build.cjs`, `package.json`, `package-lock.json`, `desktop/package.json`, `desktop/smoke.cjs`, `source-archive.py`, `release.sha256`, root README |

## Blender handoff

Open **cast/Threshold.blend** and use the timeline markers. The scene contains the retargeted suit, an armature, animated control objects, a porch, two moving door leaves and a camera. The timeline holds the three door performances, protected step, exhausted posture, surrender and retreat. The armature has baked local keys. The runtime samples them at 60 Hz, interpolates rotations between frames and blends injured and retreat poses with the existing movement cycles. The real-time simulation handles navigation, contacts, surface fitting and synchronized game state.

Use **cast/PlacementReach.blend** to inspect the camera-relative item, wrists and grip curves. The game maps those controls onto its first-person gloves and scales the reach to the selected object and preview. **assets/villager.blend** contains the resident rig and actions. See the character guide for editing and exporting it.

Back up artist edits before running the Python authoring scripts. They regenerate the scenes and runtime samples from the scripted curves. Saving a blend file alone does not update the game. The authoring environment used Python 3.13 with Blender's bpy 5.2.6 module. Node 24 builds the game from the shipped data without Blender.

```sh
node build.cjs
node verify-build.cjs
```

For development, install Chrome and run `npm ci` first. Build a QA copy separately. The following commands recreate the suit input and regenerate the two performance files. They are optional for playing or rebuilding the release.

```sh
node build.cjs --out=Checks/Final200.html --qa
node door-reference.cjs Final200
python performance-studio.py
python placement-workbench.py
node build.cjs
```

To rerun the main checks, use a current QA copy. The local duo suite uses two WebRTC clients with local signaling. The saved-room tests use a local substitute for the room service. Neither verifies public internet matchmaking between two distant computers.

```sh
node build.cjs --out=Checks/Final200.html --qa
node action-qa.cjs Checks/Final200.html
node patrol-qa.cjs Checks/Final200.html
node duo-qa.cjs Final200
node build.cjs --out=Checks/Stacks200.html --qa
node stacking-qa.cjs
node build.cjs --out=Checks/Save200.html --qa
node save-qa.cjs
node build.cjs --out=Checks/Residents200.html --qa
node resident-qa.cjs
```


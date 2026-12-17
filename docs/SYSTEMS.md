# Canopy 2.0 overhaul • starting systems

This preserves the inspection given before editing. The folder named Canopy-1.5 contained the 2.2.0 deployment, commit `9090212`. The new working folder is **E:\Dropbox\Ari AI Projects\Canopy-2.0**. The initial snapshot on branch phase-0 is `c975615`. Preview builds use **2.3.0** to distinguish the changes from earlier desktop releases.

An untouched recursive copy is at **E:\Dropbox\Ari AI Projects\Canopy-2.2.0-Backup**. All 10,132 files totaling 15,174,341,897 bytes matched the original by relative path and SHA-256 at backup time. It includes the old Git metadata, releases and caches. Keep that directory separate from the preview. The smaller new source archive excludes caches, Git history and packaged executables.

## From source to first frame

- The repository root holds guides and the build tree. From here on, file references are relative to [Canopy/Source](../Canopy/Source/). `build.cjs` combines UI, engine code, PeerJS, packed models, texture maps, runtime simulation and audio into **Canopy/Canopy.html**. The normal build embeds its data. The separate `--qa` build exposes a local inspection function and belongs only in Checks.
- `desktop/main.cjs` starts a single Electron instance with context isolation, sandboxed web content and the local canopy://game/ protocol. `desktop/preload.cjs` provides a small update bridge. The launcher checks a staged update or reads the bundled HTML. The lobby presents local profiles and mode selection.
- `src/game.js` initializes lighting, models, the player and actors. Seed 25237 initializes terrain, foliage and streams. Static structures, water, weather, map landmarks and streamed detail share the same world coordinates. Ground samples, steps and bridge/underpass paths feed placement and movement. `world.js`, `habitat.js` and `trail.js` handle scenery, local detail and surveying.
- The requestAnimationFrame loop limits menu rendering to about 10 Hz and respects the selected frame cap. It limits the accumulated interval to 94 ms and advances gameplay in at most 23 ms per tick before updating the scene, effects, HUD and first-person pass. Clock-dependent gameplay is paused separately from rendering.

## Play systems

- `src/bindings.js` translates physical keys to game actions. Mouse look, walking, sprint, crouch, jump, swimming, climbing, camera and collision share the player state. `bodyCam.js`, `traversal.js`, `gestures.js`, `motion.js`, `handMotion.js` and `itemMotion.js` handle camera response, the first-person overlay, prop poses, fingers and interaction curves. The old arm assembly had multiple cuff constructions.
- Classic runs a free-roam or patrol round. `survival.js`, `inventory.js`, `supplies.js` and `campcraft.js` manage the ten-day expedition, hunger, health, dressings, crafting, stock, pickup and placement. `save.js` restores intentional snapshots separately from starting a clean run. Saves live in the local profile's IndexedDB. Preferences and bindings are stored locally.
- Combat and AI in `game.js` share the actor list and query world obstacles, collision and player state. `troops.js`, `injury.js`, `charges.js` and `encounterArt.js` cover patrol posing, damage, effects and transient objects. The baseline used very close spawn candidates and a shorter simulation radius, which had to change together. Villagers and wildlife have separate inherited runtimes.
- The lobby creates host or guest sessions via room codes. PeerJS handles WebRTC connections. The host runs the expedition and shares state, and peers exchange movement, events and pause state through `replication.js`. The local test harness bypasses public matchmaking. Profile and internet connectivity can differ between machines.
- `options.js` selects Low Power, Balanced or Ultra with custom scale, samples, shadows, detail, reflections and cap. WebGL is the shipping renderer. `sound.js` uses Web Audio buffers and synthesized layers for ambience, movement, impacts, feedback and panning. The sound context requires a user interaction.

## Packaging and inspection

Run these from Canopy/Source with Node, Python and the pinned development dependencies installed. Use a Python environment with Pillow for packaging.

```powershell
node build.cjs
node verify-build.cjs
python desktop/fetch.py windows mac
python desktop/bundle.py windows archive mac
python desktop/check_volume.py
```

The fetch step is only needed for missing Electron runtime archives. The packaging scripts use pinned Electron 45.7.0, build and check a portable x64 Windows ZIP and assemble universal Mach-O binaries into a macOS 13+ HFS+ disk image. Run native playtests separately on each platform. The production hash is in `release.sha256`. Development-only APIs are rejected by the verifier.

## Animation setup for the preview

The [tool project](../tools/animation/) is isolated so an experimental dependency cannot silently change the packaged runtime. With Node 24 and pnpm 11, install using `pnpm install --ignore-scripts --frozen-lockfile` in tools/animation and run `node smoke.mjs` and `node asset-check.mjs`. Keep the exported game assets in Canopy/Source/assets and the six new Blender projects in [source_assets](../source_assets/). Existing master scenes remain under assets and cast. Use Python with bpy 5.2.6, NumPy and Blender's glTF exporter. Blender scripts are in [tools/blender](../tools/blender/). See [character checks](../evidence/motion/README.md) for the export order. Run `python ../../tools/blender/Locomotion.py` to regenerate cast/locomotion-repair.json, the editable donor repair and the four neutral previews from the original compressed bundle. This script uses a writable Checks directory. Check named actions, root transforms and sampled bones with `python ../../tools/blender/check_actions.py --export` from Canopy/Source. Rehearsal exports go only to Checks/actions.

`data/combat/survival.json` supplies the new run parameters at build time. From Canopy/Source build `node build.cjs --out=Checks/Field0.html --qa` and run `node phase-zero-tune.cjs`. F6 hides and restores the live panel. Export creates a JSON file under Checks. Compare it to the source before deliberately replacing the source data and rebuilding. Player capacity is read-only because the existing save format assumes 100. The panel stays outside the production app.

Recorded movement comes from the project's licensed motion clips. No footage is required to try the preview. For future locomotion gaps, record a consenting adult in an unobstructed, evenly lit space. Use a fixed camera, 60 fps if available, the whole body including shoes in frame, visible floor reference and two seconds of rest on either side. Record a straight walk into a turn, a gentle stop and a reach for a lightweight object, three takes each. Keep the originals private until a processor and rights are approved. Check scale, joint limits, fingertip contact, planted feet, loops and transition timing on the shared rig before export.

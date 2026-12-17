# Canopy 2.2.0 · Village residents

## Find the villagers

Close any older instance and check for **2.2.0** in the lobby. In Classic, turn off patrols and Shift-click the starting location **Temple Trail** twice for Orchid Flats or three times for Mango Crossing. Deploy and press **0** to approach with empty hands. Stand facing someone within a couple of metres. A greeting includes a hand gesture, facial movement and a text line. Allow a few seconds between conversations.

Mango Crossing is home to Lina, Teo, Mara, Ivo and Sel. Orchid Flats is home to Ner, Kira, Ari, Jo and Nico. The update is confined to villagers. The bear and other gameplay systems keep their 2.1.0 behavior.

## What changed

Each person combines a different head shape with variations in the chin, cheek volume, nose, lip contours and left-right asymmetry. Individual skin maps cover the exposed face, neck and hands. Iris and brow color, brow arch, complexion details, nail beds and the silhouette of the hair vary across the cast. The clothes have weave and roughness variation. Four hairstyle families and three main garment families are shared.

Every resident has an **18.5-second idle** and a **2.2-second greeting**. The eyelids, eyebrows, gaze, lips, jaw and finger curls follow seventeen editable controls sampled at 60 fps. The game blends these with the shared body actions, so eye movement and expressions can continue between steps. Gaze follows the player briefly and relaxes back toward the authored motion. The greeting is silent. There is no recorded speech or audio lip sync.

Materials use a 640-pixel map at a distance and 2048-pixel maps for people near the camera. The three quality levels allow up to two, three or five full-resolution skin maps at once. The high-detail version adds brow and hair strands, eyelashes and nails. The far model uses the same person's skin color.

## Blender and code

Paths below start in **Canopy/Source**. The game build uses the included files and needs no further modeling.

| File | Purpose |
| --- | --- |
| `assets/Residents.blend` | Ten clothed characters grouped by village, each with its own armature, materials, appearance and two personal actions. Textures are packed. Play frames 0–1109 for a clean idle loop. Frame 1110 matches frame 0. |
| `assets/villager.blend` and `assets/villager.glb` | Shared game rig, corrective face shapes, wardrobe layers, skin and clothing detail, and ten body actions. |
| `resident-cast.py` and `resident-performance.py` | Assemble the cast and export the individual expression channels to `cast/Residents.json`. Running the cast generator replaces the editable lineup. Back it up before regenerating. |
| `resident-skins.py`, `resident-skins.cjs`, `assets/source-art/Portraits` | Source records, individual texture preparation, finished textures and hashes. |
| `resident-portrait.py`, `resident-face-source.py`, `resident-expression.py`, `resident-detail.py` | Fitted body surfaces, anatomy targets, facial shapes, detail mesh creation and material maps. |
| `villager-workbench.py`, `resident-actions.py` | Generate the shared Blender project and export the base actions. |
| `src/villagers.js`, `src/residentSkin.js`, `src/residentDetail.js` | Apply character shapes, materials, quality settings and the personal Blender performances. |
| `build.cjs`, `src/game.js` | Embed the offline assets and update detail as the camera moves. |

To edit an expression, open **Residents.blend**, select an armature by name, choose its Idle or Greet in the Action Editor and adjust that action's control curves. Save the file at `assets/Residents.blend` and run `resident-performance.py` using Blender 5.2 Python with bpy. Run `node build.cjs` to include those controls. Other edits to the lineup, including mesh, material and skeletal changes, need to be transferred to the shared source or the runtime appearance tables. See [the model guide](VILLAGERS.md).

## Data checks

Blender tests cover the shared actions, shape keys, material maps and all 12,440 individual performance frames. The exported data contains 211,480 scalar samples. The Three.js checks load the actual GLB, compare the personal animation tracks with the export, check body and expression blending at 5,050 simulation steps, verify texture hashes and exercise all three quality limits. Use `node portrait-data-qa.cjs` with Sharp installed for the personal animation checks and `node resident-qa.cjs` for the shared motion. The Blender checks are `resident-cast-audit.py`, `resident-face-qa.py` and `resident-detail-qa.py`.

These are fitted and animated game characters based on [MakeHuman assets](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html). No frames were rendered. No visual inspection, GPU benchmark or app launch was performed for this release.

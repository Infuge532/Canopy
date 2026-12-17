# Phase 0 character fit checks

## First-person hands

[Before at rest](before-rest.jpg) · [After at rest](game-01-rest.jpg) · [Blender sleeve study](Blender-Sleeve.png)

The original sleeves had a rubber sphere under the cuff and a second, differently constructed sleeve on the main held prop. Both now use one Blender-authored sleeve pattern. The fabric has shaped forearm volume, diagonal folds, raised seams, a cuff tab, thread geometry and a herringbone weave. The glove retains the supplied suit anatomy and reuses its UVs. The watch follows the wrist frame. The world and overlay lenses measured 80° and 65° respectively during this check.

| In-game pose | Capture |
| --- | --- |
| Rest | [01](game-01-rest.jpg) |
| Reaching | [02](game-02-reach.jpg) |
| Apple | [03](game-03-apple.jpg) |
| Bottle | [04](game-04-water.jpg) |
| Map | [05](game-05-map.jpg) |
| Held prop | [06](game-06-watch.jpg) |
| Wrist raised | [07](game-07-lift.jpg) |
| Hand tool | [08](game-08-tool.jpg) |

These screenshots were taken with the QA camera paused at a fixed location in the actual game. Files prefixed with `before-` or `test-` are earlier checks. The Blender master has a 17-bone left forearm and hand with local limits on 15 finger joints and five 60 Hz shape-key performances. The live game mirrors the glove, uses retargeted and baked morphs, and solves the forearm transform against the wrist and elbow. Editing a bone in the master alone does not replace the runtime animation data.

## Patrol rig

[Standing](game-10-stance-0.jpg) · [Midpoint](game-10-stance-0.5.jpg) · [Crouch](game-10-stance-1.jpg) · [Before torso correction](Blender-before-ik.png) · [After correction](Blender-patrol.png)

One indexed skinned mesh shares an 88-joint skeleton across its 15 material groups. The original texture slots and separate carried object are preserved. The neck and upper spine limit excess forward bend. The arm solve uses measured joint lengths. The webbing interpolates spine influences, with a lowered central pocket pair and curved upper straps. The lower jacket has a crouch corrective.

- [Game measurements](checks.json) cover 3,268 simulation steps at 1/240 second across ten active clips, equivalent to quarter-speed playback at 60 frames per second. The test samples wrist, head, chest and elbow distances each step, periodically checks deformed vertices for finite values and verifies that the cloned uniform has independent visibility.
- [Initial fit](fit-before-ik.json) and [final fit](fit.json) report intersecting triangle-pair counts from Blender BVH trees. The records correspond to standing, halfway down and fully crouched. The fit scene uses posed game coordinates and neutral materials so the surfaces are easier to see. It omits the held prop. All seven selected comparisons reached zero in the three final poses.
- A separate costume regression verified cloned apparel, lifting, release, floor contact and no horizontal drift after settling.

A second check in [phase-zero-fit.cjs](../../Canopy/Source/phase-zero-fit.cjs) refits five acceleration structures from the deformed meshes at **each** quarter frame and directly checks seven surface pairs. It caught [intersections between stills](surfaces-initial.json). The Blender repair corrects loop entry for jump and crouch and foot twist during forward walk and run. [Largest inter-sample rotation in degrees per repaired track, before and after](loop-check.json). Compare with [the final surface check](surfaces.json). The neutral Blender views are the motion donor before the game's upper-body pose pass. The fixed-camera game views isolate each pose and do not depict a moving actor in the world.

These tests do not establish collision freedom for every triangle, item, action, transition or surface. The patrol still has 41,023 triangles including accessories and 15 material slots. It exceeds the proposed 12–20k budget. Villager facial meshes, animals and the planned shared CharacterCore remain outside this check. No performance certification is implied.

## Reproduce

Run these commands from `Canopy/Source` using the project Node dependencies, Chrome and Python with Blender 5.2.6. Existing checked-in exports are enough for a normal game build.

```powershell
node build.cjs --out=Checks/Motion0.html --qa
node motion0-qa.cjs
cache/blender/python.exe ../../tools/blender/PatrolFit.py
```

To rebuild the hands from the existing game topology, use the same QA build and then rebuild the game again.

```powershell
node hand-source.cjs Motion0.html
cache/blender/python.exe ../../tools/blender/Canopy_Hands.py
node build.cjs --out=Checks/Motion0.html --qa
```

The authoring script writes `cast/handMotion.json`, `source_assets/Canopy_Hands.blend` and the Blender sleeve image. The inspection script reads `Checks/pose0.json` from the browser test and writes `source_assets/PatrolFit.blend`, its render and `fit.json`. The older `cast/handMotion.blend` is preserved as a reference. The original pose and suit license notices remain with the project.

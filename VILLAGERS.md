# Canopy • Villagers in Blender and Three.js

**The shipped villagers use both workflows.** The anatomical heads, necks, forearms, hands, eyes, eyebrows, teeth, clothing, shoes and hairstyles are fitted derivatives of [MakeHuman's CC0 assets](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html). Canopy's Blender work adds individual adult face sculpts, animated gaze, upper and lower lids, mouth shapes, independent brows, fingertip movement, fitted nails, hair fibres and wardrobe accessories. [Source record, exact asset names, hashes and licensing](Canopy/Source/assets/source-art/Residents/SOURCES.md) covers the imported art.

**Choose A** to revise the supplied people and motion directly in Blender. **Choose B** to source another commercial-friendly character. For a distributable code archive the MakeHuman route avoids project-specific restrictions on raw model redistribution when you use only the verified CC0 components.

## What you can check now

1. From Classic, choose a village and turn off patrols. Approach a resident with empty hands. Watch the wrist turn, finger motion, small smile, clothing folds and different hairstyles. Walk beside them and look at the foot contact and weight shift.
2. Observe the same village while the residents are alarmed. The startle leads into a faster stride. The pose after reaching a home differs from the crouch outdoors.
3. Open `Canopy/Source/assets/Residents.blend` for the ten individually fitted residents. Select a person's armature and inspect its named Idle and Greet actions in **Dope Sheet → Action Editor**. The personal Idle covers frames 0–1110 and the greeting covers 0–132. The individual faces, clothes and skin materials are editable.
4. Open `Canopy/Source/assets/villager.blend` for the shared rig and ten base actions. Select `VillageRig`, switch to **Dope Sheet → Action Editor**, choose a take and set the scene end to its final frame below. The shared model starts with neutral identity controls. The generated far meshes and unused outfits are hidden in the Outliner to avoid overlapping geometry.

| Action | Final frame | What to review |
| --- | ---: | --- |
| Idle | 222 | Shoulder movement, breathing and glance |
| Walk | 76 | Planted feet, hip shift and arm counter-swing |
| Greet | 132 | Shoulder lift, wrist wave and return |
| Visit | 190 | Looking down to one side and moving a hand |
| Startle | 31 | Quick recoil and guarded hands |
| Flight | 40 | Shorter contact time, torso lean, longer stride |
| Shelter | 156 | Bent knees, raised arms and cautious glances indoors |
| Cover | 211 | Lower outdoor stance and slower look around |
| Flinch | 19 | Short interruption and recovery |
| Settle | 64 | Loss of balance, descent and resting pose |

The shared GLB contains ten actions sampled at **60 Hz**. The individual greeting and idle curves are stored separately in `cast/Residents.json`. They cover 17 facial and hand controls per frame. Body and facial timing use separate clocks. For example, a resident can blink or shift attention without changing stride. The game blends them with a separate [Three.js AnimationMixer](https://threejs.org/docs/pages/AnimationMixer.html) for each person. Travel distance controls stride timing. Route movement, attention toward the player and small ground corrections remain interactive. The host shares the resident's state with the other player. Small timing and gaze differences are possible. Rendering speed still depends on the device.

The villagers are original fictional adults built with licensed human assets. Anatomical meshes, material maps and animated shapes improve close views. The project still uses simulated skin shading and mesh hair. It has no scan of an individual person, performance capture, strand simulation, individual finger skeleton or cloth solver. Hair, sleeves and straps can intersect at extreme poses. Falls follow the authored motion and can intersect uneven ground or nearby walls.

## Option A • Build and finish your own human

Work from `Canopy/Source`. Keep a separate backup of your Blender artwork before changing the generator.

1. **Set proportions and neutral pose.** Use meters, Z up, front facing −Y in Blender. The supplied adult stands about 1.77 m tall with ankles 0.103 m above the ground and the pelvis at 0.905 m. Duplicate the base body as a sculpt reference. Match joint centers to the existing armature. For a larger body, adjust soft tissue first and keep both hands clear of the torso.
2. **Sculpt, retopologize and test.** Use your own reference photos or consented scans. Shape the jaw, eyelids, brow, nose, lip corners, ears and cheek planes. Retopologize over the sculpt using mirror and shrinkwrap. Keep quad loops around the mouth and eyes, the shoulder socket and hips. Add two support loops on each side of bending elbows and knees. Check normals, remove doubles, and test the deepest crouch early. Bake fine detail from the high-resolution sculpt to the runtime mesh.
3. **Create skin, hair and clothing.** For a textured replacement, unwrap a conventional UV atlas with seams behind the ears, on the inside of limbs and under the hairline. Use a neutral-light skin base, subtle tone variation, a tangent-space normal map and roughness variation at the forehead, cheeks, brow and nose. Start with a shared 2K face/body atlas for close views and 1K clothing. Use hair cards with alpha clipping or sculpted locks and separate eyebrows. Layer seams, pocket edges and folds at compression points. Remove unseen skin beneath permanently covered clothes. Follow the material steps below before replacing the original mesh.
4. **Bind the rig.** Keep `VillageRig` and its bone names. Bind the mesh in rest pose with an Armature modifier. Transfer vertex groups from `Resident` by nearest face interpolation. Normalize weights, limit to four influences, then smooth shoulder, elbow and hip transitions. Keep shoes bound to the feet, rigid glasses on the head, and split skirt or apron weights between the thighs. Verify that the low-resolution body and accessories use the same bind matrices and bone order.
5. **Polish the actions.** In Pose Mode, adjust a copy of the take using the Graph Editor and keyframe the relevant rotations and pelvis translation. Retain the original name and frame range in the exported file. Keep locomotion in place, match the first and final samples of loops, and check the body from front, side and above. For simple pose edits, use Auto Keying with a frame range selected and proportional editing in the Graph Editor. Keep unused takes protected with Fake User. Save the edited `villager.blend` and use the export-only command below.
6. **Edit facial and hand motion.** Select the shared armature and inspect its custom properties. Drivers on seven meshes follow the sampled controls. To revise a blink, edit the Blink curve and inspect the matching lash and eyelid keys. To revise a greeting, adjust the action on a chosen person in the lineup and export the performances below.

   | Region | Blender controls |
   | --- | --- |
   | Eyes | Blink, EyesWide, LookEast, LookWest, LookHigh, LookLow |
   | Eyebrows | BrowLiftL, BrowLiftR, BrowInner, BrowKnit |
   | Mouth | Welcome, SmileBias, Jaw, RoundLips, LipTension |
   | Fingers and nails | PalmL, PalmR |

   The direction keys turn both eyes around their optical centers. Nearby attention toward the player offsets those movements in local head coordinates. A walking resident uses the idle eyelid timing independently of the stride. Mouth movement follows authored greeting beats. There is no speech recognition or audio-derived lip sync.

7. **Vary silhouettes.** In `src/villagers.js`, `residentWardrobe` stores a color palette and a list of mesh names for each name. Pick one of Crop, Twist, Wave or Pony and one of Linen, Stripe or Cotton. Add accessories from GardenHat, Apron, Spectacles and MarketBag. In `residentPortraits` choose a fallback atlas tile (0–3) then four weights for ProfileA through ProfileD. The game also applies one resident-specific correction such as `FaceLina`. The ten corrections vary chin height and breadth, jawline, cheeks, nose bridge, lip fullness and asymmetry. Use one named correction at a time. Canopy folds these fixed shapes into the cloned geometry once at load, leaving 13 expressive controls active on the skin. Skin color maps are assigned separately per resident by `src/residentSkin.js`. Match face, hair and glasses before editing the width or depth controls in `fitPortrait`. The runtime scales each figure and applies clothing dye by height. Keep the ten existing IDs and route order for multiplayer consistency.

## Option B • Bring in a licensed model

1. **Select a model and save evidence.** Record its URL, creator, license and version, download date, invoice or receipt, attribution and any permitted modifications. Check separate rights for hair, outfits and textures. A license to ship a game may exclude giving someone the editable source or putting a GLB in a public repository. Canopy embeds the asset in readable HTML, so check extraction and redistribution terms before distributing a restricted pack. A scan of an identifiable person also needs appropriate permission for the intended portrayal.

| Source | Commercial game and source-sharing considerations |
| --- | --- |
| [MakeHuman](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md) | The bundled base assets and qualifying exported characters use CC0. This is a practical free route for a redistributable project. Check any community downloads separately. See [MakeHuman’s export FAQ](https://static.makehumancommunity.org/makehuman/faq/can_i_sell_models_created_with_makehuman.html). |
| [Adobe Mixamo](https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html) | Free with an Adobe ID under Adobe’s royalty-free game usage terms. Its [distribution FAQ](https://community.adobe.com/questions-696/mixamo-faq-licensing-royalties-ownership-eula-and-tos-589400) excludes public redistribution of raw character and animation files. Keep these out of a shared source ZIP. |
| [Epic MetaHuman](https://www.metahuman.com/license) | Epic allows use with other engines under its Unreal Engine license and advertises free use below USD 1 million in revenue. For commercial eligibility, seat and royalty rules, review the [current EULA](https://www.unrealengine.com/eula/unreal) for the developer and product. Check any additional assets separately. |
| [Reallusion Character Creator](https://www.reallusion.com/license/content.html) | Commercial software and content, with no blanket free game license. iContent covers internal workflows. Check exportable Standard rights and the specific component grant carefully. Reallusion’s page includes older Extended terms alongside updated Standard terms. For multiple characters, confirm which terms cover the purchase and get written clarification if unclear. |
| [Sketchfab](https://sketchfab.com/features) | Check the license on each downloadable model. [CC0](https://creativecommons.org/publicdomain/zero/1.0/) permits commercial adaptation. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) requires appropriate credit, a license link and a change notice. Keep the author, source and supplied notices. Skip editorial-only and NC assets for commercial use, ND for this edited workflow, and assess share-alike obligations separately. |
| [Unity Asset Store](https://unity.com/legal/as-terms) | For a free, nonrestricted asset covered by the standard EULA, Appendix 1 §2.2 allows embedding in a game with substantial original content. Keep the raw model out of redistributed source. Check for custom licenses, restricted assets and per-seat terms. |

2. **Obtain the character.** For the free MakeHuman route, create a fictional adult with the built-in body, apply built-in hair and clothing, select a neutral pose and export an FBX with textures. For Mixamo, download a clothed character in a neutral pose. For other sources, get a permitted FBX or glTF export and the texture files. Check the downloaded asset’s actual terms before importing.
3. **Clean up in Blender.** Open a copy of the Canopy file, choose **File → Import**, and select FBX or glTF 2.0. Place the feet at the origin, face −Y, and match the reference at real scale. Apply rotation and scale to the unbound mesh. Remove cameras, lights, unused shape keys, duplicate armatures and hidden geometry once you have a backup. Replace high-density hair grooms with an optimized card or mesh hairstyle. Inspect the silhouette in profile.
4. **Reuse the Canopy motion.** The simplest route is to fit the new mesh to `VillageRig` in rest pose, transfer weights and keep the ten original actions. For a rigged import that needs a pose conversion, place the source and target rigs in matching A poses. Use temporary Copy Rotation constraints or an intermediate aligned rig to match bone axes, map the chains below and copy pelvis translation with leg-length scaling. Preview `Walk` and `Shelter`, then bake each action to the Canopy rig with Visual Keying, step 1 and 60 fps. Verify the feet stay planted, clear the temporary constraints and remove the imported rig from the export. The [Three.js SkeletonUtils reference](https://threejs.org/docs/pages/module-SkeletonUtils.html) also describes clip retargeting for a custom loader.
5. **Create wardrobe variants.** Use two or three different base faces and builds before recoloring. For separate meshes, keep one named body per detail level and bake face variants into compatible shape keys with identical topology. Set a stable morph weight per resident ID after cloning and match the far silhouette. Coordinate hat size, hairstyle, posture, walking speed, accessories and fabric palette. Keep varying outfits within the purchased rights.

| Imported anatomy | Canopy names |
| --- | --- |
| Hips, torso, neck, head | `Pelvis`, `Chest`, `Neck`, `Head` |
| Upper arm, forearm, hand | `ArmL`, `ElbowL`, `HandL` and corresponding R bones |
| Thigh, calf, foot | `ThighL`, `ShinL`, `FootL` and corresponding R bones |

Match by physical position. In this file the L joints sit at negative Blender X. When an imported rig has many spine bones, consolidate the pose into the chest and pelvis and check the result before baking.

## Finish either workflow in Canopy

1. **Choose one material path per mesh.** The supplied anatomical meshes have a `canopyPortrait` custom property. They use conventional UV maps, a 3072-pixel fallback skin atlas, separate skin and garment relief and roughness maps, and cutout hair layers. The runtime keeps individual medium skin maps and selects higher-resolution data for the nearest residents. The supplied apron, glasses, garden hat and bag use vertex colors with material codes in UV0.x, encoded as `(zone + 0.5) / 32`. Preserve these formats when editing the corresponding meshes. For each replacement, select the **mesh object** in Blender. Go to **Object Properties → Custom Properties → New → Edit**. Name the property `authoredPBR`, choose Boolean, then turn it on. Repeat for the far body, details and any imported accessories. The included exporter writes custom properties. When replacing the main head, transfer its expression shape keys and drivers if you want to keep the facial and hand animations. A replacement with only the skeleton still plays joint motion. The loader preserves the atlas, skips procedural recoloring and clones the material so one resident can have a different tint while sharing the original image textures. Keep one material per skinned object to preserve mesh names. Combine material regions into a single atlas before export.

   Use Principled BSDF with base color in sRGB and normals, roughness, metallic and occlusion as Non-Color data. Use the Normal Map node for tangent-space normals. Keep skin and cloth metallic at zero. Bake procedural effects to images for glTF and verify everything in daylight and shadow. Clone materials before changing one resident’s colors. Keep shared image textures.

2. **Set levels of detail.** Retain `Resident`, `ResidentFar` and `CloseDetail` as separate skinned objects. Transfer weights across levels. Do a silhouette pass after simplification, especially around fingers, hair and ears. The supplied portrait skin uses 17,376 triangles, the far skin 3,301. A resident also draws one outfit, one hairstyle and shoes. Hair fibres, individual brow strands, nails, lashes and glasses enter at 7 m and leave at 9 m. The main brow layer, mouth mesh and eyes remain through the medium range. The far skin, garment and shoes take over beyond 20 m and swap back inside 17 m. Use the suffix `Far` for a corresponding garment mesh, for example `LinenFar`. The linen outfit drops from 16,672 to 2,499 triangles and the shoes from 3,320 to 863. The same atlas and normal maps serve all levels. The game hides residents outside 45 m or 64 m depending on detail. These changes reduce drawing cost. Both skin meshes stay in memory.
3. **Export to the expected asset.** Preserve the armature, action names, frame ranges and skinned object names above. Keep accessories as separate meshes with unique names matching `residentWardrobe`. Use binary glTF, skins, active vertex colors, animations in Actions mode, sampling every frame, and no scene-range limit. `build.cjs` already embeds `assets/villager.glb`; `buildVillagers` clones the loaded scene with the skeleton intact. No separate asset server is needed.
4. **Export a saved edit.** From `Canopy/Source`, use a Python environment with Blender’s `bpy` 5.2 module. This command opens the saved file, exports and validates the named clips, timing and required LODs, then replaces the GLB. The development workspace uses `cache/blender/python.exe`; that local environment is excluded from source distribution.

   ```sh
   python resident-actions.py
   ```

   **Regeneration overwrites both the Blender file and GLB.** Use the command below only to recreate the original figures and motion from `villager-workbench.py`, `resident-portrait.py`, `resident-expression.py`, `resident-detail.py`, `resident-actions.py` and the included art subset. The optional asset conversion tools are covered in the source record. Back up any artist edits first.

   ```sh
   python villager-workbench.py
   ```

5. **Save a personalized performance.** The master and the ten-person lineup are separate Blender files. If you edited the individual Idle or Greet curves in `assets/Residents.blend`, save it and run the first command. It repacks the named 60 Hz channels in `cast/Residents.json`. Only rebuild the full lineup with `python resident-cast.py` when you intend to replace the lineup from the shared master and source profiles.

   ```sh
   python resident-performance.py
   ```

6. **Check the data.** Run these checks in `Canopy/Source`. The Python checks use Blender's Python module. The Node check uses the bundled Three.js loader and animation system. Each runs without a browser, GPU or image output.

   ```sh
   python resident-face-qa.py
   python resident-detail-qa.py
   node resident-qa.cjs
   ```

   The checks sample facial drivers, lid closure, jaw span, stance, ten unique adult identities, gaze direction, material bindings and three levels of detail. They enforce this cast's mesh names and topology. Update the landmark indices if you intentionally retopologize the face. These data checks cannot establish final lighting quality, visual realism, frame rate or the absence of clothing intersections.

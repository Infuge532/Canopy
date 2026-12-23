# Canopy • asset and tool register

## Phase 0 additions • 16 December 2026

No new third-party game art, video, recordings, commercial character licenses, voices or sample levels were acquired. The following are project work. Original contributions retain the project's terms. All underlying third-party notices remain applicable.

| Deliverable | Origin and changes | Related files |
| --- | --- | --- |
| First-person sleeves and gloves | Original sewn sleeve geometry and weave. Glove topology derived from DanlyVostok's tactical suit, CC BY 4.0. Uses the existing Microsoft hand-pose samples under MIT. Updated finger controls, poses and fit. | source_assets/Canopy_Hands.blend, Canopy/Source/cast/handMotion.json |
| Patrol fit study | Same suit, adapted gear, blended skin weights and posture correction. Motion references below. | source_assets/PatrolFit.blend, tools/blender/PatrolFit.py |
| Loop repair | Derived from the existing BAMEN motion donor and adapted 100STYLE and Quaternius clips, as credited below. Corrected early rotations and ankle swing in four clips. | source_assets/Locomotion.blend, Canopy/Source/cast/locomotion-repair.json |
| Low vault | Original trajectory and timing. Existing project jump donor from the Quaternius library, CC0. | source_assets/LowVault.blend, tools/blender/low-vault.py |
| Bird | Original geometry, UVs, vertex colors, skeleton and Flight action, with a procedural path in the game. | source_assets/FlightBird.blend, Canopy/Source/assets/flightBird.glb |
| Smoke study and two atlases | Original procedural density, lighting and timing. No footage. | source_assets/Plume.blend, tools/blender/plume.py, Canopy/Source/assets/plume* |
| Map, HUD, recorded test evidence | Original changes and captures of this project, including the assets credited here. | Canopy/Source/src/trail.js, Canopy/Source/src/damageInfo.css, evidence/ |

## PvP map surfaces, props and skies • 22 December 2026

All of these are from [Poly Haven](https://polyhaven.com) and are [CC0](https://polyhaven.com/license): free to use, change and ship, no credit required. Each asset's page is `https://polyhaven.com/a/<name>`. `Canopy/Source/real-build.cjs` shrinks them (WebP pictures, fewer triangles, whole-number points) into `Canopy/Source/assets/real/`, and `index.json` there lists what is packed.

| Kind | Names | Changes |
| --- | --- | --- |
| Surfaces | asphalt_02, brown_mud_03, concrete_floor_damaged_01, concrete_layers_02, corrugated_iron_03, damaged_plaster, decrepit_wallpaper, dirty_carpet (its weave only), dirty_concrete, floor_tiles_06, herringbone_parquet, interior_tiles, leaf_scattered_gravel, metal_plate, monastery_stone_floor, mossy_stone_wall, old_stone_wall, painted_metal_shutter, red_brick_plaster_patch_02, rubble, seaworn_stone_tiles, weathered_brown_planks, worn_mossy_plasterwall, worn_plaster_wall, worn_tile_floor | Resized to 1024 and 512, recompressed |
| Repainted surfaces | The `cont_*`, `sheet_*` and `peel_*` pictures | Poly Haven rust, painted-metal and peeling-paint scans with the paint recoloured by this project. The source of each is the `of` field in `index.json` |
| Props | ArmChair_01, cardboard_box_01, cement_bag, concrete_road_barrier, exterior_aircon_unit, hand_truck, industrial_wall_lamp, lifebuoy, metal_trash_can, old_tyre, portable_generator, propane_tank, sofa_02, trashbag, utility_box_01, vintage_suitcase | Triangles reduced, textures resized, a few colours muted |
| Skies | overcast_soil, kloofendal_overcast, kloofendal_misty_morning (puresky versions) | Stored as WebP, colour cast removed, clouds sharpened in the shader |

The look is modelled on worn-camera footage in general. Nothing was taken from the game Bodycam or from Call of Duty.

## Retained game sources

- [Characters and motion credits](../Canopy/Source/src/cast-credits.md) give source links, creators and transformations. DanlyVostok and BAMEN suit and rig sources, and Ian Mason, Sebastian Starke and Taku Komura's 100STYLE movement library, are credited under CC BY 4.0. Quaternius movements and the Mint fox are CC0. The earlier alternate Fox sample has [separate model and animation credits](../Canopy/Source/src/fox-license.md) for PixelMannen, tomkranis, AsoboStudio and scurest. Original notices remain in place.
- [MakeHuman resident sources and modifications](../Canopy/Source/assets/source-art/Residents/SOURCES.md) and [portrait data](../Canopy/Source/assets/source-art/Portraits/index.json) document CC0 anatomy, hair and clothing sources and custom bakes. These remain the input for the runtime skin consolidation. Existing project bear and fox layers are consolidated at runtime.
- [Microsoft Mixed Reality Toolkit](../Canopy/Source/cast/mrtk-license.md) and [Animate.css](../Canopy/Source/cast/LICENSE) retain their MIT notices. [Additional notices](../Canopy/Source/src/overhaul-credits.md) cover WebXR hands, Poly Haven and Mint. [Environment and kit register](../Canopy/Source/src/camp-credits.md) lists the individual Poly Haven sources and CC0 materials. Existing bundle notices are retained.
- This register follows the bundled source records. It does not certify an independent audit of every historical asset or confer a license to redistribute third-party source material beyond its terms.

## Development dependencies

The [package manifest](../tools/animation/package.json) and [frozen lock](../tools/animation/pnpm-lock.yaml) identify the experimental tool stack. The development install stays outside the packaged app. Entries below are the installed direct packages' declared licenses.

| Package | Version | License |
| --- | --- | --- |
| three | 0.170.0 | MIT |
| three-mesh-bvh | 0.10.1 | MIT |
| three.quarks | 0.16.0 | MIT |
| @dimforge/rapier3d-compat | 0.21.0 | Apache-2.0 |
| recast-navigation | 0.44.0 | MIT |
| postprocessing | 6.39.6 | Zlib |
| lil-gui | 0.21.0 | MIT |
| @gltf-transform/core, extensions, functions | 4.5.1 | MIT |
| meshoptimizer | 1.3.0 | MIT |
| gltf-validator | 2.0.0-dev.3.10 | Apache-2.0 |

Blender 5.2.6 LTS via bpy is the authoring tool. No Blender runtime is bundled. Node, Python, pnpm, Playwright and Sharp run builds and tests. The existing Electron distribution retains its own runtime license files and third-party notices. Preserve those files in any subsequent build.

## Phase 0.5

Grade curve adapted from [postprocessing](https://github.com/pmndrs/postprocessing), version 6.39.6. The Zlib license and modification notice accompany the shader in Canopy/Source/src/lighting.js. Stride motion authored for Canopy on the existing rig.

## Phase 0.6

Rapier JavaScript compatible runtime 0.21.0, Apache 2.0. [Source](https://github.com/dimforge/rapier.js) and [bundled license](../Canopy/Source/src/RAPIER-LICENSE.txt).

QA builds include [lil-gui](https://github.com/georgealways/lil-gui) for live response adjustments. [MIT terms](../Canopy/Source/src/lil-gui-LICENSE.md).

## Pacific mission assets, phases 1–5

Transport, wardrobe, props, runway and flight control tracks are original project work. Portraits use the existing licensed Canopy resident head library and morph performances. Human bodies reuse the field suit and associated animations. Refer to [cast credits](../Canopy/Source/src/cast-credits.md) and [additional game credits](../Canopy/Source/src/overhaul-credits.md). The mission script is supplied by the project owner. No new external models were added in these phases.

## Pacific mission, phases 6–11

* The [CMU Graphics Lab motion capture library](http://mocap.cs.cmu.edu/) supplied the Vicon movement data. The database was created with funding from NSF EIA-0196217. See the [transfer log](../evidence/cast-refit/capture/provenance.json). [Rokoko Studio Live for Blender](https://github.com/Rokoko/rokoko-studio-live-blender) is a development tool. Its code and the unprocessed motion data are excluded from the archives.
* Local voice synthesis used [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) and [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx). The model is published under Apache 2.0. The game carries Vorbis outputs and derived mouth timing. See [voice sources and dependency versions](../tools/audio/README.md). The audio model, phonemizers and inference libraries stay outside the distributed game.
* Music and propeller sounds were synthesized for this project using [score.py](../tools/audio/score.py). The rebuilt aircraft, stair assembly, clothing additions, expressions, canopy extension, grass, saw and gate were made for this project. See earlier entries for materials, rig and resident head sources.

## Drop-in characters • 18 December 2026

| Deliverable | Origin and changes | Related files |
| --- | --- | --- |
| Stand-in test person | Original blocky figure, skeleton and Idle, Walk and Wave clips, generated by script. Ships switched off. | tools/custom-cast/make_standin.py, data/characters/custom/standin.glb |
| Your MetaHumans | Add a row here for each character you drop in: who made it, the tool (MetaHuman Creator under Epic's Unreal Engine EULA), where its clips came from, and what you changed in Blender. Don't use Unreal sample or template animations. | data/characters/custom/ |

## Recorded sound • 22 December 2026 (2.27)

| Deliverable | Origin and changes | License |
| --- | --- | --- |
| Footsteps, map beds, map noises, gear (`steps`, `maps`, `kit`, `amb_meridian`, `amb_drydock` in Canopy/Source/assets) | USC / Sunset Editorial "Red Library" on [archive.org](https://archive.org/details/Red_Library_Footsteps_1). Cut, cleaned, balanced and looped. | CC0 |
| Fifty gun sounds (`guns`) | [The Free Firearm Sound Library](https://opengameart.org/content/the-free-firearm-sound-library), Still North Media. Repitched, layered and shaped per gun. | CC0 |
| Power sounds (`fx`) | Generated for Canopy, some layered with the two libraries above. | Project work and CC0 |
| Impact and breakage sounds (`impacts`) | Generated for Canopy; surface hits, wood and plaster are layered with the libraries above. Glass is fully generated. | Project work and CC0 |

Full file list and rebuild steps: [tools/audio/sound/SOURCES.md](../tools/audio/sound/SOURCES.md).

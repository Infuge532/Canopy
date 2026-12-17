# CANOPY 1.7.0 development and test record

## 1.7.0 frontier release

| Owner | Delivered | Evidence |
|---|---|---|
| World | 36 woodland lots plus two villages with eight homes and four workplaces | 48 entries, exits and pickups. Ten route checks, no interior trees, five guarded properties and zero guards in exploration mode. Checked persistence across streaming in one session |
| Character motion | Five civilian residents per village with Blender rig, outfits, waves, tips and paths | Ten distinct spawns with walk and greeting tests. Local cosmetic schedules per client. Stylized game art based on fictional communities |
| Interface | Two fictional lens overlays with separate zoom transitions | Chrome checked centered views, release, switching selection, pause and compact mode. No persistent white dot |
| Integration | Direct selection for both village starts, versioned executable, seven quick slots and 54 survey markers | Launched the extracted Windows archive and deployed in Mango Crossing. Checked controls, crouch, health, settings and zoom. Mac verified structurally only |

The separate Blender library contains authored animation assets. Canopy still uses its procedural controls and runtime clips in gameplay. The performance comparison below describes 1.6.0. It is not a benchmark of the larger 1.7.0 world.

## 1.6.1 Windows follow-up

Reproduced the persistent center dot and small 0 Hands caption using the extracted 1.6.0 Downloads archive. The top-row key worked in a new profile. The previous test checked the mode label and missed the always-visible dot and low visibility of the control.

The new release removes the center circle and adds a dedicated leftmost COMBAT slot with a fist icon, highlighted selection, alternate keypad binding and scroll selection. Keyboard remaps update the slot. Version labels on the lobby, menu and title come from the package metadata. Windows ZIP extraction now produces a version-specific folder and executable. The Windows smoke test accepts an executable path and checks the visible slot, version, absent dot, restore behavior, number pad and scrolling.

## Release checklist

The supplied 1.4.2 ZIP contained scripts and a hand rig but lacked packed game art and the font. The working project retains the original engine and restores packed DATA, SCANS, GROVE and Barlow. Checkpoint 05b6391 preserves the original input and 1dd99fb records the first integration pass. The project folder keeps its 1.5 name. Check package.json for the release number.

| Area and owner | Implemented | Verification and limits |
| --- | --- | --- |
| Recovery · Integration | Offline game data, eight additional [Poly Haven](https://polyhaven.com/license) props and credits | Restored 1.4.2 comparison build and final offline build. Some inherited source art is packed only |
| Trenches · Integration | Four walkable crossings, separate upper and lower surfaces, continuous sliding along wood, clearance overhead, map marks and graded approaches | Passed 72 crossings, 12 full lower routes, 164 wall pushes and four jump checks. See below |
| Traversal · Motion | Window vaults, obstacle checks, grounded directional rolls, toggle or held crouch, reduced motion, first-person posture | Tested 48 window approaches and nine pickup paths during development. A roll requires free landing space |
| Hands · Motion | Glove overlay with 1,872 new vertices, five spring-driven digit channels and 185 baked animation frames | Tested resting, reaching, two consecutive actions, switching, holding, item use and return to unarmed mode. Original palm topology retained |
| Characters · World | Four uniform palettes, 123 Blender outfit details using shared skeleton weights, 10,980 extra triangles per detailed costume | Chrome checks for visible drift while lifting, turning, releasing and after settling. One additional draw per detailed costume. Uses the existing character skeleton |
| Body motion · World and integration | Joint constraints, lift and lower poses, lagging limbs, two support points and moving cloth | Settled test body stayed fixed while fabric moved. Approximate contact and cloth, possible clipping in cramped spaces |
| Equipment · Integration | Original Blender display sculptures, variant selection, hand transitions and a temporary falling prop | Checked all six HUD selections in the Windows app. Existing first-person AR and knife remain. New patrol art appears on nearby opponents |
| Close contact · Integration | Unarmed mode, alternating strikes, temporary grapple, five shuffled close-contact animation variants, game effects settings | Seven checks over 1,149 simulated frames. Styles can repeat after another style. No targeted injury executions or full anatomical simulation |
| World · World and integration | Additional stations, four remote sites, regional routes, streamed terrain, ground contact and density tiers | Map audit covered 15,486 seam samples and 124 approaches. Maximum measured seam error under 0.000002 m. Dynamic combinations remain possible |
| Trees and fires · World | Tree cut state, falling and collision, drifting particles, lit fires and packed state | Tested 12 tree cuts, unloading and reloading, and four fires. One nearby dynamic fire light with ground shading. No separate moving shadow map per fire |
| Light and water · World | Day and night changes, foliage motion, water surface and [Mint splash geometry](https://mint.gg/free-3d-models/water-splash) | Reviewed day and night images and bounded particles. No full fluid or weather simulation |
| Interiors · Integration | Doors, seating, rest, notes, pickups and two field stations | 4,452 movement steps, 30 seats, eight doors, eight notes, 50 pickups. No obstructed, untargetable or floating items reported in this pass |
| Interface · Interface | Survey scales, waypoints, inventory previews, remapping, controller navigation, detail and comfort options | Tested compact and desktop sizes, 14 item previews, persistence and simulated controller inputs. No physical gamepad test |
| Sound · Integration | Surface and interaction cues, cloth movement, equipment, water, animal and camp ambience | Event paths tested during development. No calibrated spatial audio or speaker listening study |
| Survival and effects · Integration | Three visual levels, bounded pools and particles, exploration and accelerated survival progression | Tested 738 interaction frames and 2,940 simulation frames. Advanced ten days programmatically. Full uninterrupted run remains untested |
| Duo · Integration | Host-driven world state, shared interactions, equipment, hand states and disconnect handling | 35 local WebRTC conditions passed in two Chrome clients. No WAN quality guarantee or public matchmaking soak test |
| Desktop · Integration | Windows x64 ZIP, universal Mac DMG, source archive | Windows app launched with separate profile, CTRL movement, settings, pause, infinite health and equipment labels checked. Mac volume, embedded game and 14 dual-architecture binaries validated on Windows. No macOS launch test or Apple notarization |

## Trench investigation

The former overhead panels had no separate walking height. Continuous banks and individual post collisions competed with movement at their edges. The replacement uses the same slope for rendered boards and foot placement. The map draws each crossing. Walking, rolling and carrying sample the correct surface from previous height. A continuous inner wall resolves side pressure along the curve.

The first automated run reproduced an exit deflection and a 0.71 m height change. The second run isolated a boulder reaching into the east landing after a terrain correction. The final run passed 7,960 movement steps with a maximum 0.121 m vertical change between bridge samples. Tests used the game movement solver at 20, 60 and 120 simulated FPS in both directions. The separate stationary camera samples measured 131.5 FPS on deck and 144.6 FPS below, with 95th-percentile frame intervals of 10.4 ms and 7.4 ms. These are short local runs. They cannot rule out every stutter on another machine.

## Performance comparison

Chrome, RTX 3060, Direct3D 11, 1280 × 720, frame cap disabled, fixed opening trail view with patrols off. Each sample counts 100 renders including all passes. Timings vary with background activity and shader caches.

| Sample | Restored 1.4.2 | 1.6.0 |
| --- | ---: | ---: |
| Startup | 20.49 s | 20.27 s |
| Frames per second | 125.59 | 109.22 |
| Median frame interval | 8.0 ms | 8.7 ms |
| 95th percentile | 8.3 ms | 12.5 ms |
| Draw calls | 1,006 | 895 |
| Submitted triangles | 5,377,896 | 3,133,884 |
| Textures | 174 | 170 |
| Geometries | 407 | 443 |

Submitted triangles fell about 42%. The measured trail frame rate also fell 13%. The expanded simulation and rendering need further profiling, particularly on lower-powered systems. Use Low power with a 30 or 45 FPS cap to limit work. No energy use was measured.

## Remaining checks

- Launch and sign on native Macs, then verify input and frame pacing on Intel and Apple silicon.
- Test physical controllers, prolonged two-machine sessions and network interruption under WAN latency.
- Profile a long, populated session on lower-end hardware. Retest unusual combinations of carried objects, moving actors, sloped terrain and doors.
- Review the archived comparisons in Canopy/Checks. The images and JSON are representative development samples, taken at different stages of the overhaul.

Blender 5.2.6 ran headlessly through an isolated local Python environment. No virtual machine was created. Nonfatal thumbnail and cache warnings occurred while saving the editable artwork. The game uses exported assets and does not require Blender.


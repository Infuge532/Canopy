# Canopy • Phase 0.5 / Movement, HUD and rendering

## 1. What changed

Six movement speeds, timed sprint burst, slide, prone, shoulder lean, anticipatory jump, roll, swimming and step audio. Added close-wall handling, delayed sprint recovery, camera response, surface effects, a short throw option, a timed arc preview, a radial equipment menu, directional cues, replay and retry. Added a lighter HUD, configurable comfort settings, two Ultra shadow cascades, local contact shade, responsive vegetation and a fused post-processing pass.

## 2. Files

Under Canopy/Source, see src/stride.js, src/strideArt.js, src/game.js, src/bodyCam.js, src/fpRig.js, src/roll.js, src/traversal.js, src/replication.js, src/charges.js, src/impacts.js, src/fieldHUD.js and CSS, src/bindings.js, src/options.js and HTML, src/trail.js, src/lobby.js, src/lighting.js, src/cinema.js, src/world.js, src/habitat.js, src/river.js and src/daylightCycle.js. Build registration is in build.cjs. [Movement data](../data/combat/movement.json) and [editable motion](../source_assets/Stride.blend) are separate.

## 3. Tools

[Stride.py](../tools/blender/Stride.py) authored the 60 Hz channels in Blender. Three.js runs the scene. The new grading pass uses the pmndrs tone mapping implementation. Playwright, WebGL counters and browser MediaRecorder are local test tools.

## 4. Visual evidence

![In-game slide](../evidence/05/motion/game-slide.jpg)

![Blender swim stroke](../evidence/05/motion/Blender-stroke.png)

![Underwater controls](../evidence/Run05/session/dip.jpg)

![Equipment wheel](../evidence/05/hud/wheel.jpg)

[Recorded gameplay](../evidence/Run05/session/play.webm) · [Rendering comparisons](../evidence/05/world/README.md) · [HUD evidence](../evidence/05/hud/)

## 5. Verification

Run node build.cjs --out=Checks/Run05.html --qa and node pace-qa.cjs Run05 --record in Canopy/Source. The scripted playthrough uses resets and fixed start locations. [Check results](../evidence/Run05/session/state.json) cover walking, jogging, sprint, burst, prone, lean, slide, swim, breath recovery, interruption and item timing. The [HUD tests](../evidence/05/hud/results.json) cover legacy keys, controller steps, preferences, map, wheel, alerts, replay and retries. The [expedition test](../evidence/Trial05/field.json) repeats three protected Solo starts, restores, damage and causes. Duo testing follows in 0.7. [Motion and collision checks](../evidence/05/motion/) passed 18 poses, six doorways and 72 shutter approaches, retaining all 36 initially traversable routes.

## 6. Performance

RTX 3060, headless Chrome, three 10-second stationary Solo samples during integration. Low Power 30.06 FPS, Balanced 56.74, Ultra 57.64. These rates include neither ten players nor a Mac. Shadow updates cost more on Ultra. See the separate geometry measurements.

## 7. Quality gates

Pass in sampled views for active poses, first-person layer and FOV, eight-plus captures, transition recovery, exposure, correct display of materials, and measured FPS reporting. Fail to certify planted feet on all surfaces, absence of clipping, all transitions and finger limits, universal blink and idle behavior, complete interaction library, interior light leaks, LOD coverage and freedom from softlocks. The 60 FPS, integrated GPU and squad targets remain unproven. The patrol exceeds its triangle budget. Story companions, cutscenes and aircraft have no passing test here.

## 8. Known limits

New shortcuts preserve map controls, E interaction and Q aid. Hold Alt to walk, Alt with A or D to lean, L for prone, middle mouse to open the equipment wheel. J reveals the minimap. The clip captures the WebGL view without DOM or audio. The controller checks are scripted. The requested complete 0.25× contact audit, complete prop-specific motions, every environment interaction and the full paired action demonstration are incomplete. Local player, remote player, rivals, villagers, bears, foxes and birds each still have legacy components. Uses shared CharacterCore: NO for each until migration is verified.

## 9. Licenses

Zlib notice for postprocessing 6.39.6 in src/lighting.js. Original Blender edits reuse existing assets. [Register](asset_licenses.md).

## 10. Following phase

Phase 0.6 integrates character handling and camera behavior. Automatic progression replaces manual sign-off at the owner's request.


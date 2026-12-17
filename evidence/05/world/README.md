# Phase 0.5 • Rendering checks

On Windows, from Canopy/Source, build the QA copy with `node build.cjs --out=Checks/World05.html --qa`. Run `node phase-05-world-qa.cjs`. The harness uses Chrome with a 960 × 540 viewport. Its captures use the game's actual render path, with pressure from other test jobs possible. The before captures used the preceding renderer and the same harness with `--before` before any renderer edits.

All 12 after captures passed on Chrome ANGLE D3D11, NVIDIA RTX 3060. No reported page or WebGL errors. The pass included both preset transitions, a river view from below, night, dusk, angular blur while turning the camera, aim and injury controls, and a close shot with the ankle contact draw active.

| View | Triangles before | Triangles after |
| --- | ---: | ---: |
| Trail Low | 6,640,693 | 6,276,569 |
| Trail Balanced | 12,497,903 | 11,190,808 |
| Trail Ultra | 16,341,248 | 16,422,854 |
| River Ultra with shadow refresh | 6,805,975 | 8,060,838 |
| River Ultra at dusk with cached shadows | 3,399,230 | 2,951,323 |

Counters include the passes actually scheduled for each view, so a refresh includes more geometry than a cached frame. Readback samples ranged from 12 to 203 ms in the final run. Synchronous readPixels and changing presets make them unsuitable for measuring sustained gameplay FPS. The new near cascade adds cost on Ultra when its snapped coverage shifts and at quality changes. Some shots use more draw calls in exchange for smaller independently culled plant groups.

The renderer uses the installed pmndrs postprocessing 6.39.6 ToneMappingEffect fragment in the combined ACES pass. The Zlib license is embedded in lighting.js. To refresh the embedded shader from the installed dependency, run `node ../../tools/animation/film.cjs`. SSAO, bloom, shafts, damage fringing, focus and optional motion blur use game-specific GLSL. Moisture responds to bank height, terrain maps and the existing daylight cycle. The tests do not cover a separate rain system or sustained frame rates. No changes to the world layout or authored movement were made in this pass.

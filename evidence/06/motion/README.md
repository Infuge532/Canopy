# Character physics checks • Phase 0.6

The bundled game uses the offline WebAssembly distribution of [Rapier 3D compatibility package 0.21.0](https://github.com/dimforge/rapier.js). The package’s Apache 2.0 license and wrapper notice are in `Canopy/Source/src/RAPIER-LICENSE.txt`.

## Reproduce

In `Canopy/Source` with Chrome and the project's Node tools installed, run the following.

```powershell
node build.cjs --qa --out=Checks/Ragdoll06.html
node ragdoll-qa.cjs
node build.cjs --qa --out=Checks/carry.html
node carry-qa.cjs
node build.cjs --qa --out=Checks/Stacks200.html
node stacking-qa.cjs
```

For this review the carry and stacking scripts shared the same QA build. Their output paths were redirected to this evidence directory. The original assertions were retained.

## Results

* `ragdoll.json` records a partial leg reaction, the transition from animation into physics, a checkpoint round trip mid-fall, stair and level ground poses, a pickup and drop, and the first-person camera settling. The main test exercised 1,201 fixed steps across six physics worlds. All six released their native resources. The saved pelvis position was unchanged at restore.
* `game-release.jpg`, `game-tumble.jpg`, `game-stairs.jpg` and `game-settled.jpg` are in-game captures. The diagnostic camera is detached and the first-person mesh hidden. The numeric `floor` field measures the lowest named joint above the collision surface in metres. Clothing and boots can extend beyond the sampled points.
* `carry-*.jpg` show the first-person carry sequence. The carry checks also covered partner replay, ankle and hand motion, a wildlife pickup, zero post-settle drift in the tested drop, and ongoing wind response.
* `stack-placement.json` records the three successive drops and the restore test after the release damping adjustment. The top figure dropped 0.81 m when the supporting figures were removed. Contact clearance was zero to floating-point precision at the closest measured shell pair.

## Scope

The suit uses ten capsules, four limited hinges and five spherical joints with soft angular stops. Rapier advances in 1/90 s steps. The initial points come from animated bones and the output drives the pose. A temporary pivoted capsule supplies local reaction movement with a capped blend back to animation. First-person collapse uses a separate copy of the player's sampled joints so the camera can fall while the co-op revival location stays accessible.

Each simulation uses a local snapshot of nearby terrain, architecture and other support surfaces. It does not continuously reconstruct all moving obstacles. Native solver objects remain transient. Saved joint positions and velocities reconstruct constraints on load, so the following trajectory can differ slightly. These checks do not establish every possible pose, behavior of every animal rig, or a complete co-op match.

# First-person motion checks

Open `source_assets/Stride.blend` from the project root. Its timeline has markers for eleven 60 Hz takes. Select the named guides to edit their transform curves. The swimming section also includes the posed gloves and sleeves. The other takes drive the game camera, prop and body guides, so inspect their retargeted result in the game. The timing and spacing in `stride-clips.json` are inclusive.

Run these commands from `Canopy/Source` with the project’s Python, Playwright and Chrome installed.

```powershell
cache/blender/python.exe ../../tools/blender/Stride.py
node build.cjs --qa --out=Checks/Stride05.html
node stride-qa.cjs
```

The first command regenerates the Blender file, embedded animation samples and paired stroke illustration from the Python key list. Back up any manual Blender edits before regenerating. Skip that command to verify the checked-in runtime.

The browser script steps the player and hands at 1/60 second. It compares normal and reduced-motion rolls, tracks camera bank and field of view, follows a walk up to a real cabin shutter, checks the visibility of both hands in the river, and compares available front window routes with and without the new shutter colliders. `camera.json` records the sampled transforms and route counts. Its sampling rate is a simulation setting. The script does not measure display frame rate.

`game-*.jpg` are browser screenshots with the interface hidden. `Blender-stroke.png` is a separate render of the glove movement. Floor height, contact, arm constraints and smoothing are evaluated in the game. The captures cover specific camera angles and positions, so other terrain and scenery may still expose clipping.

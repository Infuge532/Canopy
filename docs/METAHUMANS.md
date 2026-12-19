# MetaHumans in Canopy

Canopy can now load any rigged character saved as a `.glb` file, MetaHumans included. You make the character in Unreal, clean it up in Blender, export one `.glb`, and drop it in `data/characters/custom`. The next build puts the person in the world.

## What a drop-in character does today

- Stands at the place you choose, scaled to the height you set, feet on the ground.
- Plays its idle clip, wanders around its spot if you give it a walk clip, and stops, turns and waves (if it has a wave clip) when you walk up.
- Hides past its draw distance and in Story Mode, unless you turn Story Mode on for it.

What it doesn't do yet: fight, take damage, ragdoll, block your path, or stay in step between co-op players. It also keeps its own skeleton, so it can't use Canopy's soldier and villager clips. Those all come with moving it onto the shared CharacterCore later.

## Size targets for a browser game

The whole game is one HTML file, and every character adds to it. Aim for these:

| | Close-up (people you talk to) | Background (crowds, far away) |
| --- | --- | --- |
| Triangles, whole character | 30,000 to 50,000 | 10,000 to 20,000 |
| Face and head texture | 2048 × 2048 | 1024 × 1024 |
| Body and clothes textures | 1024 × 1024 each | 512 to 1024 |
| Hair | Hair cards, 1024 texture | Lowest card set, or a simple hair mesh |
| Bone influences per vertex | 4 | 4 |
| .glb file size | Under 15 MB | Under 5 MB |

For comparison, a full MetaHuman at its best quality is several hundred thousand triangles with 4K and 8K textures. The steps below get you down to the targets.

## Step 1 • Make the character in Unreal

1. Use Unreal Engine 5.6 or later with the MetaHuman plugin turned on.
2. Create the character with MetaHuman Creator inside the editor and shape the face, body, skin, hair and clothes.
3. Assemble it at an optimized, lower quality setting if your version offers one. Lower quality gives smaller meshes and textures to start from.

Epic's license since June 2025 lets you ship MetaHumans in other engines. Record each character in `docs/asset_licenses.md`.

## Step 2 • Export from Unreal

Menu names can differ a little between versions.

1. In the Content Browser, open the character's folder.
2. Find these skeletal meshes: the **body**, the **face**, and each piece of **clothing** (top, legs, shoes).
3. Right-click each one and choose **Asset Actions → Export**, then **FBX**. In the export options, turn on **Level of Detail** so every LOD is included. You'll keep a lower one in Blender.
4. For hair, export the groom's **hair cards** mesh (its name usually contains "Cards"). The strand hair can't go to a game outside Unreal. If there's no cards mesh, plan a simple hair mesh in Blender.
5. Export the textures you need as PNG (right-click → Asset Actions → Export): face and body base color, normal and roughness, plus the clothing and hair card textures.

Don't export Unreal's sample or template animations (such as the Third Person template). Canopy's rules don't allow Unreal sample content, and Epic only licenses it for use in Unreal. Step 4 covers animation.

## Step 3 • Clean up in Blender

Use Blender 4.2 or later.

1. **Import** each FBX with File → Import → FBX. Unreal works in centimeters, so the character arrives 100 times too big. That's fine, because the game rescales it, but you can set the import Scale to 0.01 to work at real size.
2. **Pick one LOD.** Each mesh comes in with LOD0, LOD1, LOD2 and so on. Delete the ones you don't want. LOD1 or LOD2 usually lands near the close-up target.
3. **Run the helper script.** Open the Scripting tab, open `tools/custom-cast/metahuman_cleanup.py`, select every mesh of the character, then select the **body armature last**, and press Run Script. It moves the face, clothes and hair onto the body skeleton, folds the face-only bones into the head bone, keeps 4 bone influences per vertex and prints the triangle count. Set `TARGET_TRIANGLES` at the top to have it add a Decimate step too. Delete the face's leftover armature afterwards.
4. **Check it.** Select the armature, go to Pose Mode, and rotate the head, arms and legs. The face, eyes, teeth, clothes and hair should follow.
5. **Shrink the textures** to the sizes in the table. In each material, keep one base color, one normal and one roughness texture.
6. **Hair cards:** leave them as they are. The game switches materials named hair, brow, lash or beard to clipped edges so they don't flicker.

The face loses its Unreal facial rig on the way out, so expressions and lip sync don't come across. The eyes and jaw keep the head's movement.

## Step 4 • Give it motion

Pick one of these:

- **Mixamo (quickest).** Export the cleaned-up meshes without the armature as FBX, upload it at mixamo.com, let it auto-rig, then download Idle, Walking and Waving "with skin". Mixamo's skeleton replaces the MetaHuman one, which is fine for the game. Import those into Blender and keep one armature with all three actions.
- **Blender (best quality).** Animate on the MetaHuman skeleton at 60 fps, the project's standard. Keep walks in place.

Name the actions **Idle**, **Walk** and **Wave**. The game finds them by those words. Other names work if you set them in the .json file.

## Step 5 • Export the .glb from Blender

Select the armature and all its meshes, then File → Export → glTF 2.0:

- **Format:** glTF Binary (.glb)
- **Include:** Selected Objects
- **Transform:** +Y Up on
- **Mesh:** Apply Modifiers on
- **Armature / Skinning:** on, Bone Influences 4
- **Animation:** on, mode **Actions**, Always Sample Animations on
- **Compression:** off (the game can't open Draco-compressed files)
- **Images:** Automatic, or JPEG to make the file smaller

Name the file with letters, numbers, - or _ only, such as `mara.glb`.

## Step 6 • Put it in the game

1. Copy `mara.glb` into `data/characters/custom/`.
2. Optionally add `mara.json` beside it (settings below).
3. From `Canopy/Source`, run `node custom-cast-qa.cjs`. It checks the file loads, fits the height, and can walk, turn and wave.
4. Run `node build.cjs` and open the game. Without a .json file the character stands a few meters in front of the Temple Trail start.

The build stops with a plain message if a setting is wrong or the file uses compression the game can't open.

### Settings for the .json file

```json
{
  "height": 1.72,
  "wander": 5,
  "spots": [
    { "at": "Temple Trail", "offset": [2, -4], "facing": 180 },
    { "at": "Mango Crossing" },
    { "position": [15, -3] }
  ]
}
```

| Setting | What it does | Default |
| --- | --- | --- |
| `height` | Height in meters, from 0.3 to 4 | 1.78 |
| `spots` | Where copies stand. One copy per entry | one, at Temple Trail |
| `spots[].at` | Any start location name from the deploy list, such as "Field Station" or "Mango Crossing" | Temple Trail |
| `spots[].offset` | Meters from that place, as [x, z] | a few meters ahead |
| `spots[].position` | Exact map spot as [x, z], instead of `at` | |
| `spots[].facing` | Starting direction in degrees | 0 |
| `wander` | Meters it strolls around its spot. 0 stands still | 0 |
| `walkSpeed` | Walking speed in meters per second | 1.25 |
| `notice` | Meters at which it stops and turns to you | 6 |
| `drawDistance` | Meters at which it disappears | 90 |
| `idle`, `walk`, `greet` | Exact clip names, when yours aren't called Idle, Walk and Wave | found by name |
| `turn` | Degrees to rotate the model if it faces the wrong way | 0 |
| `inPlace` | Removes forward travel baked into clips | true |
| `hairClip` | Clipped edges on hair, brow and lash materials | true |
| `story` | Also show it in Story Mode missions | false |
| `enabled` | false skips it in the build | true |

## Checking your characters

Drop-in characters are built into Canopy from 2.18.0, so there is nothing to install. After adding a character:

1. From `Canopy/Source`, run `node custom-cast-qa.cjs` (or `npm run test:custom-cast`).
2. Run `node build.cjs`.

`node verify-build.cjs` will then report that the output differs from the archived game. That's expected after any change. Update `release.sha256` once you're happy with the build.

## Files

| File | Purpose |
| --- | --- |
| `Canopy/Source/src/customCast.js` | Loads, fits, places and animates the characters in the game |
| `Canopy/Source/custom-cast.cjs` | Reads `data/characters/custom` during the build and checks settings |
| `Canopy/Source/custom-cast-qa.cjs` | Checks characters without opening the game |
| `data/characters/custom/` | Where your characters go. Holds the switched-off stand-in |
| `tools/custom-cast/metahuman_cleanup.py` | Blender helper for step 3 |
| `tools/custom-cast/make_standin.py` | Makes the stand-in test person |

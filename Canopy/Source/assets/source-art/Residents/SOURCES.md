# MakeHuman source record for Canopy villagers

These files are derivatives of graphical assets dedicated to the public domain under [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/). The full text is in [CC0.md](CC0.md). See [MakeHuman's asset policy, sections C and D](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/LICENSE.md). The base, target, garment and hair mesh headers explicitly say CC0. The rig weight file declares CC0. This folder contains game art and the rights record. No MakeHuman application source is bundled.

## Original sources

The MakeHuman team credits Data Collection AB, Joel Palmius and Jonas Hauquier in the source headers, with Manuel Bastioni also credited in the target files. The files below use revision [a8bc2d54](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data).

- [hm08 base](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/3dobjs/base.obj) and [default skinning weights](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/rigs/default_weights.mhw)
- Four [profile targets](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/targets/macrodetails) listed in the checksum table
- [MakeHuman system assets, item-by-item licenses](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html), [CC0 archive](https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip). The selected components all appear as CC0 in the asset table.

| Canopy component | MakeHuman archive asset |
| --- | --- |
| Skin atlas quadrants | middleage_asian_female, middleage_african_male, young_african_female, middleage_caucasian_male |
| Iris | high-poly, brown |
| Mouth | teeth_base |
| CloseDetail, Lashes | eyebrow005, eyelashes01 |
| Crop, Twist, Wave, Pony | short04, short01, short03, ponytail01 |
| Linen, Stripe, Cotton, Shoes | male_casualsuit01, male_casualsuit03, male_casualsuit06, shoes01 |

## Facial offsets

The fitted offsets in `Expression.npz` derive from the [MakeHuman target library](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/targets) and from the front dental mesh in the system asset archive above. The project lists targets and modifiers among the graphical assets licensed under CC0. The 31 selected target headers also carry explicit CC0 notices. The [target checksum list](expression-sha256.txt) gives every relative path under the target library and its SHA-256.

Canopy fits these offsets to the retained head vertices, blends the targets into ten custom identity corrections and uses the same rig to move the eyelids, lashes, brows, mouth and hands. The source archive includes the fitted data. To recreate it, place the unmodified target files in `cache/resident-targets/` using their original filenames. With the cached base, weights, system archive and generated `anatomy.npz` available, run `python resident-face-source.py` from `Canopy/Source`.

## Processing

`anatomy.npz` contains only the visible skin regions and attachment geometry with fitted positions, triangulation inputs, UVs, normalized skin weights and selected facial deltas. The Canopy tools fit the base and accessories to a custom 16-joint skeleton. Skin textures were masked to the visible UV islands and atlas-packed. The wardrobe maps combine color and occlusion with separate surface normals. Hair and lashes use cutout transparency. The custom Blender assembly adds a lower-detail skin, facial shape keys, fitted accessories and original character actions.

The normal edit and rebuild paths use the included Blender file or the included art subset. The original archive is optional. To reproduce the subset, put the following unmodified downloads under `Canopy/Source/cache` with the names below. Run `python resident-convert.py` in the Blender Python environment and then `node resident-maps.cjs` with Sharp installed. Run `python villager-workbench.py` to regenerate the character and actions. Preserve any manual Blender edits before regenerating.

| Local cache filename | SHA-256 |
| --- | --- |
| resident-base.obj | 8E761E6624B8F54536409135D1636DA63B32486A90D4897F84E121D144F6FB4C |
| resident-default.mhw | 0F3641D651AE3D00AD6B4CCEE43142EDB109D3BD909D27D9E4139EF1BEED8625 |
| resident-african-female-young.target | 92D61EEB3C164B421FD5A7C3537EE45E7E1A51DE4D49BF312E19C3DF2BE1D8FC |
| resident-asian-male-young.target | ED2E8C191CB6B87B4A2D97C80486ACB2604FA549316C7AA2A738A5D5A14334DC |
| resident-caucasian-female-young.target | 118379F6E8BA9266247FDB8788A20E1DF40A239F97CED0B9905BCBCC74F6E820 |
| resident-caucasian-male-old.target | B0D2B1D58CBA0358AF59833740E70229265F7DA1C20A11240F4123B7192CFD6D |
| resident-sys.zip | B542127A8E25547C7C29C19F2D1D2ADB9A664C80396ECD694095DBC8028A0107 |

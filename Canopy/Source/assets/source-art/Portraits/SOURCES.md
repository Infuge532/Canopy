# Canopy 2.2 · individual complexions

These ten textures are derived from [MakeHuman Community system assets](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html). Each of the ten original material records in the source ZIP declares CC0. See the [CC0 text](../Residents/CC0.md) and [source credits](../Residents/SOURCES.md).

[index.json](index.json) records the exact input filename, source SHA-256 and both finished SHA-256 digests for each person. The original ZIP digest is pinned in `resident-skins.py`. No personal photographs were imported.

From Canopy/Source, the optional source preparation uses the original system archive in cache/resident-sys.zip. Run `resident-skins.py` with NumPy to check the source records and prepare the texture coordinates. Run `node resident-skins.cjs` with Sharp installed to rebuild the individual diffuse textures. The process keeps the face, neck, hands and exposed arm regions with UV padding. It grades the color and adds individual features including cheek and lid tint, sun marks, creases and stubble. The full maps are 2048 pixels square. The 640-pixel maps serve the same UV layout.

All finished assets are included. The ordinary game build needs no asset downloads.

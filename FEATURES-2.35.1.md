# Canopy 2.35.1 — Loadout opens without a freeze

- The first opening of Loadout used to photograph every gun and item at once (about 3.1 s). Pictures are now taken one at a time in the background, and the first gun is made ready while the game loads. If the gun list is opened within seconds of loading, some pictures pop in one by one.
- The take-apart view works out its shading in slices of a few milliseconds.
- Fixed a clash with the mode previews that could leave a gun or item picture blank.

Merged from `loadout-freeze`. Where it clashed with 2.35.0, the second thread (`offload.js`) is kept for gun and building shading, and the gun bench uses the same sums in slices.

PvP `VERSION` stays 34 and the co-op protocol stays 25.

Before the merge the first opening took 0.36 s in Chrome on one Mac. Not checked: the merged build was not played, tested or timed, at Eli's request.

# Canopy 2.14.0 · Gun slots, new inventory and secret lodges

Merges two updates that were both built as 2.13.0.

**Guns and inventory** (details in FEATURES-2.13.md)
- Guns and items show in slots beside the ammo, and a gun you find always gets a slot.
- New drag-and-drop inventory on I that lists only what you carry. Everything else is in Settings, Item guide.

**Lodges**
- 44 lodges in nine building styles, scattered and facing every direction.
- 11 have a hidden cellar under a rug, bed or crates. Five of those have a second vault.
- Bandits squat in some, friendly loners live in others, and crates are reshuffled every run.
- Raw rubies and a golden mask to find and sell.
- Fixed: a run saved while bandit camps were manned would not load.

Both players need this version (co-op protocol 19).

Test: npm run test:loadout, npm run test:lodges

# Canopy 2.5.0 · Field supplies

Fourteen new items for Free Roam and Survival, solo and co-op. Story Mode is unchanged and never stocks them.

| Item | Where it comes from | What it does |
| --- | --- | --- |
| Herbal poultice | Craft from 2 healing leaves | Restores 20 health |
| Adrenaline shot | Found | Nonstop sprint burst for 20 seconds |
| Trauma kit | Found, two in the world | Restores all health, or revives a teammate at full health |
| Coffee tin | Found | Brew beside a campfire. Hunger drains at 45% speed for 4 minutes |
| Fishing line | Found, reusable | Cast into the river, pull when the float dips. A fish cooks into two servings |
| Leaf cloak | Found, reusable | Patrols notice you at 55% of the usual range. Firing exposes you for 3.5 seconds |
| Smoke canister | Found | Blocks patrol sight for 10 seconds |
| Wind-up alarm clock | Found | Rings for 14 seconds. Patrols within 34 m that are not fighting walk to it |
| Snare | Found, or craft from 1 firewood and 1 leaves | Catches a fox that steps in, or a bird after about 2.5 minutes with nobody within 9 m |
| Log barricade | Craft from 3 firewood | Cover that stops movement and shots. Patrols and bears can break it |
| Bear spray | Found, two uses per can | Drives bears off for 14 seconds and breaks their hold |
| Binoculars | Found, reusable | Zoom. Watched patrols and bears are marked for the team for 45 seconds |
| Flare | Found, two per pickup | Burns for 45 seconds and shows on the HUD and minimap |
| Vest patch kit | Found | Restores 35 protection to a vest you have put on |

Equip an item to a quick slot from the inventory and use the left mouse button. Right mouse looks through the binoculars. X packs a snare or barricade. E collects a catch. While a bear is holding you, the left mouse button uses bear spray even when it is not equipped.

## Code

- `Canopy/Source/src/craftItems.js`: names, recipes, quick-slot symbols and models.
- `Canopy/Source/src/fieldcraft.js`: all rules, effects, co-op messages and saves.
- `data/combat/fieldSupplies.json`: pickup positions. Only append to this list, since saves and co-op use the order.

Saves from 2.4.0 still open. Co-op now uses protocol 10, so both players need this version. Item handling reuses the existing Blender hand takes. No new Blender animation was authored for these items.

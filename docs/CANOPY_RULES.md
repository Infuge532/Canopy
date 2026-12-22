# Permanent development rules for Canopy

Read this file at the start of every Canopy task and update. The 2.0 overhaul started from the deployed 2.2.0 build. It stays on Three.js and Electron. Free roam and Survival use the island (owner, December 2026: replace the old free roam layout); keep the old valley for the story missions and PvP. Keep survival and inventory rules, offline play, co-op, weather, water, graphics presets and Windows and Mac packaging. Use original or licensed assets and track sources in asset_licenses.md. Keep campaign data editable. Do not import Unreal sample content. Gore is allowed, including dismemberment from explosives (owner, December 2026), and follows the Impact effects setting (Clean, Cinematic, Graphic).

## Shared character contract • Section 27

Apply a single CharacterCore to the local and remote players, Jackson, Hayes, Miller, all prisoners, soldiers, rivals, patrols, villagers and future characters, including foxes, bears and wildlife. Store the model, skeleton type, motion set, statistics, AI profile and voice in data/characters/*.json. New characters should require only data and assets. All humans share one humanoid skeleton. Each animal type uses an appropriate quadruped rig and species-appropriate clips and behavior with the same shared runtime. No character-specific movement, damage, animation or death logic. Add capabilities to shared systems and reuse them everywhere, including Story Mode.

Every update uses Sections 23–25 and 27. Re-read these rules first. If any existing character still uses a legacy path, migrate it in that update and report it. The staged migration for this overhaul belongs to Phase 0.6, after the Phase 0 and 0.5 checkpoints. Phase 0 sets up the pipeline and fixes the reported bugs. This document is a requirement, not a certification of completion.

## Checklist for each character

- [ ] Movement shares acceleration, starts, stops, turning, speed-matched walk, jog, run, crouch, terrain steps, slopes and AI navigation.
- [ ] AnimationMixer uses shared layered blend trees, upper and lower body, additive breathing, 0.15–0.4 s crossfades. No rest poses or snapping.
- [ ] IK plants feet on terrain, keeps hands attached to objects and drives head and eye attention.
- [ ] Shared hit zones, per-bone collision, armor and damage falloff.
- [ ] Location- and force-dependent partial physics reactions and recovery.
- [ ] Shared Rapier ragdoll transitions, settling and cleanup. No floating or vanishing characters.
- [ ] Common footstep, clothing, gear, breathing and pain sounds.
- [ ] Common material, shadow and LOD policies.
- [ ] Document the shared changes. Report “Uses shared CharacterCore: YES” per character only after verifying it. Mark missing integration honestly.

## Acceptance and phase boundaries

Spawn a player, Jackson, prisoner, Japanese soldier, rival and fox in one test area. Record walking, running, turns, foot placement on slopes and stairs, a leg reaction and ragdoll for each. Verify common code and quality. Use Blender at 60 fps for authored motion and preserve editable files. Follow the quality checklist in Section 2 and the ten-part report in Section 20. The owner authorized automatic progression on 16 December 2026. Verify and report every phase, then continue in sequence without waiting for a new approval. Follow Section 26 in order, 0 → 0.5 → 0.6 → 0.7 → 1–11. Complete the Phase 0.7 playtest before starting Story Mode. Archive and inspect the baseline before editing.

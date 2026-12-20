# Canopy master prompt: make it feel alive

Paste everything below the line into a new Claude Code session opened in the Canopy folder. To run one part only, add "Do phase N only" at the end.

---

You are updating **Canopy**, a first-person jungle shooter built on Three.js and Electron, with story missions, survival, co-op, and 1v1/2v2 PvP. The goal is PvP that feels as quick, clear and physical as Call of Duty, with Canopy's own look. Do not copy Call of Duty maps, models, sounds, logos, fonts or interface art.

## Before you change anything

1. Read `AGENTS.md`, `docs/CANOPY_RULES.md`, `docs/SYSTEMS.md` and `docs/CALL_OF_DUTY_REPORT.md`. The rules file wins if anything here conflicts with it.
2. Start from the newest release branch (2.20.1 or later), on a new branch. Confirm it contains the PvP visibility fixes: `arena-seen-qa.cjs` must exist and pass. If it doesn't, stop and say so.
3. Source is in `Canopy/Source`. Files most used here: `src/pvp.js` (arena, rooms, loadout screen), `src/partnerMotion.js` (what other players see), `src/motion.js` (falls and death camera), `src/traversal.js` (vaults), `src/viewProps.js` and `src/arsenal.js` (guns), `src/knifeKills.js` and `src/knifeScenes.js`, `src/townKit.js` and `src/lodgeKit.js` (buildings), `src/ui.html`.
4. Build with `node build.cjs --out=Checks/Arena.html --qa`. Take "before" screenshots of everything you will change.

## Rules for the whole job

- Work through the phases in order. Finish, test and report one before starting the next.
- **60 fps is the limit.** Measure frame time before and after each phase at 1080p. Anything that costs more than 1 ms needs a quality setting. Stay on WebGL2.
- **If one player does it, everyone sees it.** Every new action needs a third-person version sent through the shared pose message, plus a check in `arena-seen-qa.cjs`.
- Use the shared character system for everyone. Author new character motion in Blender at 60 fps and keep the editable file.
- Story, survival, co-op and saves must keep working. Run their tests after each phase.
- The repository is public. Commit only original, CC0 or credited CC-BY assets, and log each in `docs/asset_licenses.md`. No Fab Standard, Sonniss, Mixamo or ripped game files.
- MetaHumans are **not** part of this job.
- Don't publish, push or release without asking.
- Never say something works unless you ran it. Show screenshots from both players' screens.

## Phase 1: Fighting that everyone can see

1. **Knife kills in PvP.** A front stab stays quick. From behind, within 1.8 m and 60° of the back, start a takedown:
   - The attacker asks, and the host checks range, angle, line of sight, floor space, and that both players are alive and free.
   - The host sends one start message with both players, the move, one shared position and facing, and a start time.
   - Every screen plays both bodies from that shared position and time. The victim sees it in first person, held and then falling. Onlookers see both full bodies.
   - Keep it under 1.8 s, with the kill at a fixed contact moment. If the attacker dies or leaves before then, the victim is released.
   - Reuse the existing kills in `knifeKills.js` and `knifeScenes.js`, with a different one each time.
2. **Other players' bodies.** Add visible reloads per gun type, weapon swaps, sprint pose, slide, prone, vaulting, and flinches toward the side that was hit. Aim, knife and crouch already work; keep them.
3. **Smoother movement.** Show other players about 100 ms behind, so one lost message never causes a jump.

**Done when:** two copies side by side show every action, recognisable from 20 m, and takedowns match on both screens with 0, 100 and 200 ms of delay.

## Phase 2: Gun feel

1. Aim times: pistol 160 ms, SMG 200, shotgun 230, rifle 250, machine gun 380, sniper 480. Releasing halfway returns from that point.
2. Sprint-to-fire times: pistol 100 ms, SMG 130, shotgun 150, rifle 180, machine gun 260, sniper 350. Remember a fire click for 100 ms.
3. Separate camera kick from gun kick. Rifle: camera 0.35 to 0.5° up per shot in a learnable pattern with 10 to 15% variation, gun 2 to 4 cm back on a spring that settles by 120 ms. The sight always shows where the bullet goes.
4. Reloads in stages. Ammo counts at 60%. Sprint or swap cancels.
5. Feedback: white marker for 120 ms on a hit, thicker and brighter for a headshot, red and growing over 200 ms for a kill, each with its own sound.
6. Muzzle flash about 30 ms, halved while aiming, never hiding the target. Pooled bullet holes and impact dust per surface.
7. Gun sound in four layers (crack, mechanism, tail, low thump), 4 to 6 versions each, indoor and outdoor tails, quieter highs at distance and behind walls.
8. Keep time to kill between 200 and 350 ms for automatic guns. The AR-07 is about 236 ms now. Print a table for every PvP gun.

**Done when:** the timings are measured by a test, and a side-by-side clip shows the difference.

## Phase 3: Mantling and movement

| Height from the feet | Move | Time | Gun |
|---|---|---|---|
| up to 0.45 m | step up | none | unaffected |
| 0.45 to 1.1 m, thin | vault | 0.40 s | stays up, can fire near the end |
| 0.45 to 1.1 m, deep | low mantle | 0.45 s | one-handed |
| 1.1 to 1.7 m | mantle | 0.65 s | lowered |
| 1.7 to 2.3 m | pull up | 0.90 s | hidden |

- Extend `traversal.js`; keep its safety checks. It handles fixed window spots and round obstacles today. Make it work on any wall, crate or ledge: check forward at knee, chest and head height, then down from 0.3 m past the edge, then test that the body fits.
- Window vaults take 1.0 to 1.26 s today. Bring them to 0.65 s or less.
- Mouse look stays live. The camera dips at most 6 cm and tilts at most 3°. Backing out is allowed in the first 40%.
- Setting: automatic mantle Off, Low only (default) or All. Jump always mantles.
- Current speeds (walk 3.2, jog 4.8, sprint 6.5, dash 7.5 m/s) are close to Call of Duty. Change them only if a playtest shows a need. Slides must never refill the dash.

**Done when:** a test climbs every ledge in the arena from several angles with no sticking, falling through or floating, and the other player sees the climb.

## Phase 4: Dying in first person

It stays in first person: you are hit, you fall, you bleed, your eyes blink and slowly close.

| PvP, 2.2 s | Story, 6 s | What happens |
|---|---|---|
| 0 to 0.15 | 0 to 0.45 | Kick away from the shot, gun dips, controls lock |
| 0.15 to 0.9 | 0.45 to 1.35 | Knees give, you fall and your head hits the ground, rolled to 65 to 75° |
| 0.9 to 1.2 | 1.35 to 2.6 | Settles with your hand in view, blood spreads on the ground, sound goes muffled, heartbeat slows |
| 1.2 to 1.6 | 2.6 to 4.35 | One blink in PvP. Two in story, the second slower and opening only 70% |
| 1.6 to 2.1 | 4.35 to 5.7 | Lids sag, blur grows, eyes close for good |
| 2.2 | 5.7 to 6 | Black, then respawn, killcam or menu |

- Draw eyelids as two curved, soft-edged lids in the final screen pass, driven by one value from 0 to 1. Straight black bars look like a film letterbox.
- Build on `firstPersonFall` and `updateFall` in `motion.js`. Fall in the direction of the shot. Keep the camera out of walls and floors. Keep the knife death that turns you to face your killer.
- PvP respawn is 3 s after death and the sequence must never delay it. Let the player skip after 0.8 s.
- Settings: Full, Short, Simple fade. Use Simple fade when the system asks for reduced motion. Follow the Impact effects setting for blood. Never flash more than twice a second.
- One reset function clears lids, blur, tilt and sound on respawn, match end, leaving and quitting.

**Done when:** screenshots show each beat, and 20 deaths in a row, including leaving mid-death, never leave the screen dark or tilted.

## Phase 5: Guns that look real

1. Rebuild the PvP guns first, one at a time, starting with the AR-07: correct proportions, softened edges, separate moving parts, 2K textures with uneven shine, small scratches and worn edges where hands and slings rub. About 30,000 to 60,000 triangles in first person, far fewer in the world.
2. Give the first-person gun its own light so it reads in dark houses, and a correct sight picture.
3. Use the same model in the hands, on other players, on tables and in crates.
4. Keep the invented names. No real maker logos.

**Done when:** each gun has before and after pictures in the hand, aimed, on a table and held by another player.

## Phase 6: Buildings that look real

1. Do the arena's houses first, then roll the kit out to the villages and lodges.
2. Scanned CC0 wood, plaster, concrete, rusted metal and mud at one consistent scale. Trim pieces for frames, skirting and roof edges. Soften hard corners.
3. Dirt at wall bases, under windows and around doors. Water streaks, cracks, patched boards, loose wires.
4. Baked light and contact shadows inside. One clear light source per room.
5. Make 5 to 8 furnished clusters (a meal left half eaten, a radio desk, a sleeping corner) and reuse them, rather than scattering single props.
6. Players must stand out against walls. Move leaves away from head height where people fight.

**Done when:** before and after pictures from the same spots, with frame time no more than 1 ms higher.

## Phase 7: New duel map, "Sluice"

An abandoned jungle water station, made only for 1v1 and 2v2. An original design.

- **Size** 40 × 26 m, mirrored end to end. Sides swap every two rounds.
- **Three lanes:** a broken raised walkway (2.2 m up, exposed), a drained basin in the middle (fastest, most dangerous), and a covered tunnel (close range, loud footsteps, dim but readable). Two walls separate them, with two openings each.
- **Landmark:** a rusted orange water wheel about 4 m tall on the centre line, blocking the view between spawns.
- **Cover:** about 15 pieces, half at 1.1 m for crouching and mantling, half at 2 m. Gaps of 4 to 7 m. Longest view 24 m.
- The walkway sees the basin but not the tunnel or either spawn, and has three ways up.
- **Spawns:** a walled pocket at each end with three exits. First contact after about 3 s.
- **Mode, "Duel":** one life a round, 3 s freeze, 40 s rounds, both sides get the same guns, changed every two rounds, no healing. After 40 s a zone opens by the wheel: hold it for 3 s to win. If nobody does within 15 s, more health wins. First to 6 rounds.
- The host picks map and mode in the room. Keep the current arena and its first-to-10 mode.

Build it in plain grey boxes first and test it before adding art.

**Done when:** no standing or jumping view runs from spawn to spawn, no spot sees more than about 60% of the floor, full 1v1 and 2v2 matches finish on linked copies, and neither end wins more than about 55% of 50 simulated rounds.

## Phase 8: Loadout screen and in-match display

**Loadout**
- Left: saved loadouts and slots in a vertical list. Centre: one large side-on gun picture. Right: bars with real numbers for damage, range, fire rate, accuracy, mobility and control, showing + and − changes when comparing.
- Two clicks at most to change a gun. Back goes up one step. Show the opponent's ready state at all times.
- Turn the gun picture slowly, light it like a studio, and let small parts move on hover.
- If a picture is missing, show the 3D model. Never an empty glow.
- Text at least 16 px, strong contrast, red only for danger. It must fit 900×560 and 1280×720.

**Gun pictures from ChatGPT.** The owner wants these made with ChatGPT. Claude can't make them, so ask the owner to create them with the prompts at the end, then put them in `Canopy/Source/assets/loadout/`. Until they arrive, use clean renders of the new 3D guns. Check every picture for wrong barrels, triggers, magazines, stray text and logos, and reject any that don't match the gun.

**In a match**
- Larger, clearer health and ammo. Score and time at the top centre, at most four kill lines at the top right for 5 s, a damage direction arc for 1 s.
- Remove hunger and the inventory button from PvP. They do nothing there.
- Add a setting for display size from 80 to 140%.

**Done when:** screenshots at four window sizes, and someone who has never seen the screen can swap a gun without help.

## Phase 9: Winning

- **Round, about 3.5 s:** kill sound, short slow motion on the local screen only, "ROUND WON" or "ROUND LOST", the score fills in with the reason.
- **Match, about 10 s:** final hit in slow motion, a replay of the final kill from the winner's view, a quick dip to black, then "YOU WIN" lands on the music hit. The winner stands at the landmark with a slow camera push. Then score, accuracy, damage and best round, with Rematch already selected.
- The loser gets the same timing, cooler colours, "YOU LOSE" and one good stat.
- Each player can skip after 1.5 s. The rematch starts when both accept.
- The host decides the winner once. Handle both dying at the same time, someone leaving, and a missing replay.

**Done when:** win, loss, draw, skip and disconnect all end on a working screen in the linked test.

## Final check

Run `arena-seen-qa.cjs`, `arena-qa.cjs` in 1v1 and 2v2, and the knife, loadout, gunsmith, camps, co-op and story tests. Play a full match on two real computers over the internet, one of them Windows; say clearly if that wasn't possible. Then report what changed, what was tested, what wasn't, frame times before and after, and any asset added. Ask before releasing.

## ChatGPT prompts for the gun pictures

Use the same opening for every gun so the set matches, and do them in one chat:

> Photorealistic studio product photo of a single [GUN], exact side view, muzzle pointing right, whole weapon in frame, horizontally centred. Plain transparent background. Soft key light from the upper left, thin rim light along the top edge. Real used metal and wood: fine scratches, worn edges, slight oil sheen. Mechanically correct parts. No hands, no people, no text, no logos, no serial numbers, no watermark. Wide 3:1 image, high resolution.

| Gun in Canopy | Replace [GUN] with |
|---|---|
| AR-07 | modern black 5.56 carbine with a rail, holographic sight and 30-round curved magazine |
| Pistol | compact black 9 mm semi-automatic service pistol |
| SMG | compact 9 mm submachine gun with a folding stock and straight magazine |
| Sniper | green bolt-action sniper rifle with a long scope and bipod folded |
| .44 Magnum | large stainless six-shot revolver with a walnut grip |
| Trench 12 | old pump-action 12-gauge shotgun with a walnut stock and a ventilated barrel shroud |
| Sawed-Off | short double-barrel shotgun with a cut-down wooden grip |
| Viper AK | worn 7.62 assault rifle with wooden furniture and a curved steel magazine |
| Ridge Hammer | belt-fed light machine gun with a box magazine and bipod folded |
| Blackwater | matte black semi-automatic marksman rifle with a medium scope and suppressor |
| Midas | polished gold large-calibre semi-automatic hand cannon with engraved slide |

Then ask for each: "Same lighting, angle and scale as the last one."

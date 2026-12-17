# Canopy • Phase 9 / Dialogue, faces and sound

## 1. What changed

Packaged 315 local synthetic voice takes for 205 lines with mouth timing, ten player options, Japanese guard calls and alternate group orders. Added radio processing, panning, attenuation, room response and separate volume controls. Four original adaptive music cues and an aircraft loop.

## 2. Files

* `Warning: truncated output (original token count: 7887)`
* `Total output lines: 649`

* `Canopy/Source/score-qa.cjs`
* `Canopy/Source/src/dialogue.js`
* `Canopy/Source/src/game.js`
* `Canopy/Source/src/score.js`
* `Canopy/Source/src/squad.js`
* `Canopy/Source/src/voiceDesk.js`
* `Canopy/Source/story-wire-qa.cjs`
* `Canopy/Source/voices-qa.cjs`
* `data/dialogue/mission01.json`
* `data/dialogue/visemes/m01-ambient-01-solo.json`
* `data/dialogue/visemes/m01-ambient-02-solo.json`
* `data/dialogue/visemes/m01-ambient-03-solo.json`
* `data/dialogue/visemes/m01-ambient-04-solo.json`
* `data/dialogue/visemes/m01-ambient-05-solo.json`
* `data/dialogue/visemes/m01-ambient-06-solo.json`
* `data/dialogue/visemes/m01-ambient-07-solo.json`
* `data/dialogue/visemes/m01-ambient-08-solo.json`
* `data/dialogue/visemes/m01-ambient-09-solo.json`
* `data/dialogue/visemes/m01-ambient-10-solo.json`
* `data/dialogue/visemes/m01-ambient-100-solo.json`
* `data/dialogue/visemes/m01-ambient-101-solo.json`
* `data/dialogue/visemes/m01-ambient-102-solo.json`
* `data/dialogue/visemes/m01-ambient-103-solo.json`
* `data/dialogue/visemes/m01-ambient-104-solo.json`
* `data/dialogue/visemes/m01-ambient-105-solo.json`
* `data/dialogue/visemes/m01-ambient-106-solo.json`
* `data/dialogue/visemes/m01-ambient-107-solo.json`
* `data/dialogue/visemes/m01-ambient-108-solo.json`
* `data/dialogue/visemes/m01-ambient-109-solo.json`
* `data/dialogue/visemes/m01-ambient-11-solo.json`
* `data/dialogue/visemes/m01-ambient-110-solo.json`
* `data/dialogue/visemes/m01-ambient-111-solo.json`
* `data/dialogue/visemes/m01-ambient-112-solo.json`
* `data/dialogue/visemes/m01-ambient-113-solo.json`
* `data/dialogue/visemes/m01-ambient-114-solo.json`
* `data/dialogue/visemes/m01-ambient-115-solo.json`
* `data/dialogue/visemes/m01-ambient-116-solo.json`
* `data/dialogue/visemes/m01-ambient-117-solo.json`
* `data/dialogue/visemes/m01-ambient-118-solo.json`
* `data/dialogue/visemes/m01-ambient-119-solo.json`
* `data/dialogue/visemes/m01-ambient-12-solo.json`
* `data/dialogue/visemes/m01-ambient-120-solo.json`
* `data/dialogue/visemes/m01-amb…6937 tokens truncated…logue/voices/m01-orders-03-party7.ogg`
* `data/dialogue/voices/m01-orders-03-party8.ogg`
* `data/dialogue/voices/m01-orders-03-party9.ogg`
* `data/dialogue/voices/m01-orders-03-solo.ogg`
* `data/dialogue/voices/m01-orders-04-group.ogg`
* `data/dialogue/voices/m01-orders-04-pair.ogg`
* `data/dialogue/voices/m01-orders-04-party10.ogg`
* `data/dialogue/voices/m01-orders-04-party4.ogg`
* `data/dialogue/voices/m01-orders-04-party5.ogg`
* `data/dialogue/voices/m01-orders-04-party6.ogg`
* `data/dialogue/voices/m01-orders-04-party7.ogg`
* `data/dialogue/voices/m01-orders-04-party8.ogg`
* `data/dialogue/voices/m01-orders-04-party9.ogg`
* `data/dialogue/voices/m01-orders-04-solo.ogg`
* `data/dialogue/voices/m01-orders-05-group.ogg`
* `data/dialogue/voices/m01-orders-05-pair.ogg`
* `data/dialogue/voices/m01-orders-05-solo.ogg`
* `data/dialogue/voices/m01-orders-06-group.ogg`
* `data/dialogue/voices/m01-orders-06-pair.ogg`
* `data/dialogue/voices/m01-orders-06-solo.ogg`
* `data/dialogue/voices/m01-rescue-01-solo.ogg`
* `data/dialogue/voices/m01-rescue-02-solo.ogg`
* `data/dialogue/voices/m01-rescue-03-solo.ogg`
* `data/dialogue/voices/m01-river-01-solo.ogg`
* `data/dialogue/voices/m01-trench-01-solo-player0.ogg`
* `data/dialogue/voices/m01-trench-01-solo-player1.ogg`
* `data/dialogue/voices/m01-trench-01-solo-player2.ogg`
* `data/dialogue/voices/m01-trench-01-solo-player3.ogg`
* `data/dialogue/voices/m01-trench-01-solo-player4.ogg`
* `data/dialogue/voices/m01-trench-01-solo-player5.ogg`
* `data/dialogue/voices/m01-trench-01-solo-player6.ogg`
* `data/dialogue/voices/m01-trench-01-solo-player7.ogg`
* `data/dialogue/voices/m01-trench-01-solo-player8.ogg`
* `data/dialogue/voices/m01-trench-01-solo-player9.ogg`
* `data/dialogue/voices/m01-trench-02-solo.ogg`
* `data/music/combat.ogg`
* `data/music/hope.ogg`
* `data/music/propeller.ogg`
* `data/music/quiet.ogg`
* `data/music/tension.ogg`
* `tools/audio/cast.py`
* `tools/audio/parties.cjs`
* `tools/audio/README.md`
* `tools/audio/score.py`
* `tools/audio/verify.py`

## 3. Tools

Local [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), ONNX Runtime, eSpeak, Japanese pronunciation processing, Python, Web Audio and Vorbis. [Regeneration notes](../tools/audio/README.md).

## 4. Visual evidence

[Line index](../data/dialogue/mission01.json) · [Pilot voice](../data/dialogue/voices/m01-opening-01-solo.ogg) · [Hope cue](../data/music/hope.ogg)

## 5. Verification

[Browser decode](../evidence/Spoken09/voice-checks.json) passed all 315 clips and five music and engine buffers. Dialogue duration totals 986.89 seconds across all variants. Solo, pair, five and ten cue lookups passed. Four live intercom and story cue tests.

## 6. Performance

No independent frame-rate run in this phase. Previous original-mode baseline only. 10-second Solo samples in Chrome on the RTX 3060 at a 1280 by 720 viewport. Low Power 30.07 FPS, Balanced 59.88 FPS, Ultra 59.49 FPS with 1420 by 799 internal resolution.

## 7. Quality gates

No failed decodes or missing viseme motion in this test. Character control uses captured jaw controls layered with synthetic speech timing.

Checks beyond the evidence above remain open. They include all poses, foot locking, terrain contact, hand and prop intersections, finger limits, animation blends, eyes, idle motion, shadow leaks, level of detail, NPC navigation, campaign recovery and multiplayer performance.

## 8. Known limits

These are synthetic performances, without native speaker sign-off. Listening checks sampled recordings. An unusual combination of rejoined call signs can differ from a standard group order recording. Naturalness of all lines, crossfades and facial contact throughout gameplay remain qualitative checks.

## 9. Licenses

Kokoro model and dependency origins in tools/audio. The score is synthesized in the project. No actor recordings were uploaded.

## 10. Following phase

Multiplayer and checkpoint tests.


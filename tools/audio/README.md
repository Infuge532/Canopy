# Local Mission 01 voice workbench

The runtime reads the finished files in `data/dialogue`. Regeneration is optional. The workbench renders synthetic performances from the mission's original text using local Kokoro voices, pace and timbre blends. No external speech service, actor recordings or voice cloning are involved.

From the project root, use Node and Python 3.12 with the project-local speech dependencies already in `Canopy/Source/cache/voicepack`.

```sh
python -B tools/audio/cast.py
python -B tools/audio/verify.py --decode
```

The renderer reuses takes with matching text, direction, duration limits and voice parameters. Use `--force` on the first command to regenerate every take after changing the synthesis algorithm. It emits an updated index during rendering, so run the final check before packaging. The validator also runs without audio dependencies when `--decode` is omitted. The `--partial` flag permits an unfinished index during a long render.

## Inputs

- `data/missions/01-bamboo/dialogue.json` supplies numbered lines, speakers, variants, captions, emotion and timing. The local `parties.cjs` adapter evaluates MissionJobs with the game's canonical 4–10 member rosters to record the extended call-sign assignments.
- `Canopy/Source/cache/kokoro-v1.0.int8.onnx` has SHA-256 `6E742170D309016E5891A994E1CE1559C702A2CCD0075E67EF7157974F6406CB`.
- `Canopy/Source/cache/voices-v1.0.bin` has SHA-256 `BCA610B8308E8D99F32E6FE4197E7EC01679264EFED0CAC9140FE9C29F1FBF7D`.
- The render environment used kokoro-onnx 0.6.1, onnxruntime 1.32.0, soundfile 0.14.0, phonemizer 3.6.0 and espeakng-loader 0.2.4. Japanese pronunciation uses misaki 0.9.4 with pyopenjtalk-plus 0.4.1.post10, fugashi 1.5.2, unidic-lite 1.0.8, jaconv 0.5.0 and mojimoji 0.0.13.

## Outputs

The index `mission01.json` maps `lines[id].takes[mode][voiceIndex]` to a clip key. For a non-player, use index 0. An expanded canonical roster can use `lines[id].parties[count]` when present. A clip record has the spoken text, voice, phonemes, duration in seconds and relative paths to its mono 24 kHz Vorbis file and 30 Hz viseme file. Identical dialogue variants share a clip.

Each mouth frame contains normalized opening, width and lip rounding. The renderer reads individual phoneme durations from the model's existing duration layer in memory and combines them with the actual audio envelope. It leaves the original model file untouched. Playback effects such as radio filtering, spatial placement and room reverb belong to the game mix.

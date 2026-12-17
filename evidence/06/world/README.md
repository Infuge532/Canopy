# Phase 0.6 • Shared field rig checks

From Canopy/Source, run `node build.cjs --out=Checks/World06.html --qa`, then `node phase-06-world-qa.cjs`. The run captured in adapters.json used a Windows RTX 3060 through Chrome ANGLE.

All 29 field entities had unique CharacterCore records with the matching profile and position. The tested villager reported a leg-zone impact with suppression 0.596. The bird's tracked flight speed reached 3.95 m/s. Four live fall simulations advanced a combined 312 fixed substeps and all four freed their worlds. No solver rejects or page errors. Game-bird inventory pickup, recovery of all four fresh profile states on restart and the resident and fox visual captures passed.

| Profile | Registered | Observed linked capsules in one test | Uses shared CharacterCore |
| --- | ---: | ---: | --- |
| Fox | 3 | 10 | YES |
| Resident | 10 | 11 | YES |
| Bird | 8 | 3 | YES |
| Bear | 8 | 11 | YES |

The counts verify the live core integration and solver path. They do not certify every authoring requirement. The common layer owns registration, tracked speed, stride phase, proximity, impact state and the shared Rapier solver. The field rig adapter reuses its pace, turn, terrain and organic contact routines where compatible. Physical root corrections are bounded and the pose blends back to the existing landing for pickup, network and save consistency. The tested bird and fox contacts carry a torso label from the existing pickup/hunt event. Replica health deltas lack precise zones. No new artistic animation was created. The earlier art-specific gait and behavior logic remains, including the legacy fox gait and villager's 16-joint skeleton. This run did not certify remote network playback or every possible terrain surface.

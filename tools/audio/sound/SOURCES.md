# Recorded sound sources (2.27)

Everything here is CC0 (public domain). The raw files are not in the repository; the banks built from them are in `Canopy/Source/assets`.

| Raw folder | Source | Used for |
| --- | --- | --- |
| `raw/steps`, `raw/amb`, `raw/gear` | [USC / Sunset Editorial "Red Library"](https://archive.org/details/Red_Library_Footsteps_1), one archive.org item per category (`https://archive.org/details/Red_Library_<Category>`) | footsteps, both map beds and map noises, gear, bolts, parts of the powers |
| `raw/guns` | [The Free Firearm Sound Library](https://opengameart.org/content/the-free-firearm-sound-library), Still North Media, "Prepared SFX Library.7z" | all fifty guns (22 real guns recorded near and far) |

Power sounds with no real source (the Singularity's pull, sonar, lightning, bells) are generated in `guns.py`, some mixed with the recordings above.

## Rebuild

```
python3 steps.py <raw/steps>
python3 maps.py <raw/amb>
python3 guns.py <raw>
```

Needs numpy and ffmpeg. On the build Mac numpy is Intel only: `arch -x86_64 /usr/bin/python3`.

## Red Library files


**Steps**

- Footsteps_1/R10-05-Footsteps on Hard Tile Floor
- Footsteps_1/R10-09-Heavy Boots on Wooden Floor
- Footsteps_1/R10-08-Walking Outside on Gravel
- Footsteps_1/R10-17-Running On Gravel
- Footsteps_1/R10-18-Steady Jog on Dirt
- Footsteps_1/R10-21-Walking with Boots on Wooden Floor
- Footsteps_1/R10-22-Shoes on Tile Floor
- Footsteps_1/R10-23-Steady Leather Shoe
- Footsteps_2/R10-31-Walking in Water
- Footsteps_2/R10-44-Footsteps in Leaves
- Footsteps_2/R10-46-Running in Water
- Footsteps_2/R10-49-Heavy Steady Steps
- Footsteps_2/R10-50-Footsteps On Hard Stone
- Footsteps_2/R10-42-Muffled Steps on Floor or Stairs
- Footsteps_2/R10-40-Muffled Running or Jogging
- Footsteps_2/R10-55-Slow Confident Footsteps
- Footsteps_2/R10-56-Footsteps on Metal Staircase
- Footsteps_3/R11-01-Footsteps on Gravel
- Footsteps_3/R11-11-Running on Dirt
- Footsteps_3/R11-13-Walking Quickly on Sidewalk
- Footsteps_3/R11-14-Walking Up Close with Boots
- Footsteps_3/R11-05-Walking Outside
- Footsteps_4/R11-41-Walking Up Metal Stairs
- Footsteps_4/R17-22-Cowboy or Soldier Walking
- Footsteps_4/R19-07-Footsteps on wood with Leather
- Footsteps_4/R19-19-Slow Footsteps Deep Dirt
- Footsteps_4/R27-45-Footsteps on Hard Surface
- Footsteps_4/R30-17-Slow Hard Footsteps in Small Room

**Maps and powers**

- Nature_Wind/R22-12-Eerie Whistling Wind
- Nature_Wind/R22-14-Classic Whistling Wind
- Nature_Wind/R22-15-Noisy Dull Wind
- Nature_Wind/R03-03-Cold Wind on Ship
- Nature_Wind/R27-27-Blustery Whistling Wind
- Creaks/R04-51-Creaky Wood
- Creaks/R09-15-Creaky Door
- Creaks/R23-02-Creaky Wooden Floor 2
- Creaks/R26-05-Very Large Door Creaks
- Creaks/R28-03-Large Wood Ship Creaking
- Creaks/R29-31-Slow Wood Floor Creaks
- Creaks/R29-47-Giant Door Creaks and Rattles
- Water_1/R01-18-Animal Drinks Dripping Water Close Up
- Water_1/R23-11-Water Lapping Against Speed Boat
- Water_2/R23-37-Water and Squeaky Faucet
- Water_2/R23-36-Water Against Wooden Boat
- Water_2/R23-30-Water Bubbling
- Water_2/R23-40-Slow Waves
- Metal/R16-30-Large Metal Squeak
- Metal/R16-33-Chains Dragging
- Metal/R16-42-Metal Scraping and Screeching
- Metal/R16-34-Banging Metal Pipe
- Metal/R16-31-Metal Clank and Ring
- Metal/R27-37-Metal Clanks and Hits
- Metal/R15-07-Metal Clangs and Hollow Hits
- Bells_Horns_Whistles/R24-21-Haunting Boat Whistles
- Bells_Horns_Whistles/R04-42-Deep Bell
- Boats/R05-39-Engine Room
- Boats/R05-35-Boat Sounds
- Ambience_3/R25-01-Big Jungle Ambience
- Ambience_1/R01-61-Exotic Birds and Monkeys
- Sci-Fi/R21-41-Electric Light Hum
- Sci-Fi/R20-48-Noise Slows to Full Stop
- Sci-Fi/R04-52-Sci-Fi Oscillation
- Sci-Fi/R18-02-Metal Drag for Fantasy
- Fire/R28-08-Torch or Molotov Cocktail
- Fire/R09-74-Fire Torch
- Explosions/R11-54-Thunderous Blasts
- Explosions/R30-06-Big Crisp Explosions
- Air_Industry/R28-07-Big Blasts of Air

**Gear**

- Guns_Misc/R28-36-Handling and Rattling Rifle
- Metal/R17-14-Jingling Metal
- Footsteps_1/R10-20-Rustling and Crackling

**Bolts**

- Guns_Misc/R11-50-Cocking Rifle
- Guns_Misc/R12-26-Guns Cocking
- Guns_Misc/R12-24-Rifle Cocking, Close
- Guns_Misc/R12-25-Rifle Cocking

## Impacts and breakage (`impacts`)

Built by `impacts.py`. Surface hits and wood or plaster breaking are layered from the recordings listed above with generated parts. All glass, the near-miss crack and the ricochet are generated. Nothing new was downloaded.

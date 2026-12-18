# Canopy 2.10.1 · Knife kills

- Left click from the front plays a different kill each time. All eight play once, in random order, before any repeats: forehand flurry (4), backhand flurry (5), overhead flurry (3), fast low flurry (6), switch grip (2 forehand, 2 backhand), rifle counter, leg sweep, neck stab with a spin. Every flurry ends with a kick that throws him on his back.
- Slide kill: left click while sliding at him. Drop kill: left click while jumping at him, or from a ledge above him. A click a moment too early still counts. Wall pin: plays when there is a wall or tree close behind him.
- Leg sweep, neck spin, wall pin, slide and drop are third person, and need room to play.
- Q close to an enemy slits his throat, from any side and with any weapon. With nobody in reach, Q uses a dressing.
- The player cannot be hurt during a third-person kill.

Fixed: the upper body vanishing between stabs (a missing value broke every bone above the waist), the pause in the middle of each stab, thrown bodies juddering (the ragdoll now fills in between its 90 Hz steps), and the special kills, which were never merged into 2.8 to 2.10.

Code: src/knifeKills.js and src/knifeScenes.js. Test: npm run test:knife

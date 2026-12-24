# The rest of the screens, in the look of the menus

Everything the menus rebuild (`FEATURES-menus.md`) left in the old green look now uses the same near-black plates, white condensed type, white key caps and yellow foot.

- **In a fight:** a bigger health number, with a bar that shows what a hit just took before it drains, square minimap, plain compass, new messages and key prompts, and the gear wheel shows the gun you are about to take.
- **PvP:** the map's name with the first countdown, a count that lands, bars under the score that fill toward the win, your kills called in the middle (Eliminated, Headshot, Knife kill, Double kill), and new round, match end and final kill screens.
- **Story:** task panel, subtitles, place titles, pause, failed and complete.
- **Free roam:** map, backpack, item view, shop, bounty board, stash, talking to people, gun bench, breaching, skydive, survival, death, last moments.
- The screen for a computer that can't run the game.

**Settings that still apply:** HUD scale, HUD opacity, minimap size, colour vision, body cam, minimal HUD and reduced motion. New HUD styles use `--q` (one pixel of a 1080p screen, times HUD scale) and `--gold`, `--alarm` and `--friendly`, which the colour vision setting changes.

Code: `src/hud.css` (loaded last), `src/hudKit.js`, rewritten `briefing.css`, `breach.css` and `dialogue.css`, and small edits where a screen is built. `keyed(el, text)` in `hudKit.js` draws the key names inside a line as key caps and leaves the element's text as it was, so checks that read the text still work. The style sheets that `dropzone`, `economy`, `helidrop` and `townlife` used to add by script are gone. No rules, network messages or saves changed.

Not touched: the loadout screen, the taken-apart gun and the gun code.

Checked by playing each screen in Node with a software graphics card, and by laying the screens out with a stand-in for a browser at 1280x720, 1440x900, 1920x1080 and 2560x1080. Not checked: a real browser or the desktop app, frame rate, a controller, two real players, Windows. The browser QA scripts were not run.

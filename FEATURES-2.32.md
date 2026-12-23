# Canopy 2.32.0 — Last Stop, breakable guardrails

A new PvP map: a run-down subway station on two levels, best for 2v2. Ticket hall, coffee bar and newsstand upstairs; platforms, a parked train, a service tunnel and plant rooms below. Main stairs, a dead escalator and a back stair join them.

- **The train.** One passes every 45 seconds, timed from the room's shared clock, so nothing extra is sent. Lights flicker and a horn sounds first. It kills anyone on the track and stops rounds while it passes.
- **Breakables.** Ticket booth, shop fronts, train windows, vending glass and the brick walls by the arch and tunnel.
- **Bots** know the map and stay off the track when a train is due.
- **The Meridian's guardrails.** Any gun shoots out the balcony and grand stair rails, about a metre at a time. Bullets, players and bots can then go through the gap. Brush Cutter now damages breakables too.
- Map and train are in `src/laststop.js`. All of it is drawn in code or uses scans and recordings the game already had.

PvP `VERSION` is now 32. The co-op protocol is still 23.

Checks: `rail-qa.cjs <build>`, `laststop-qa.cjs`, `grand-qa.cjs <build> laststop land|match`, `sound-qa.cjs <build> laststop`, `smash-qa.cjs <build> laststop`.

Not done: 1v1 uses the whole station. Not checked: play by hand, Windows. `arena-qa`, `match-qa`, `smash-bots-qa` and `gunworks-test` have failures that also happen on 2.31.0, except the new Last Stop row in `gunworks-test`, which fails for the same reason as the other maps there (its stand-in lacks parts of the game).

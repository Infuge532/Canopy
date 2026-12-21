# Canopy 2.25.2 — Belt you can see move

2.25.1 moved the belt every shot, but with a full belt every round looked the same, so it looked still until the last 13. Now:

- Every fourth round is a red-tipped tracer, as on a real belt, so you watch the rounds climb into the gun one link per shot even at 100.
- Each link turns to follow the curve of the belt as it comes round from the box to the tray.
- Every shot yanks the hanging belt up toward the gun and it swings back, harder than before.
- Each step is a quick snap and a hold, so a long burst steps visibly instead of blurring.

QA: `node belt-qa.cjs Checks/Belt.html` now also checks that the tracers move up with a full belt.

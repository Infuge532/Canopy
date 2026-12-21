# Canopy 2.24.6

- Fix: PvP bots never shot at the room host. The host is player number 0, and the bots took 0 to mean "no target", so they saw you, turned, and never aimed or fired. They now fight the host like anyone else, at every skill level.
- The bots aim in short steps, so their aim stays steady however often the host updates them.

# LOW CLIENT v41 — FPS Boost safety and release hardening

## Implemented

- FPS Boost now preserves the player's original per-profile `options.txt` before applying a preset.
- The original backup is created only once, so subsequent launches cannot replace it with already-optimized settings.
- When FPS Boost is disabled, the launcher restores the original options and removes the temporary backup.
- Restore failures are logged without silently claiming that the original settings were restored.
- The behavior is per Minecraft profile because each profile has its own game directory.

## Why this matters

Previously, disabling FPS Boost stopped applying the preset on future launches but did not restore graphics settings that had already been changed. Players could be left with reduced render distance, particles, clouds, and other options. This update makes the toggle reversible and protects player preferences.

## Validation still required before public release

- Run `cd launcher && npm ci && npm run build` on a network-connected Windows machine.
- Build both `mod/` and `mod-legacy/` with their Gradle wrappers.
- Test FPS Boost ON → launch → OFF → launch for at least one modern Fabric profile and one Legacy Fabric profile.
- Confirm the restored `options.txt` matches the pre-boost file byte-for-byte.
- Benchmark the same Minecraft version, world, render distance, resolution, and camera route against Viento and other clients. Record average FPS and 1% lows; do not claim a performance win without repeatable measurements.

## Honest scope

This update improves safety and reliability. It does not prove that LOW CLIENT is faster than Viento. FPS performance depends on the machine, Minecraft version, graphics settings, mods, and test scene.

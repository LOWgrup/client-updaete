# LOW CLIENT – FPS Boost Update

Added a dedicated **FPS Boost** client module in both the modern Fabric mod source and the Legacy Fabric source (1.8.9–1.13.2).

- Disable clouds using the vanilla cloud option.
- Disable entity shadows using the vanilla entity-shadow option.
- Adjust render distance (2–32 chunks).
- Adjust the FPS cap (30–260 FPS).
- Settings are backed by Minecraft's own options and saved through `options.save()`.
- Added Turkish and English labels, plus translations for the bundled modern locales.

The controls are conservative: they change rendering options rather than deleting game data, modifying world state, or changing network behavior. The exact FPS gain depends on hardware and scene complexity.

## Build status

A compile could not be run in this environment because the Gradle distribution host was unreachable (`UnknownHostException: services.gradle.org`). Please build with `mod/gradlew build` on a machine with network access to the configured Gradle and Minecraft repositories.

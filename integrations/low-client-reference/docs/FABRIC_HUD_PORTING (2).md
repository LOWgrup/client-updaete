# Fabric HUD porting architecture

LOW CLIENT keeps game-independent formatting and value helpers in `hud-core/`. Each Minecraft version family has a separate adapter because Minecraft and Fabric APIs change between releases.

## Current adapters

- `client-mod/`: Minecraft 1.21.4, Java 21, Yarn mappings.
- `client-mod-26/`: Minecraft 26.3, Java 25, Mojang names.
- `client-mod-26.4/`: Minecraft 26.4, Java 25, Mojang names; new CI target.

The adapters share only the Java-only `hud-core` source. Rendering, keybindings, events, mixins, screens, and Minecraft object access remain in the version adapter.

## Build

Run `.github/workflows/build-hud.yml` with GitHub Actions (`workflow_dispatch`) to compile each configured target on a runner that can download Gradle, Fabric Loom, Minecraft, and Fabric API. The workflow also compiles the shared core with the Java 8 API and runs its unit checks.

A successful CI build proves compilation only. Each jar still needs a game launch test for its exact Minecraft/Fabric version before launcher integration.

## 1.8.9

1.8.9 is outside the modern Fabric release range. It needs a separate Legacy Fabric adapter/toolchain and cannot reuse the 1.21+ or 26.x adapter jar. This is intentionally listed as pending rather than falsely marked compatible.

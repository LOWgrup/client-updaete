# LOW CLIENT HUD — version compatibility matrix

| Minecraft | Loader | Source in this handoff | Build / runtime status |
|---|---|---|---|
| 1.8.9 | Legacy Fabric | No LOW CLIENT port. A limited third-party Legacy Fabric HUD bridge was identified, but it is not the LOW CLIENT HUD/editor. | Not included as a LOW CLIENT module; not tested. |
| 1.9.4–1.13.2 | Legacy Fabric | No LOW CLIENT adapter yet. | Not implemented. |
| 1.14–1.20.x | Fabric | No LOW CLIENT adapter yet. | Not implemented. |
| 1.21.4 | Fabric | `client-mod` + shared `hud-core`. | Source present; user-side Gradle build and in-game test pending. |
| 1.21.0–1.21.11 (other than 1.21.4) | Fabric | Launcher may use third-party HudFabric for selected versions; not LOW CLIENT HUD. | Not a LOW CLIENT port. |
| 26.3 | Fabric | `client-mod-26` + shared `hud-core`. | Source present; user-side Gradle build and in-game test pending. |
| 26.4 | Fabric | `client-mod-26.4` + shared `hud-core`. | Adapter source present; API compatibility, build, and in-game test pending. |

## Build setup

Run `BUILD-HUD-MODS.bat` from the project root. It builds 1.21.4 with JDK 21, then 26.3 and 26.4 with JDK 25. Each module has a Gradle wrapper, so a global Gradle installation is not required. Internet access is needed on first build to download Gradle and dependencies.

## Important boundaries

- 1.8.9 uses Legacy Fabric and requires a separate adapter; it cannot load the modern Fabric bytecode.
- The third-party 1.8.9 bridge does not provide LOW CLIENT's full module collection or editor.
- Adding a source folder does not make a version installable. The exact JAR must compile, be tested in-game, then be embedded and mapped in `src-tauri/src/hud.rs`.
- Forge and NeoForge are out of scope; the target is Fabric / Legacy Fabric.

# HUD build and test guide

## Fast shared-core test (no Gradle download)

On Windows, run `TEST-HUD-CORE.bat` from the project root. It requires a JDK with `javac` and `java` on PATH. The core is compiled with the Java 8 API so it can be shared by version-specific adapters.

On Linux/macOS:

```sh
mkdir -p /tmp/low-client-hud-classes
javac --release 8 -encoding UTF-8 -d /tmp/low-client-hud-classes \
  hud-core/src/main/java/gg/lowclient/hud/core/*.java \
  hud-core/src/test/java/gg/lowclient/hud/core/HudCoreTest.java
java -cp /tmp/low-client-hud-classes gg.lowclient.hud.core.HudCoreTest
```

Expected output: `HudCoreTest: 19 checks passed`.

## Full Fabric adapter builds

Use `.github/workflows/build-hud.yml` with GitHub Actions (`workflow_dispatch`). It builds the 1.21.4 adapter with Java 21 and 26.3/26.4 adapters with Java 25, then uploads JARs and Gradle reports. The shared core tests run as a separate job.

A full adapter build requires network access to Gradle, Fabric Loom, Minecraft, and Fabric Maven repositories. The current offline development environment cannot complete those downloads. Do not copy a newly built JAR into launcher resources until the matching CI job succeeds.

## In-game test checklist

- Correct Minecraft version and loader start without a crash.
- HUD modules render at the expected scale and position.
- Right Shift opens the HUD menu; the editor can move and scale modules.
- Settings persist after restarting the game.
- Light/Normal mode behavior matches the launcher setting.
- No duplicate HUD JAR is installed in the profile.
- Test on a local world and a multiplayer server; server-side installation must not be required for client-only displays.

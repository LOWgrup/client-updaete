# Shared HUD core status

The shared core contains pure Java value formatting, numeric helpers, color helpers, a presentation model, and an immutable client snapshot. It is compiled into the current 1.21.4, 26.3, and 26.4 adapters through Gradle source sets.

Run `TEST-HUD-CORE.bat` on Windows or compile with `javac --release 8` as shown in the GitHub Actions workflow. This test does not replace Minecraft adapter builds or in-game tests.

# LOW CLIENT v40 – Special Account Roles

Configured special accounts (case-insensitive exact username match):
- FNC_EXCUIZI — Founder
- Yokedicibiler — Founder
- NotSytex — YouTuber

Changes:
- Launcher account list and selected account header show role labels and distinct founder (gold) / YouTuber (red) styling.
- Minecraft Tab list decorates matching player names with the corresponding role label. Other players remain unchanged; the local player's previous `LC` mark remains as fallback.
- The modern entity name-tag render-state hook decorates matching names above players, including the local player in third-person when the existing visibility mixin enables it.

Build verification:
- Source package created and ZIP integrity checked.
- Launcher TypeScript build could not complete because npm dependencies could not be fully installed in this environment (`@types/node` missing).
- Fabric/Gradle build could not complete because the Gradle distribution could not be downloaded (network DNS unavailable). Run `launcher\\npm ci && npm run build` and `mod\\gradlew build` on a connected Windows development machine before release.

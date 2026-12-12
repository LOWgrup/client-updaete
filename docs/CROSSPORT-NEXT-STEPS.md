# Cross-port implementation sequence

## Phase A — launcher UI port

- Recreate LOW's visual shell in `launcher/src/renderer/` using the current Electron renderer entry point.
- Keep page state/navigation in the renderer; route privileged operations through the existing preload bridge.
- Port one page at a time (home/dashboard, sidebar, settings, profiles) and verify each against the existing EZ IPC contract.
- Do not import Tauri-only `invoke`, `getCurrentWindow`, or plugin APIs directly into Electron code.

## Phase B — HUD consolidation

- Inventory EZ modern and legacy HUD modules and LOW's 1.21.4/26.x modules by feature.
- Prefer EZ's existing implementations for the 17-version coverage.
- Extract only genuinely version-neutral formatting/math/state logic into a Java 8-compatible shared module if tests prove parity.
- Keep Minecraft rendering, mixins, keybindings, screens, and client-object access in per-version adapters.

## Phase C — release validation

- Build modern and legacy EZ targets individually.
- Build each LOW-derived adapter separately before any launcher mapping is changed.
- Launch every claimed Minecraft/Fabric version and verify HUD visibility, edit mode, dragging, persistence, module toggles, and settings.
- Add a version to the launcher only after both build and runtime checks pass.

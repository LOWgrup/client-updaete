# LOW × EZClient cross-port workspace

## What is in this workspace

- The repository root is the original EZClient source tree. Its launcher, modern Fabric mod, and Legacy Fabric mod remain intact.
- `integrations/low-client-reference/` contains the supplied LOW Client source: React/Tauri launcher, its Rust backend, HUD adapters for 1.21.4/26.3/26.4, shared Java HUD core, and the supplied technical docs.
- No original source tree was overwritten. This is a safe integration baseline, not a claim that the two launchers or all HUD adapters have already been fused.

## Confirmed compatibility facts from the supplied source

### EZClient

The EZClient README lists 17 versions: 1.8.9, 1.9.4, 1.10.2, 1.11.2, 1.12.2, 1.13.2, 1.14.4, 1.15.2, 1.16.5, 1.17.1, 1.18.2, 1.19.4, 1.20.6, 1.21.11, 26.1.2, 26.2, and 26.3. It has two distinct code lines: `mod-legacy/` for 1.8.9–1.13.2 and `mod/` for 1.14.4–26.3.

### LOW Client

The supplied LOW HUD version matrix explicitly says its LOW HUD/editor is present only for 1.21.4, 26.3, and 26.4 (source present; build and in-game tests pending). Its own matrix says there is no LOW 1.8.9 adapter and no LOW adapter for 1.9.4–1.13.2 or 1.14–1.20.x. Therefore LOW's HUD cannot be described as working on all EZClient versions today.

### Launcher architecture mismatch

- EZClient launcher: Electron + TypeScript (`launcher/`).
- LOW Client launcher: Tauri 2 + Rust + React/TypeScript (`integrations/low-client-reference/src`, `src-tauri`).

The LOW UI cannot be dropped into the EZ Electron renderer as-is: its pages call Tauri commands and its shell uses Tauri window APIs. The next integration step is a deliberate UI port/adaptation to Electron IPC, preserving EZClient's existing game/install/account services, not a blind folder replacement.

## Integration decisions

1. Keep EZClient as the compatibility/base runtime because it already contains the 17-version modern + legacy split.
2. Port LOW's visual layer (sidebar, dashboard, title bar, pages, theme) into the EZ Electron renderer in small slices.
3. Translate each LOW Tauri command used by a page into an existing EZ IPC/service call where equivalent; add a narrow Electron IPC bridge only for missing capabilities. Do not copy the LOW Rust backend over the EZ launcher.
4. Treat EZClient's HUD implementations as the baseline for all 17 versions. Evaluate LOW's version-neutral `hud-core` helpers separately; only adopt helpers that do not duplicate or break EZ behavior.
5. Use LOW's 1.21.4/26.3/26.4 adapters as reference implementations, not as replacements for EZ's existing version adapters.
6. Keep a version matrix with three separate states: source exists, Gradle build passes, and in-game verification passes. Never infer runtime compatibility from source presence.

## Verification performed for this handoff

- Source archives extracted and their project structures inspected.
- EZClient's README version list and modern/legacy Gradle projects inspected.
- LOW's `TECHNICAL_AUDIT.md`, `FEATURE_STATUS.md`, `FABRIC_HUD_PORTING.md`, and `HUD_VERSION_MATRIX.md` inspected.
- LOW shared Java HUD core compiled with the available Java compiler (Java 21) as a source-level check.
- Full launcher, all Minecraft targets, and in-game behavior have not been built or tested in this environment. Gradle and the required Minecraft/Fabric dependency downloads were not available here.

## Original inputs

- `ezclient-main.zip` — supplied EZClient base (preserved separately by the user).
- `LOW-CLIENT-MAIN-MENU-PLAY-BANNER (1).zip` — supplied LOW Client source (preserved separately by the user).

`hud-core` compilation result: PASS (`javac --release 8`). This validates only the pure Java helper classes, not any Minecraft/Fabric adapter.

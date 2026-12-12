# Technical audit

Audited: `viento-client-main.zip` (210 files), kept unmodified in the work folder as the backup. Method: static reading, grep-based feature checks, and parser-level syntax checks.

Not available in this environment: a Rust toolchain, a Java compiler and Gradle, npm registry access, Windows, PowerShell, and Microsoft or Discord accounts. Nothing was compiled or run.

## Architecture

| Layer | Location | Technology |
| --- | --- | --- |
| Desktop shell | `src-tauri/` | Tauri 2, Rust 2024 edition, NSIS target |
| Backend | `src-tauri/src/`, about 40 modules | reqwest (rustls), tokio, zip, rusqlite (bundled), ed25519-dalek, windows-sys |
| Interface | `src/` | React 19, TypeScript 6.0, Vite 8, Tailwind 4, skinview3d |
| In-game HUD | `client-mod/` (1.21.4), `client-mod-26/` (26.x) | Fabric, Mixins, Gradle |
| Website | `site/` | Static HTML, GitHub Pages (removed in LOW CLIENT) |
| Release | `release.ps1` | PowerShell, `gh`, minisign updater key (removed) |

Launch order in `launch_game` (`lib.rs`): invite check (now skipped), account and ownership check, profile install, performance settings, then launch with log capture.

## Reusable as-is

- Microsoft, Xbox, XSTS, and Minecraft sign-in (`auth.rs`, `accounts.rs`), with refresh tokens encrypted by DPAPI (`dpapi.rs`).
- Version metadata, Java handling, and SHA-1 verified parallel downloads (`mojang.rs`, `download.rs`, `loaders.rs`, `forge.rs`).
- Modrinth integration (`modrinth.rs`, `modlist.rs`, `modpack.rs`). The CurseForge client (`curseforge.rs`) works only with a build-time key.
- Performance modes with undo state (`perf.rs`, `hardware.rs`), import from other launchers (`importer.rs`), share codes (`share.rs`), crash summary (`crash.rs`), world backups (`worlds.rs`).
- Interface pages and the English and Turkish dictionaries.

## Findings, by priority

1. **Blocker, Minecraft sign-in.** Requires an Azure app that Mojang has approved. The README of the original project says sign-in was not yet live. The supplied client ID is in place but has not been tested.
2. **Updater pointed upstream (fixed).** The updater endpoint and public key belonged to the upstream project, so a fork would have pulled and trusted the upstream's releases. Both are removed.
3. **Invite gate blocked the fork (disabled).** The UI and the launch command both required a code signed by the upstream private key, which a fork cannot have. `invite_pubkey.in` contains only the public key.
4. **Documentation drift in the original.** README says tokens are in Windows Credential Manager; the code uses DPAPI and has no keyring dependency. README says Discord Rich Presence is planned; `rpc.rs` implements it. README says 36 HUD modules; `Modules.java` has 40 `ALL.add` calls.
5. **Release script published upstream (removed).** `release.ps1` created GitHub releases in the upstream repository.
6. **Security posture.** The Content Security Policy is null. Dependency audits were never run in the original.
7. **HUD mod is prebuilt and branded.** `fabric.mod.json` still has id `viento-hud` and name "Viento HUD". Toggle sprint and toggle sneak alter input; the code restricts reach display and auto-sprint on Hypixel. A keyword scan found no auto-clicker, aim, knockback, or flight code.
8. **Shader pack naming.** Photon is renamed "Viento Shader" in file name, credits, and pack title. The renaming needs license review.
9. **Maintainability.** `lib.rs` is 84 KB. No lint script, no frontend tests, and no build CI in the original.
10. **Turkish suffixes.** Rewritten by hand for the product name. A native speaker should check them.

## Verified in this session

- All JSON and TOML manifests parse, including `Cargo.lock`.
- All 39 `.ts` and `.tsx` files parse with no syntax errors, both before and after the changes (TypeScript 6.0.3 parser).
- Braces are balanced in every edited Rust file.
- `start.bat`: static lint only (labels, goto and call targets, CRLF endings, no `if ... & goto` traps, no `build.bat`, npm invoked with `call`).
- `build.sh`: `bash -n` passes. `--check` ran and correctly reported the missing Rust toolchain and WebKitGTK, exiting 1.

## Not verified

Rust compilation and tests, Java compilation, Gradle, `npm ci`, the frontend type-check and build, the Tauri build, the NSIS installer, Linux packages, and all live behavior (Microsoft, Discord, Modrinth, game launch, in-game HUD).

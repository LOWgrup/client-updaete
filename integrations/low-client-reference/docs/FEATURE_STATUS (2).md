# Feature status

Legend: **Implemented** means code exists in the source and was not run. **Partial** means only part of the requested feature exists. **Missing** means no code. **Disabled** means code exists but is switched off. **Blocked** means an external approval or service is needed.

| Area | Status | Evidence and notes |
| --- | --- | --- |
| Branding (names, strings, attribution) | Partial | Done in UI, config, and errors. HUD mod, shader naming, and internal identifiers remain. |
| Logo and icons | Partial | Placeholder "L" mark. Official logo was not supplied. |
| Microsoft sign-in | Blocked | `auth.rs` with the supplied client ID. Needs Mojang approval. |
| Ownership check before launch | Implemented | `launch_game` checks the active account first. Untested. |
| Multiple accounts, switching, logout | Implemented | `accounts.rs`, Accounts page. Untested. |
| Token storage | Implemented | DPAPI (`dpapi.rs`). Untested. |
| Discord Rich Presence | Implemented | `rpc.rs` with the supplied app ID. Buttons removed. Untested. |
| Profiles: create, duplicate, share codes, import | Implemented | `profiles.rs`, `share.rs`, `ProfileDialog.tsx`. Untested. |
| Minecraft install and launch | Implemented | `mojang.rs`, `launch.rs`, `loaders.rs`, `forge.rs`. Untested. |
| Fabric, Quilt, NeoForge, Forge, vanilla | Implemented | Loader code present. Untested. |
| Java download and management | Implemented | `mojang.rs` and README. Untested. |
| Mods (Modrinth) | Implemented | `modrinth.rs`, `modlist.rs`, Mods page. Untested. |
| CurseForge | Disabled | Needs a build-time key. |
| Modpacks | Implemented | `modpack.rs`. Untested. |
| Resource packs, shaders, datapacks | Implemented | Shader naming pending license review. Untested. |
| Performance modes (Light, Normal) | Implemented | `perf.rs`, `hardware.rs`, `PerfModePicker.tsx`. Untested. |
| Live FPS, CPU, GPU dashboard | Missing | No launcher-side monitor. The in-game HUD shows FPS and memory. |
| Crash assistant | Implemented | `crash.rs`, `CrashAssistant.tsx`. Untested. |
| Skins: 3D preview, upload | Implemented | `skins.rs`, `Skins.tsx`. Untested. Skin request e-mail removed. |
| Cosmetics center | Missing | Only a settings toggle that refers to the third-party Cosmetica mod. |
| Keşfet discovery center | Partial | Servers page with status and join (`servers.rs`). No categories, filters, favorites, or custom servers. |
| Friends | Missing | No friend system. "Friend" appears only in share-code text. Needs a backend. |
| Gallery | Implemented | `Gallery.tsx`. Untested. |
| Worlds: list, size, backups | Implemented | `worlds.rs`, `Worlds.tsx`. Untested. |
| Import from other launchers | Implemented | `importer.rs`, `ImportLaunchersDialog.tsx`. Untested. |
| Settings backup and restore | Missing | Only world backups and profile share codes exist. |
| Theme Studio | Missing | Fixed dark and gold theme in CSS. No theme UI. |
| Store | Missing | No page. |
| Cloud sync and online services | Missing | No backend in the source. The privacy policy says there are no servers. |
| Auto-update | Disabled | Updater code present. Endpoints and public key removed. |
| News feed | Disabled | `NEWS_URL` is empty. The panel hides itself. |
| Invite gate | Disabled | `INVITE_GATE_ENABLED = false`. |
| In-game HUD (Fabric mod) | Implemented, not rebuilt | 40 module registrations. Prebuilt jars still say Viento. Not run. |
| HUD editor | Implemented | `EditScreen.java`. Not run. |
| Windows NSIS installer | Configured, not built | `start.bat` runs the build. Unsigned. |
| Linux deb and AppImage | Partial | `build.sh` passes the bundle flags. `tauri.conf.json` lists only NSIS. Not tested. |
| Turkish and English UI | Implemented | `en.ts`, `tr.ts`. Turkish suffixes need native review. |

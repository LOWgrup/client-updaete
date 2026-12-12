# Build guide

This guide covers installation, development, and troubleshooting.

## Windows prerequisites

- Windows 10 or 11, 64-bit, with an account that can approve administrator prompts.
- Internet access. Plan for roughly 15 to 20 GB of free disk space.
- `start.bat` installs anything that is missing: Node.js LTS (through winget), the Visual Studio C++ build tools (Microsoft installer, UAC prompt), and Rust (rustup, stable toolchain). You do not need to install them yourself.

## Build on Windows

1. Put the project in a path without non-ASCII characters, for example `C:\LOW-CLIENT-ULTIMATE`. `start.bat` stops with an explanation when the project path contains them. `start.bat --allow-non-ascii` overrides that at your own risk.
2. Double-click `start.bat`. Use `start.bat --reinstall` to force `npm ci`.
3. A successful run prints the installer path, inside `src-tauri\target\release\bundle\nsis\`.

`start.bat` installs whatever is missing without asking again, and checks the Microsoft signature of the Visual Studio installer before running it. If your Windows user name contains non-ASCII letters, the Rust toolchain, npm cache, and temp files are kept inside the project folder (`.toolchain`, `.npm-cache`, `.tmp`). It never regenerates `package-lock.json` and never deletes source files. `env.ps1` is optional and not used by `start.bat`.

## Build on Linux (untested)

On Debian or Ubuntu, install `libwebkit2gtk-4.1-dev libgtk-3-dev librsvg2-dev libayatana-appindicator3-dev build-essential libssl-dev`, install Node.js 22 and Rust through rustup, then run `./build.sh --check` followed by `./build.sh`.

## Development

Run `npm ci`, then `npm run tauri dev`. Rust unit tests: `cd src-tauri` and `cargo test` (24 tests, not run in this release).

## Configure before a public release

| Item | Location | State in this build |
| --- | --- | --- |
| Microsoft client ID | `src-tauri/src/auth.rs`, `CLIENT_ID` | Project-owner value. Minecraft sign-in needs Mojang approval. |
| Discord application ID | `src-tauri/src/rpc.rs`, `DISCORD_APP_ID` | Project-owner value. |
| Discord invite, website | `src/config.ts` | Empty (hidden). |
| Contact e-mail | `src-tauri/src/lib.rs`, `app_info`; `TERMS.md`; `PRIVACY.md`; `SECURITY.md` | Empty or placeholder. |
| News feed | `src-tauri/src/news.rs`, `NEWS_URL` | Empty (disabled). |
| Auto-update | `src-tauri/tauri.conf.json`, `plugins.updater` and `bundle.createUpdaterArtifacts` | Endpoints empty, no public key, artifacts off. |
| Invite gate | `src-tauri/src/invite.rs` and `src/config.ts` | Off. |
| CurseForge | `.env`, `CURSEFORGE_API_KEY` | Not set. |
| Logo and icons | `src-tauri/icons/`, `Logo` in `src/components/TitleBar.tsx` | Placeholder "L" mark. |

To enable updates, run `npx tauri signer generate` and keep the private key outside the repository. Put the public key in `plugins.updater.pubkey`, set your release URL in `endpoints`, turn `createUpdaterArtifacts` on, and set `TAURI_SIGNING_PRIVATE_KEY` at build time. Do not commit the key.

To rebuild the HUD mod, use JDK 21 and network access, run `client-mod\build.ps1` (or the Gradle wrapper), then replace the jars in `src-tauri/resources/`. First rename the mod id and metadata in `fabric.mod.json`, and replace `textures/gui/logo.png`.

## Troubleshooting

- **npm ci failed:** check the network or proxy, then run `start.bat --reinstall`. Do not regenerate the lockfile without reviewing the change.
- **Visual Studio C++ tools not found after the installer ran:** a restart may be needed. Run `start.bat` again, or add the Desktop development with C++ workload in the Visual Studio Installer.
- **Tauri build fails at NSIS:** usually a blocked download or antivirus interference. Retry after allowing the download.
- **Sign-in says Mojang has not approved the app:** expected until Mojang approves the client ID.
- **No news, no update prompt:** expected in this build (see above).

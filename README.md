# LOW CLIENT ULTIMATE

**PLAY WITHOUT LIMITS.**

LOW CLIENT ULTIMATE is a free, open-source desktop launcher for Minecraft: Java Edition, built with Tauri 2 (Rust and React). It is a fork of [Viento Client](https://github.com/oguzemrehank-rgb/viento-client) under the MIT License.

> **Status: source code, not a public release.** Microsoft sign-in stays blocked until Mojang approves this app's Azure client ID. No Windows installer has been built or run yet. See [docs/FEATURE_STATUS.md](docs/FEATURE_STATUS.md) for what is implemented, untested, or missing.

## Build

- **Windows:** double-click `start.bat`. It installs missing prerequisites (Node.js, the Visual Studio C++ build tools, and Rust) without asking again, runs `npm ci` only when dependencies are missing, and builds an NSIS installer. Keep the project in a path without Turkish letters, such as `C:\LOW-CLIENT-ULTIMATE`.
- **Linux:** run `./build.sh --check`, then `./build.sh` to build deb and AppImage packages. Not yet tested.

Prerequisites, configuration, and troubleshooting: [docs/BUILD_GUIDE.md](docs/BUILD_GUIDE.md).

## Switched off in this build

Auto-update, the news feed, the invite gate, the Discord invite button, the website link, and the support e-mail are disabled. They pointed at the upstream project or need your own infrastructure. Enable them with your own values as described in the build guide.

## Layout

- `src/` React and TypeScript interface; `src-tauri/src/` Rust backend.
- `client-mod/`, `client-mod-26/`, and `client-mod-26.4/` Fabric HUD mod sources, and `src-tauri/resources/*.jar` prebuilt copies. **These still carry Viento branding and must be rebuilt.**
- `docs/` technical audit, feature status, and build guide.

## Privacy and security

No telemetry and no project servers. Refresh tokens are encrypted on your machine with Windows DPAPI. See [PRIVACY.md](PRIVACY.md) and [SECURITY.md](SECURITY.md).

## License

MIT. See [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md).

NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT. Minecraft is a trademark of Mojang AB.
\n\n## LOW CLIENT visual identity\nThe launcher interface uses the LOW CLIENT black-and-gold visual identity, the supplied brand mark, a full navigation sidebar, and a redesigned home dashboard. Existing game, profile, account, mod, and settings logic is retained while the presentation layer is refreshed.\n

## Fabric HUD portability work

The Java-only shared HUD foundation is in `hud-core/`. See [docs/FABRIC_HUD_PORTING.md](docs/FABRIC_HUD_PORTING.md) and [docs/HUD_VERSION_MATRIX.md](docs/HUD_VERSION_MATRIX.md) for the honest per-version status. Forge and NeoForge are out of scope. The shared Java core is used by the 1.21.4, 26.3, and 26.4 source adapters. Build artifacts and in-game verification are still required before claiming full compatibility.

## HUD port status

The current work adds a shared Java-only HUD core, a 26.4 Fabric source adapter, and automated build/test instructions. The shared core test suite has been run locally. The Minecraft-specific adapters have **not** been compiled or game-tested in this environment; 26.4 is not yet embedded in the launcher. See [docs/HUD_VERSION_MATRIX.md](docs/HUD_VERSION_MATRIX.md) and [docs/HUD_BUILD_AND_TEST.md](docs/HUD_BUILD_AND_TEST.md) before treating any version as supported.

# LOW CLIENT v42 — FPS Engine reliability update

- Fixed the Rust release output path so the Windows helper is placed where the installer packaging configuration expects it.
- Added a Java process-name check before native process tuning; unrelated processes are rejected.
- Changed the launcher-to-Rust call to asynchronous execution with a timeout and the existing Node fallback.
- Kept the optimization process-scoped: no global power plan, registry, service, or system-wide settings are changed.

## Validation

- `node --check launcher/scripts/build-rust.mjs` passes.
- Full TypeScript and Rust compilation still needs to run on a Windows build runner with Node dependencies and the stable Rust/MSVC toolchain installed.
- No FPS increase is claimed until repeatable in-game benchmark runs are recorded.

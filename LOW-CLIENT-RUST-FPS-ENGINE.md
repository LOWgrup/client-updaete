# LOW CLIENT Rust FPS Engine

The launcher now includes a small Windows Rust sidecar called `low-fps-engine`.
When FPS Boost is enabled and Minecraft starts, the launcher asks the sidecar to
set only the Minecraft process to Windows `ABOVE_NORMAL` priority and, on supported
Windows versions, disable EcoQoS execution-speed throttling for that process. It does
not change global power plans, registry values, services, or other applications. This
may use more power while Minecraft is running.

## Build

The GitHub Actions release workflow installs the stable Rust toolchain and builds
`launcher/native/low-fps-engine` for `x86_64-pc-windows-msvc` before packaging it
inside the installer as `low-fps-engine.exe`.

For a local Windows release build, install the Rust stable toolchain with the
MSVC target, then run `npm run dist` from `launcher`. If the helper is unavailable
in a development run, the launcher uses its existing Node.js priority fallback.

## Scope

Rust is used for native Windows process control, not as a claim of guaranteed FPS
increase. Actual frame-rate gains depend on the PC, Java version, Minecraft
version, mods, and bottlenecks. The existing Java flags and Minecraft settings
remain responsible for the other FPS Boost behavior.

## v42 reliability fixes

- The Cargo build now uses the Windows host target so the executable is emitted at
  `native/low-fps-engine/target/release/low-fps-engine.exe`, matching the path that
  electron-builder packages. The previous explicit target argument could put the
  executable in a triple-specific subfolder and make packaging fail.
- Before changing priority, the native helper verifies that the target executable is
  `java.exe` or `javaw.exe`; it refuses unrelated process IDs.
- The launcher starts the helper asynchronously with a five-second timeout, so a
  slow or missing native helper does not block the launcher's main thread. It falls
  back to Node's per-process priority API if native tuning fails.

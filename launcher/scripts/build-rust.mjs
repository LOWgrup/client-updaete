import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = join(root, 'native', 'low-fps-engine', 'Cargo.toml');
const targetDir = join(root, 'native', 'low-fps-engine', 'target');
const binary = join(targetDir, 'release', 'low-fps-engine.exe');
const required = process.env.LOW_FPS_ENGINE_REQUIRED === '1';

if (process.platform !== 'win32') {
  const message = 'Rust FPS helper is a Windows-only sidecar; skipping on this platform.';
  if (required) throw new Error(message);
  console.log(`[LOW FPS] ${message}`);
  process.exit(0);
}

if (existsSync(binary)) {
  console.log('[LOW FPS] Rust engine already built.');
  process.exit(0);
}

// Do not pass --target here: on Windows Cargo's default host target writes to
// target/release, which is also the exact path packaged by electron-builder.
const result = spawnSync('cargo', ['build', '--manifest-path', manifest, '--release'], {
  stdio: 'inherit',
  windowsHide: true,
});
if (result.error || result.status !== 0 || !existsSync(binary)) {
  const message = result.error?.message ?? `cargo exited with ${result.status}`;
  if (required) throw new Error(`LOW FPS Rust engine build failed: ${message}`);
  console.warn(`[LOW FPS] Rust engine not built (${message}); launcher will use its TypeScript fallback.`);
}

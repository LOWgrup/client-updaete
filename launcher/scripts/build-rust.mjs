import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = join(root, 'native', 'low-fps-engine', 'Cargo.toml');
const binary = join(root, 'native', 'low-fps-engine', 'target', 'release', 'low-fps-engine.exe');
const required = process.env.LOW_FPS_ENGINE_REQUIRED === '1';

if (existsSync(binary)) {
  console.log('[LOW FPS] Rust engine already built.');
  process.exit(0);
}
const result = spawnSync('cargo', ['build', '--manifest-path', manifest, '--release', '--target', 'x86_64-pc-windows-msvc'], { stdio: 'inherit', shell: process.platform === 'win32' });
if (result.error || result.status !== 0 || !existsSync(binary)) {
  const message = result.error?.message ?? `cargo exited with ${result.status}`;
  if (required) throw new Error(`LOW FPS Rust engine build failed: ${message}`);
  console.warn(`[LOW FPS] Rust engine not built (${message}); launcher will use its TypeScript fallback.`);
}

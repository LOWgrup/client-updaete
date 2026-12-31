// Rust sidecar for safe, per-game process tuning. The existing Node fallback keeps dev builds usable.
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import { join } from 'node:path';

export function tuneMinecraftProcess(pid: number): void {
  if (!Number.isInteger(pid) || pid <= 0) return;
  const binary = process.resourcesPath
    ? join(process.resourcesPath, 'low-fps-engine.exe')
    : join(__dirname, '..', '..', 'native', 'low-fps-engine', 'target', 'release', 'low-fps-engine.exe');

  if (process.platform === 'win32' && existsSync(binary)) {
    const result = spawnSync(binary, ['tune', String(pid)], { windowsHide: true, encoding: 'utf8', timeout: 5000 });
    if (result.status === 0) return;
    console.warn('[LOW FPS Rust Engine]', result.stderr?.trim() || result.error?.message || `exit ${result.status}`);
  }

  // Safe fallback for development or when the optional native helper is unavailable.
  try {
    os.setPriority(pid, os.constants.priority.PRIORITY_ABOVE_NORMAL);
  } catch (error) {
    console.warn('[LOW FPS] Process priority could not be changed:', error);
  }
}

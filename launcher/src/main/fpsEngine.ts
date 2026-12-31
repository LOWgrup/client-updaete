// Rust sidecar for safe, per-game process tuning. The Node fallback keeps dev builds usable.
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import os from 'node:os';
import { join } from 'node:path';

function fallbackPriority(pid: number): void {
  try {
    os.setPriority(pid, os.constants.priority.PRIORITY_ABOVE_NORMAL);
  } catch (error) {
    console.warn('[LOW FPS] Process priority could not be changed:', error);
  }
}

export async function tuneMinecraftProcess(pid: number): Promise<void> {
  if (!Number.isInteger(pid) || pid <= 0) return;
  const binary = process.resourcesPath
    ? join(process.resourcesPath, 'low-fps-engine.exe')
    : join(__dirname, '..', '..', 'native', 'low-fps-engine', 'target', 'release', 'low-fps-engine.exe');

  if (process.platform !== 'win32' || !existsSync(binary)) {
    fallbackPriority(pid);
    return;
  }

  await new Promise<void>((resolve) => {
    let settled = false;
    let stderr = '';
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const finish = (success: boolean, reason?: string) => {
      if (settled) return;
      settled = true;
      if (timeout) clearTimeout(timeout);
      if (!success) {
        console.warn('[LOW FPS Rust Engine]', reason || 'Native tuning failed; using Node fallback.');
        fallbackPriority(pid);
      }
      resolve();
    };
    const helper = spawn(binary, ['tune', String(pid)], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
    helper.stderr?.on('data', (chunk: Buffer) => { stderr += chunk.toString().slice(0, 2000); });
    helper.once('error', (error) => finish(false, error.message));
    helper.once('close', (code) => finish(code === 0, stderr.trim() || `exit ${code}`));
    timeout = setTimeout(() => {
      helper.kill();
      finish(false, 'helper timed out after 5 seconds');
    }, 5000);
  });
}

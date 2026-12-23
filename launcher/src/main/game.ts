// "Spielen"-Knopf: installieren, ezclient-Mods aktualisieren, Minecraft starten und überwachen.
import { app, dialog, type BrowserWindow } from 'electron';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { mkdir as mkdirAsync, writeFile as writeFileAsync } from 'node:fs/promises';
import type { ChildProcess } from 'node:child_process';
import os from 'node:os';
import { createInterface } from 'node:readline';
import { join } from 'node:path';
import { LocalizedError, minecraftLang, translate } from '../shared/i18n';
import { COSMETICS_MAINTENANCE } from '../shared/flags';
import type { CosmeticModStatus, GameState, GameVersion, Progress } from '../shared/types';
import { installVersion } from '../core/install';
import { applyFpsBoost, ezclientJava, ezclientVersions, instanceDir, openInstance, ownModCurrent, restoreFpsBoost, writeDefaultOptions } from '../core/instances';
import { launchGame } from '../core/launch';
import { scanModConflicts } from '../core/modDiagnostics';
import { listGameVersions } from '../core/versions';
import { recordSession, systemSample } from './sessions';
import { LAUNCHER_VERSION } from '../core/http';
import type { GameProfile, Loader } from '../shared/types';
import { presenceLauncher, presencePlaying } from './discord';
import { launchAccount, selectedAccount } from './accounts';
import { applyRandomCape, cosmeticsSession } from './cosmetics';
import { findProfile } from './profiles';
import { apiUrl, CLIENT_MODS_DIR, DATA_DIR, getAccountsFile, getSettings } from './store';

/** Wie lange der Launcher nach dem Start von Minecraft sichtbar bleibt, bevor er sich schließt (Modus „hide“). */
const LAUNCHER_CLOSE_DELAY_MS = 3000;

let versionsCache: GameVersion[] | null = null;
let child: ChildProcess | null = null;
/**
 * FPS Boost (launcherseitig): G1-GC mit kurzen Pausen, weniger Ruckler durch Speicher-Aufräumen.
 * Nur Flags, die in Java 8 bis 21 gleich funktionieren.
 */
const FPS_BOOST_JVM = [
  '-XX:+UnlockExperimentalVMOptions',
  '-XX:+UseG1GC',
  '-XX:+ParallelRefProcEnabled',
  '-XX:MaxGCPauseMillis=50',
  '-XX:+DisableExplicitGC',
  '-XX:+PerfDisableSharedMem',
  '-XX:G1NewSizePercent=30',
  '-XX:G1MaxNewSizePercent=40',
  '-XX:G1HeapRegionSize=8M',
  '-XX:G1ReservePercent=20',
  '-XX:G1HeapWastePercent=5',
  '-XX:G1MixedGCCountTarget=4',
  '-XX:InitiatingHeapOccupancyPercent=15',
  '-XX:G1MixedGCLiveThresholdPercent=90',
  '-XX:G1RSetUpdatingPauseTimePercent=5',
  '-XX:SurvivorRatio=32',
  '-XX:MaxTenuringThreshold=1',
  '-Dfile.encoding=UTF-8',
];

/** Start des laufenden Spiels (für Sitzungen und das Performance-Widget). */
let runningSince: number | null = null;

export function gameStartedAt(): number | null {
  return runningSince;
}
let starting = false;
let killedByUser = false;
let state: GameState = { running: false };
/** Profil, das gerade startet oder läuft – es lässt sich dann nicht bearbeiten oder löschen. */
let busyProfileId: string | null = null;
const lastLines: string[] = [];
const LATEST_CRASH_REPORT = join(DATA_DIR, 'crash-reports', 'latest.json');
let latestCrashReport: string | null = (() => {
  try {
    const saved = JSON.parse(readFileSync(LATEST_CRASH_REPORT, 'utf8')) as { file?: unknown };
    return typeof saved.file === 'string' && existsSync(saved.file) ? saved.file : null;
  } catch {
    return null;
  }
})();

export function latestCrashReportFile(): string | null {
  return latestCrashReport;
}

async function saveCrashReport(profile: GameProfile, exitCode: number | null): Promise<string | null> {
  try {
    const dir = join(DATA_DIR, 'crash-reports');
    await mkdirAsync(dir, { recursive: true });
    const createdAt = new Date();
    const file = join(dir, `crash-${createdAt.toISOString().replace(/[:.]/g, '-')}.json`);
    const report = {
      format: 'lowclient-crash-report-v1',
      createdAt: createdAt.toISOString(),
      launcherVersion: LAUNCHER_VERSION,
      minecraftVersion: profile.versionId,
      profileName: profile.name,
      exitCode,
      platform: process.platform,
      osRelease: os.release(),
      architecture: process.arch,
      nodeVersion: process.versions.node,
      logs: lastLines.slice(-300),
    };
    await writeFileAsync(file, JSON.stringify(report, null, 2), 'utf8');
    writeFileSync(LATEST_CRASH_REPORT, JSON.stringify({ file, createdAt: createdAt.toISOString() }, null, 2), 'utf8');
    latestCrashReport = file;
    return file;
  } catch (error) {
    console.warn('[LOW CLIENT] Could not save crash report:', error);
    return null;
  }
}

export function profileBusy(id: string): boolean {
  return busyProfileId === id;
}

export async function getVersions(): Promise<GameVersion[]> {
  versionsCache ??= await listGameVersions(DATA_DIR, await ezclientVersions(CLIENT_MODS_DIR));
  return versionsCache;
}

export async function versionInfo(id: string): Promise<GameVersion> {
  const v = (await getVersions()).find((x) => x.id === id);
  if (!v) throw new LocalizedError('error.unknownVersion', { version: id });
  return v;
}

/** Mod-Loader eines Profils: der gespeicherte (z. B. Quilt), sonst aus der Version abgeleitet. */
export async function profileLoader(profile: GameProfile): Promise<Loader | null> {
  return profile.loader ?? (await versionInfo(profile.versionId)).loader;
}

export function gameState(): GameState {
  return state;
}

/** Läuft gerade ein Spiel? Dann bleibt der Launcher-Prozess am Leben, auch wenn das Fenster zu ist. */
export function gameRunning(): boolean {
  return child !== null;
}

export function killGame(): void {
  if (!child) return;
  killedByUser = true;
  child.kill();
}

export async function play(
  profileId: string,
  win: BrowserWindow,
  server: string | null = null,
  benchmark?: { file: string; durationMs: number },
): Promise<void> {
  if (child || starting) throw new LocalizedError('error.alreadyRunning');
  const profile = findProfile(profileId);
  starting = true;
  busyProfileId = profile.id;
  const send = (channel: string, payload: unknown) => {
    if (!win.isDestroyed()) win.webContents.send(channel, payload);
  };
  const progress = (p: Progress | null) => send('progress', p);
  const log = (line: string) => {
    lastLines.push(line);
    if (lastLines.length > 300) lastLines.shift();
    send('game-log', line);
  };

  try {
    const version = profile.versionId;
    const info = await versionInfo(version);
    const account = await launchAccount();
    // Zufällige Pelerin: vor dem Start eine neue aus allen eigenen Pelerinen anziehen
    if (!COSMETICS_MAINTENANCE && getSettings().randomCape) {
      await applyRandomCape().catch((e) => log(`[LOW CLIENT] Random cape not changed: ${(e as Error).message}`));
    }
    const minJava = info.ezclient ? await ezclientJava(CLIENT_MODS_DIR, version) : 0;
    const loader = await profileLoader(profile);
    const install = await installVersion(DATA_DIR, version, loader, progress, minJava);

    progress({ stage: 'stage.mods', done: 0, total: 1 });
    const instance = await openInstance(DATA_DIR, profile.id, version, loader);
    await instance.syncPack(CLIENT_MODS_DIR, log, getSettings().fpsBoost);

    // Final pre-launch check: only definitive metadata conflicts block startup.
    // Warnings (unknown metadata / unsupported formats) remain visible in the Mods diagnostics page.
    const modDiagnostics = loader ? await scanModConflicts(instance.folder('mod'), loader) : [];
    const blockers = modDiagnostics.filter((item) => item.severity === 'error');
    if (blockers.length > 0) {
      const details = blockers.slice(0, 6).map((item) => `• ${item.title} — ${item.detail}`).join('\n');
      const more = blockers.length > 6 ? `\n…and ${blockers.length - 6} more issue(s).` : '';
      throw new LocalizedError('launch.modCheckFailed', { count: blockers.length, details: `${details}${more}` });
    }

    progress({ stage: 'stage.starting', done: 1, total: 1 });
    const settings = getSettings();
    const gameDir = instanceDir(DATA_DIR, profile.id);
    if (settings.fpsBoost) {
      await applyFpsBoost(gameDir, version).catch((e) => log(`[LOW CLIENT] FPS boost not applied: ${(e as Error).message}`));
    } else {
      await restoreFpsBoost(gameDir).catch((e) => log(`[LOW CLIENT] FPS settings could not be restored: ${(e as Error).message}`));
    }
    await writeDefaultOptions(gameDir, minecraftLang(settings.language, info.releaseTime));
    // Damit man auch im Spiel Cosmetics anziehen kann – ohne dass die Mod den Minecraft-Token weitergeben muss.
    // Ist der Cosmetics-Server gerade nicht erreichbar, startet das Spiel trotzdem.
    const selected = selectedAccount();
    const cosmetics = !COSMETICS_MAINTENANCE && selected?.type === 'microsoft' && apiUrl() ? await cosmeticsSession(selected).catch(() => null) : null;
    lastLines.length = 0;
    child = await launchGame({
      install,
      gameDir,
      account,
      clientId: getAccountsFile().clientId,
      memoryMb: profile.memoryMb ?? settings.memoryMb,
      systemProperties: {
        ...(!COSMETICS_MAINTENANCE ? { 'ezclient.api': apiUrl() } : {}),
        ...(cosmetics ? { 'ezclient.session': cosmetics } : {}),
        ...(benchmark ? { 'lowclient.benchmark.file': benchmark.file, 'lowclient.benchmark.durationMs': String(benchmark.durationMs) } : {}),
      },
      joinServer: server,
      jvmArgs: settings.fpsBoost ? FPS_BOOST_JVM : undefined,
      fixedHeap: settings.fpsBoost,
    });
    // FPS Boost: das Spiel bekommt etwas mehr CPU-Vorrang als andere Programme
    if (settings.fpsBoost && child.pid) {
      try {
        os.setPriority(child.pid, os.constants.priority.PRIORITY_ABOVE_NORMAL);
      } catch {
        // ohne Rechte egal
      }
    }
  } finally {
    starting = false;
    progress(null);
    if (!child) busyProfileId = null;
  }

  const proc = child;
  for (const stream of [proc.stdout, proc.stderr]) {
    if (stream) createInterface({ input: stream }).on('line', log);
  }

  runningSince = Date.now();
  presencePlaying(profile.name, profile.versionId, runningSince);
  state = { running: true, version: profile.versionId };
  send('game-state', state);
  // Modus „hide“: der Launcher bleibt 3 Sekunden sichtbar und schließt sich dann. Minecraft läuft weiter.
  if (getSettings().launcherBehavior === 'hide') {
    setTimeout(() => {
      // Nur schließen, wenn das Spiel noch läuft. Ist es schon beendet, zeigt der Launcher das Ergebnis.
      if (child === proc && !win.isDestroyed()) win.close();
    }, LAUNCHER_CLOSE_DELAY_MS);
  }

  killedByUser = false;
  const finished = async (code: number | null, crashed: boolean) => {
    if (child !== proc) return;
    child = null;
    busyProfileId = null;
    if (runningSince !== null) {
      recordSession(profile.id, runningSince, Date.now());
      runningSince = null;
    }
    const crashReportPath = crashed ? await saveCrashReport(profile, code) : null;
    presenceLauncher();
    state = { running: false, exitCode: code, crashed, lastLines: crashed ? lastLines.slice(-60) : [], crashReportPath };
    if (!win.isDestroyed()) {
      win.show();
      send('game-state', state);
      return;
    }
    // The launcher may have been hidden/closed. The local report is saved before the dialog appears.
    if (crashed) dialog.showErrorBox(translate(getSettings().language, 'home.crashTitle'), `${lastLines.slice(-30).join('\n')}\n\n${crashReportPath ?? 'Crash report could not be saved.'}`);
    app.quit();
  };
  // Java may fail before emitting exit; handle both end paths exactly once.
  proc.on('error', (e) => {
    log(`[LOW CLIENT] Could not start Java: ${e.message}`);
    void finished(null, true);
  });
  proc.on('exit', (code) => void finished(code, code !== 0 && code !== null && !killedByUser));
}

/** Kozmetik braucht die LOW-CLIENT-Mod im Spielordner des Profils. Hier steht, ob sie dort schon aktuell ist. */
export async function cosmeticModStatus(profileId: string): Promise<CosmeticModStatus> {
  const profile = findProfile(profileId);
  const info = await versionInfo(profile.versionId);
  return {
    profileName: profile.name,
    versionId: profile.versionId,
    supported: info.ezclient,
    installed: info.ezclient && (await ownModCurrent(DATA_DIR, profile.id, CLIENT_MODS_DIR, profile.versionId)),
    running: profileBusy(profile.id),
  };
}

/**
 * Installiert die LOW-CLIENT-Mod und die Standardmods in das Profil. Läuft für genau dieses Profil gerade
 * Minecraft, wird es vorher beendet: eine Mod lässt sich im laufenden Spiel nicht austauschen.
 */
export async function prepareCosmeticMod(profileId: string): Promise<void> {
  const profile = findProfile(profileId);
  const info = await versionInfo(profile.versionId);
  if (!info.ezclient) throw new LocalizedError('cosmetics.modUnsupported', { version: profile.versionId });
  if (profileBusy(profile.id)) {
    if (!child) throw new LocalizedError('cosmetics.gameStarting');
    killGame();
    const deadline = Date.now() + 20_000;
    while (profileBusy(profile.id) && Date.now() < deadline) await new Promise((resolve) => setTimeout(resolve, 250));
    if (profileBusy(profile.id)) throw new LocalizedError('cosmetics.gameStillRunning');
  }
  await openInstance(DATA_DIR, profile.id, profile.versionId, info.loader).syncPack(
    CLIENT_MODS_DIR,
    (line) => console.warn(line),
    getSettings().fpsBoost,
  );
}

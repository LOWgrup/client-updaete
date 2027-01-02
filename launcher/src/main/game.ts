// "Spielen"-Knopf: installieren, ezclient-Mods aktualisieren, Minecraft starten und überwachen.
import { perksOf } from '../shared/shop';
import { app, dialog, type BrowserWindow } from 'electron';
import type { ChildProcess } from 'node:child_process';
import { createInterface } from 'node:readline';
import { LocalizedError, minecraftLang, translate } from '../shared/i18n';
import type { CosmeticModStatus, GameState, GameVersion, Progress } from '../shared/types';
import { installVersion } from '../core/install';
import { applyFpsBoost, ezclientJava, ezclientVersions, instanceDir, openInstance, ownModCurrent, restoreFpsBoost, writeDefaultOptions } from '../core/instances';
import { launchGame } from '../core/launch';
import { listGameVersions } from '../core/versions';
import { recordSession, systemSample } from './sessions';
import type { GameProfile, Loader } from '../shared/types';
import { presenceLauncher, presencePlaying } from './discord';
import { launchAccount, selectedAccount } from './accounts';
import { applyRandomCape, cosmeticsSession, syncLocalCape } from './cosmetics';
import { findProfile } from './profiles';
import { tuneMinecraftProcess } from './fpsEngine';
import { apiUrl, CLIENT_MODS_DIR, DATA_DIR, getAccountsFile, getSettings } from './store';

/** Wie lange der Launcher nach dem Start von Minecraft sichtbar bleibt, bevor er sich schließt (Modus „hide“). */
const LAUNCHER_CLOSE_DELAY_MS = 3000;

let versionsCache: GameVersion[] | null = null;
let child: ChildProcess | null = null;
/**
 * LOW CLIENT JVM stability profile.
 * Keep the collector configuration conservative across the Java 8-21 runtimes
 * used by supported Minecraft versions. Avoid forcing G1 region/tenuring values:
 * those settings can increase collection work on small heaps and older CPUs.
 * These flags target GC-related frame-time spikes, not GPU/render throughput.
 */
const FPS_BOOST_JVM = [
  '-XX:+UseG1GC',
  '-XX:+ParallelRefProcEnabled',
  '-XX:MaxGCPauseMillis=100',
  '-XX:+DisableExplicitGC',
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

export async function play(profileId: string, win: BrowserWindow, server: string | null = null): Promise<void> {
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
    if (getSettings().randomCape) {
      await applyRandomCape().catch((e) => log(`[LOW CLIENT] Random cape not changed: ${(e as Error).message}`));
    }
    const minJava = info.ezclient ? await ezclientJava(CLIENT_MODS_DIR, version) : 0;
    const loader = await profileLoader(profile);
    const install = await installVersion(DATA_DIR, version, loader, progress, minJava);

    progress({ stage: 'stage.mods', done: 0, total: 1 });
    await openInstance(DATA_DIR, profile.id, version, loader).syncPack(CLIENT_MODS_DIR, log, getSettings().fpsBoost);

    progress({ stage: 'stage.starting', done: 1, total: 1 });
    const settings = getSettings();
    const gameDir = instanceDir(DATA_DIR, profile.id);
    await syncLocalCape(gameDir);
    await writeDefaultOptions(gameDir, minecraftLang(settings.language, info.releaseTime));
    if (settings.fpsBoost) {
      await applyFpsBoost(gameDir, settings.fpsPreset).catch((e) => log(`[LOW CLIENT] FPS boost not applied: ${(e as Error).message}`));
    } else {
      await restoreFpsBoost(gameDir).catch((e) => log(`[LOW CLIENT] Original video settings could not be restored: ${(e as Error).message}`));
    }
    // Damit man auch im Spiel Cosmetics anziehen kann – ohne dass die Mod den Minecraft-Token weitergeben muss.
    // Ist der Cosmetics-Server gerade nicht erreichbar, startet das Spiel trotzdem.
    const selected = selectedAccount();
    const cosmetics = selected?.type === 'microsoft' && apiUrl() ? await cosmeticsSession(selected).catch(() => null) : null;
    lastLines.length = 0;
    child = await launchGame({
      install,
      gameDir,
      account,
      clientId: getAccountsFile().clientId,
      memoryMb: profile.memoryMb ?? settings.memoryMb,
      systemProperties: { 'ezclient.api': apiUrl(), ...(process.env.LOWCLIENT_BENCHMARK_FILE ? { 'lowclient.benchmark.file': process.env.LOWCLIENT_BENCHMARK_FILE, 'lowclient.benchmark.durationMs': process.env.LOWCLIENT_BENCHMARK_DURATION_MS || '60000' } : {}), ...(Date.now() < Date.parse('2027-01-21T00:00:00+03:00') ? { 'lowclient.plan': settings.plan ?? '', 'lowclient.perks': perksOf(settings.plan, settings.owned).join(',') } : {}), ...(cosmetics ? { 'ezclient.session': cosmetics } : {}) },
      joinServer: server,
      jvmArgs: settings.fpsBoost ? FPS_BOOST_JVM : undefined,
      fixedHeap: settings.fpsBoost,
    });
    // LOW FPS Engine (Rust): tunes only the newly launched Minecraft process.
    // It never changes global Windows power, registry, or service settings.
    if (settings.fpsBoost && child.pid) void tuneMinecraftProcess(child.pid);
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
  const finished = (code: number | null, crashed: boolean) => {
    if (child !== proc) return;
    child = null;
    busyProfileId = null;
    if (runningSince !== null) {
      recordSession(profile.id, runningSince, Date.now());
      runningSince = null;
    }
    presenceLauncher();
    state = { running: false, exitCode: code, crashed, lastLines: crashed ? lastLines.slice(-60) : [] };
    if (!win.isDestroyed()) {
      win.show();
      send('game-state', state);
      return;
    }
    // Das Fenster ist schon zu (Modus „Kapat“). Bei einem Absturz zeigt ein Hinweis den Grund, dann beendet sich der Launcher.
    if (crashed) dialog.showErrorBox(translate(getSettings().language, 'home.crashTitle'), lastLines.slice(-30).join('\n'));
    app.quit();
  };
  // Java ließ sich gar nicht starten: dann kommt oft kein "exit" – Launcher trotzdem wieder zeigen
  proc.on('error', (e) => {
    log(`[LOW CLIENT] Could not start Java: ${e.message}`);
    finished(null, true);
  });
  proc.on('exit', (code) => finished(code, code !== 0 && code !== null && !killedByUser));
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

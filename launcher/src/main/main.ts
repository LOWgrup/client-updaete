// Einstiegspunkt des Launchers: Fenster erstellen und die Oberfläche mit dem Kern verbinden.
import { app, BrowserWindow, clipboard, dialog, ipcMain, screen, shell } from 'electron';
import type { UpdateChoice, UpdatePrompt } from '../shared/types';
import { autoUpdater } from 'electron-updater';
import { mkdir, readFile, stat } from 'node:fs/promises';
import { playerStats, systemSample } from './sessions';
import { createBenchmark, latestBenchmark } from './benchmark';
import { backupSuggestedName, createProfileBackup, restoreProfileBackup } from './profileBackups';
import { scanModConflicts } from '../core/modDiagnostics';
import { releases } from './releases';
import { applySkin, listSkins, lookupSkin, removeSkin, saveSkin } from './skins';
import { presenceLauncher } from './discord';
import os from 'node:os';
import { join } from 'node:path';
import { LocalizedError, translate } from '../shared/i18n';
import { COSMETICS_MAINTENANCE } from '../shared/flags';
import type { CapeChoice, CosmeticSlot, ImportWhat, ProfileInput, ProfilePatch, ProjectType, SearchParams, Settings } from '../shared/types';
import { LAUNCHER_VERSION } from '../core/http';
import { instanceDir, openInstance } from '../core/instances';
import { describeFolder, findSources, importFrom } from '../core/launcherImport';
import { search, shadersSupported } from '../core/modrinth';
import { accountsState, addOffline, cancelMicrosoftLogin, loginMicrosoft, removeAccount, selectAccount } from './accounts';
import {
  chooseCape,
  cosmeticModel,
  cosmeticsState,
  enableRandomCape,
  equip,
  news,
  officialCapesState,
  removeCustomCape,
  uploadCape,
} from './cosmetics';
import { runDevTest } from './devtest';
import { cosmeticModStatus, profileLoader, gameRunning, gameStartedAt, gameState, getVersions, killGame, play, prepareCosmeticMod, profileBusy, versionInfo, latestCrashReportFile } from './game';
import { panoramaImages } from './panorama';
import {
  createProfile,
  deleteProfile,
  duplicateProfile,
  ensureDefaultProfile,
  findProfile,
  profileFolder,
  profilesState,
  setActiveProfile,
  updateProfile,
} from './profiles';
import { scanPc } from './pcscan';
import { releaseNotesText, runStartupUpdate } from './updater';
import { serverList } from './servers';
import { currentSkin } from './skin';
import { DATA_DIR, DEFAULT_API_URL, DEV_MODE, getSettings, saveSettings } from './store';

let win: BrowserWindow | null = null;
/** Solange das Update-Fenster vor dem Start offen ist, darf das Schließen die App nicht beenden. */
let booting = true;

function createWindow(): void {
  // Pencere ekrana göre: büyük ekranda daha geniş ve %10 daha büyük, küçük ekranda ekrana sığar.
  const area = screen.getPrimaryDisplay().workAreaSize;
  // Große Bildschirme bekommen ein größeres Fenster und größere Schrift, damit nichts gedrängt wirkt.
  const big = area.width >= 1900 && area.height >= 1000;
  const mid = area.width >= 1600 && area.height >= 900;
  const width = big ? Math.min(1680, area.width - 16) : mid ? Math.min(1520, area.width - 16) : Math.min(1440, area.width);
  const height = big ? Math.min(1000, area.height - 40) : mid ? Math.min(940, area.height - 40) : Math.min(880, area.height);
  const zoomFactor = big ? 1.2 : mid ? 1.1 : width >= 1380 && height >= 820 ? 1.1 : 1;
  win = new BrowserWindow({
    width,
    height,
    minWidth: Math.min(1100, area.width),
    minHeight: Math.min(680, area.height),
    frame: false,
    show: false,
    backgroundColor: '#05080f',
    title: 'LOW CLIENT',
    icon: join(__dirname, '..', 'renderer', 'assets', 'icon.png'),
    webPreferences: {
      preload: join(__dirname, '..', 'preload', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      zoomFactor,
    },
  });
  win.once('ready-to-show', () => win?.show());
  // Links (z. B. zu Modrinth) im normalen Browser öffnen, nicht im Launcher
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) void shell.openExternal(url);
    return { action: 'deny' };
  });
  if (DEV_MODE && process.env.EZCLIENT_SCREENSHOTS) void runDevTest(win, process.env.EZCLIENT_SCREENSHOTS);
  void win.loadFile(join(__dirname, '..', 'renderer', 'index.html'));
}

function mainWindow(): BrowserWindow {
  if (!win) throw new Error('Kein Fenster');
  return win;
}

/** ipcMain.handle mit verständlichen Fehlermeldungen (in der eingestellten Sprache) für die Oberfläche. */
function handle<A extends unknown[]>(channel: string, fn: (...args: A) => unknown): void {
  ipcMain.handle(channel, async (_event, ...args) => {
    try {
      return await fn(...(args as A));
    } catch (e) {
      if (e instanceof LocalizedError) throw new Error(translate(getSettings().language, e.key, e.params));
      throw new Error((e as Error).message);
    }
  });
}

const IMAGE_TYPES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  bmp: 'image/bmp',
};

/** Bild für ein eigenes Cape auswählen; die Oberfläche bekommt es als data:-URL und baut daraus das Cape. */
async function pickImage(): Promise<string | null> {
  // automatischer Test: festes Bild statt Dateidialog
  const testFile = DEV_MODE ? process.env.EZCLIENT_TEST_CAPE : undefined;
  const result = testFile
    ? { canceled: false, filePaths: [testFile] }
    : await dialog.showOpenDialog(mainWindow(), {
        properties: ['openFile'],
        filters: [{ name: translate(getSettings().language, 'cosmetics.images'), extensions: Object.keys(IMAGE_TYPES) }],
      });
  const file = result.filePaths[0];
  if (result.canceled || !file) return null;
  const type = IMAGE_TYPES[file.split('.').pop()?.toLowerCase() ?? ''];
  if (!type) throw new LocalizedError('cosmetics.imageError');
  if ((await stat(file)).size > 15 * 1024 * 1024) throw new LocalizedError('cosmetics.imageTooBig');
  return `data:${type};base64,${(await readFile(file)).toString('base64')}`;
}

/** Im Wartungsmodus spricht der Launcher gar nicht erst mit dem Kosmetik-Server. */
function assertCosmeticsOpen(): void {
  if (COSMETICS_MAINTENANCE) throw new LocalizedError('cosmetics.maintenanceText');
}

/** Wie handle(), aber alle Kosmetik-Aktionen sind im Wartungsmodus gesperrt. */
function handleCosmetics<A extends unknown[]>(channel: string, fn: (...args: A) => unknown): void {
  handle(channel, (...args: A) => {
    assertCosmeticsOpen();
    return fn(...args);
  });
}

/** Ein Profil darf nicht geändert oder gelöscht werden, während sein Spiel läuft. */
function assertNotBusy(id: string): void {
  if (profileBusy(id)) throw new LocalizedError('profiles.busy');
}

/** Der Spielordner eines Profils, mit der Mod-Logik für dessen Minecraft-Version. */
async function instanceFor(profileId: string) {
  const profile = findProfile(profileId);
  return openInstance(DATA_DIR, profile.id, profile.versionId, await profileLoader(profile));
}

// LOW CLIENT updater: GitHub Releases (LOWgrup/client-updaete) + electron-updater.
const UPDATE_INTERVAL = 30 * 60 * 1000;
let updateBusy = false;

const RELEASES_URL = 'https://github.com/LOWgrup/client-updaete/releases';
let pendingUpdateAnswer: ((choice: UpdateChoice) => void) | null = null;

/** Zeigt das Update-Fenster in der Oberfläche und wartet auf die Antwort (nach 10 Min. wie „Später“). */
function askUpdate(prompt: UpdatePrompt): Promise<UpdateChoice> {
  return new Promise<UpdateChoice>((resolve) => {
    pendingUpdateAnswer = resolve;
    setTimeout(() => resolve('later'), 10 * 60 * 1000);
    mainWindow().webContents.send('update-prompt', prompt);
  });
}

async function checkForUpdates(): Promise<void> {
  if (DEV_MODE || !app.isPackaged || updateBusy) return;
  updateBusy = true;
  try {
    const result = await autoUpdater.checkForUpdates();
    if (!result?.isUpdateAvailable) return;
    // Automatische Updates: still im Hintergrund laden, installiert wird beim Beenden (nie mitten im Spiel).
    if (getSettings().autoUpdate) {
      autoUpdater.autoInstallOnAppQuit = true;
      await autoUpdater.downloadUpdate();
      return;
    }
    // Ohne sichtbares Fenster (geschlossen oder im Hintergrund) wird nicht gefragt.
    // Wird das Fenster später wieder geöffnet, prüft der Launcher erneut.
    if (!win || win.isDestroyed() || !win.isVisible()) return;
    const version = result.updateInfo.version;
    const notes = releaseNotesText(result.updateInfo.releaseNotes);
    const choice = await askUpdate({ kind: 'available', version, notes });
    if (choice === 'notes') {
      void shell.openExternal(RELEASES_URL);
      return;
    }
    if (choice !== 'update') return;
    await autoUpdater.downloadUpdate();
    const install = await askUpdate({ kind: 'ready', version, notes: '' });
    if (install === 'update') autoUpdater.quitAndInstall();
  } catch (error) {
    console.warn('[LOW updater]', error);
    // İnternet/GitHub hatası launcher'ın normal açılışını engellemez.
  } finally {
    updateBusy = false;
  }
}

function registerIpc(): void {
  handle('app-info', () => ({ version: LAUNCHER_VERSION, dataDir: DATA_DIR, dev: DEV_MODE, defaultApiUrl: DEFAULT_API_URL }));
  handle('versions', () => getVersions());
  handle('settings:get', () => getSettings());
  handle('settings:save', (patch: Partial<Settings>) => saveSettings(patch));
  handle('system-memory', () => Math.floor(os.totalmem() / 1024 / 1024));

  handle('pc-scan', (profileId: string) => scanPc(profileId));
  handle('import:sources', () => findSources());
  handle('import:pick-folder', async () => {
    const result = await dialog.showOpenDialog(mainWindow(), { properties: ['openDirectory'] });
    if (result.canceled || !result.filePaths[0]) return null;
    const dir = result.filePaths[0];
    // Wurde die Instanz-Hauptmappe gewählt, liegt der Spielordner oft eine Ebene tiefer
    for (const sub of ['', 'minecraft', '.minecraft']) {
      const d = await describeFolder('custom', dir, join(dir, sub));
      if (d) return d;
    }
    return null;
  });
  handle('import:run', async (profileId: string, dir: string, what: string[]) => {
    assertNotBusy(profileId);
    const allowed = ['options', 'servers', 'mods', 'resourcepacks', 'shaders', 'saves'];
    const picked = what.filter((w) => allowed.includes(w)) as ImportWhat[];
    const inst = await instanceFor(profileId);
    return importFrom(dir, instanceDir(DATA_DIR, findProfile(profileId).id), inst, picked);
  });

  handle('accounts', () => accountsState());
  handle('accounts:microsoft', () => loginMicrosoft(mainWindow()));
  handle('accounts:cancel-login', () => cancelMicrosoftLogin());
  handle('accounts:offline', (name: string) => addOffline(name));
  handle('accounts:select', (id: string) => selectAccount(id));
  handle('accounts:remove', (id: string) => removeAccount(id));
  handle('skin', () => currentSkin());

  handle('profiles', async () => {
    ensureDefaultProfile(await getVersions(), getSettings().lastVersion);
    return profilesState();
  });
  handle('profiles:create', async (input: ProfileInput) => {
    await versionInfo(input.versionId);
    return createProfile(input);
  });
  handle('profiles:update', async (id: string, patch: ProfilePatch) => {
    assertNotBusy(id);
    if (patch.versionId !== undefined) await versionInfo(patch.versionId);
    return updateProfile(id, patch);
  });
  handle('profiles:duplicate', (id: string, name: string) => duplicateProfile(id, name));
  handle('profiles:delete', async (id: string) => {
    assertNotBusy(id);
    return deleteProfile(id);
  });
  handle('profiles:activate', (id: string) => setActiveProfile(id));
  handle('profiles:backup', async (profileId: string) => {
    assertNotBusy(profileId);
    const profile = findProfile(profileId);
    const result = await dialog.showSaveDialog(mainWindow(), {
      defaultPath: backupSuggestedName(profile),
      filters: [{ name: 'LOW CLIENT profile backup', extensions: ['zip'] }],
    });
    if (result.canceled || !result.filePath) return null;
    await createProfileBackup(profileId, result.filePath);
    return result.filePath;
  });
  handle('profiles:restore', async (profileId: string) => {
    assertNotBusy(profileId);
    const result = await dialog.showOpenDialog(mainWindow(), {
      properties: ['openFile'],
      filters: [{ name: 'LOW CLIENT profile backup', extensions: ['zip'] }],
    });
    if (result.canceled || !result.filePaths[0]) return false;
    await restoreProfileBackup(profileId, result.filePaths[0]);
    return true;
  });

  handle('play', (profileId: string, server?: string) => {
    setActiveProfile(profileId);
    return play(profileId, mainWindow(), server ?? null);
  });
  handle('servers', () => serverList());
  handle('news', () => news());
  handle('stats', () => playerStats());
  handle('benchmark:result', () => latestBenchmark(gameRunning()));
  handle('benchmark:start', async (profileId: string) => {
    if (gameRunning()) throw new LocalizedError('error.alreadyRunning');
    assertNotBusy(profileId);
    const profile = findProfile(profileId);
    const info = await versionInfo(profile.versionId);
    if (!info.ezclient) throw new Error(`FPS Benchmark requires the LOW CLIENT mod for Minecraft ${profile.versionId}.`);
    const benchmark = await createBenchmark(profile.id, profile.name, profile.versionId);
    setActiveProfile(profileId);
    await play(profileId, mainWindow(), null, { file: benchmark.file, durationMs: benchmark.durationSeconds * 1000 });
  });
  handle('releases', () => releases());
  // Skins sind unabhängig von der Kosmetik-Wartung: nicht über handleCosmetics.
  handle('skins:lookup', (name: string) => lookupSkin(name));
  handle('skins:list', () => listSkins());
  handle('skins:save', (name: string) => saveSkin(name));
  handle('skins:remove', (uuid: string) => removeSkin(uuid));
  handle('skins:apply', (uuid: string) => applySkin(uuid));
  handle('perf', () => ({ ...systemSample(), gameRunning: gameRunning(), gameStartedAt: gameStartedAt() }));
  handle('panorama', () => panoramaImages());
  handle('game:state', () => gameState());
  handle('game:kill', () => killGame());
  handle('crash:open-report', async () => {
    const file = latestCrashReportFile();
    if (!file) throw new LocalizedError('error.folderMissing');
    const error = await shell.openPath(file);
    if (error) throw new Error(error);
  });

  handle('mods:search', async (params: SearchParams) => search(params, (await versionInfo(params.gameVersion)).loader));
  handle('mods:installed', async (profileId: string, type: ProjectType) => (await instanceFor(profileId)).list(type));
  handle('mods:diagnose', async (profileId: string) => {
    const profile = findProfile(profileId);
    const instance = await instanceFor(profileId);
    return scanModConflicts(instance.folder('mod'), await profileLoader(profile));
  });
  handle('mods:install', async (profileId: string, projectId: string, type: ProjectType) =>
    (await instanceFor(profileId)).install(type, projectId),
  );
  handle('mods:remove', async (profileId: string, type: ProjectType, file: string) =>
    (await instanceFor(profileId)).remove(type, file),
  );
  handle('mods:toggle', async (profileId: string, type: ProjectType, file: string) =>
    (await instanceFor(profileId)).toggle(type, file),
  );
  handle('mods:import', async (profileId: string, type: ProjectType) => {
    if (type !== 'mod' && type !== 'resourcepack' && type !== 'shader') throw new Error('invalid type');
    const result = await dialog.showOpenDialog(mainWindow(), {
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: translate(getSettings().language, 'mods.importFilter'), extensions: type === 'mod' ? ['jar'] : ['zip'] }],
    });
    if (result.canceled || result.filePaths.length === 0) return 0;
    return (await instanceFor(profileId)).importFiles(type, result.filePaths);
  });
  handle('mods:shaders-supported', async (version: string) => shadersSupported(version, (await versionInfo(version)).loader));

  handleCosmetics('cosmetics', () => cosmeticsState());
  handleCosmetics('cosmetics:model', (id: string) => cosmeticModel(id));
  handleCosmetics('cosmetics:equip', (slot: CosmeticSlot, id: string | null) =>
    slot === 'cape' ? chooseCape(id ? { kind: 'client', id } : { kind: 'none' }) : equip(slot, id),
  );
  handleCosmetics('cosmetics:official', () => officialCapesState());
  handleCosmetics('cosmetics:choose-cape', async (choice: CapeChoice) => {
    const state = await chooseCape(choice);
    saveSettings({ randomCape: false });
    return state;
  });
  handleCosmetics('cosmetics:random', async () => {
    const state = await enableRandomCape();
    saveSettings({ randomCape: true });
    return state;
  });
  handleCosmetics('cosmetics:pick-image', () => pickImage());
  handleCosmetics('cosmetics:upload-cape', (png: Uint8Array) => uploadCape(Buffer.from(png)));
  handleCosmetics('cosmetics:remove-cape', () => removeCustomCape());
  handleCosmetics('cosmetics:mod-status', (profileId: string) => cosmeticModStatus(profileId));
  handleCosmetics('cosmetics:prepare-mod', (profileId: string) => prepareCosmeticMod(profileId));

  handle('open-folder', async (kind: 'data' | 'instance' | 'logs', profileId?: string) => {
    const dir = kind === 'data' ? DATA_DIR : profileFolder(findProfile(profileId ?? '').id);
    await mkdir(dir, { recursive: true });
    const error = await shell.openPath(kind === 'logs' ? join(dir, 'logs') : dir);
    if (error) throw new LocalizedError('error.folderMissing');
  });
  handle('clipboard:write', (text: string) => clipboard.writeText(String(text)));
  handle('open-external', (url: string) => {
    if (!url.startsWith('https://')) throw new LocalizedError('error.unsafeLink');
    return shell.openExternal(url);
  });

  ipcMain.handle('update-answer', (_event, choice: UpdateChoice) => {
    pendingUpdateAnswer?.(choice);
    pendingUpdateAnswer = null;
  });
  ipcMain.on('window', (_event, action: 'minimize' | 'close') => {
    if (action === 'minimize') win?.minimize();
    else win?.close();
  });
}

app.setAppUserModelId('gg.lowclient.launcher');
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win && !win.isDestroyed()) {
      win.show();
      win.focus();
    } else {
      createWindow();
      // Update-Prüfung sofort nachholen, sonst würde die Meldung bis zur nächsten Prüfung (30 Min.) warten.
      setTimeout(() => void checkForUpdates(), 1000);
    }
  });
  void app.whenReady().then(async () => {
    registerIpc();
    // Güncelleme varsa launcher açılmadan ÖNCE kendi penceresinde gösterilir (otomatik güncelleme açıksa sormadan kurulur).
    const installing = await runStartupUpdate();
    if (installing) return;
    booting = false;
    createWindow();
    presenceLauncher();
    autoUpdater.autoDownload = false;
    setInterval(() => void checkForUpdates(), UPDATE_INTERVAL);
  });
  // Fenster zu, aber Spiel läuft noch: Launcher-Prozess bleibt, damit das Spiel und seine Ausgabe weiterlaufen.
  app.on('window-all-closed', () => {
    if (!booting && !gameRunning()) app.quit();
  });
}

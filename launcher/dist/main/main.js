"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// Einstiegspunkt des Launchers: Fenster erstellen und die Oberfläche mit dem Kern verbinden.
const electron_1 = require("electron");
const electron_updater_1 = require("electron-updater");
const promises_1 = require("node:fs/promises");
const sessions_1 = require("./sessions");
const releases_1 = require("./releases");
const skins_1 = require("./skins");
const discord_1 = require("./discord");
const node_os_1 = __importDefault(require("node:os"));
const node_path_1 = require("node:path");
const i18n_1 = require("../shared/i18n");
const flags_1 = require("../shared/flags");
const http_1 = require("../core/http");
const instances_1 = require("../core/instances");
const launcherImport_1 = require("../core/launcherImport");
const modrinth_1 = require("../core/modrinth");
const accounts_1 = require("./accounts");
const cosmetics_1 = require("./cosmetics");
const devtest_1 = require("./devtest");
const game_1 = require("./game");
const panorama_1 = require("./panorama");
const profiles_1 = require("./profiles");
const pcscan_1 = require("./pcscan");
const updater_1 = require("./updater");
const servers_1 = require("./servers");
const skin_1 = require("./skin");
const store_1 = require("./store");
let win = null;
/** Solange das Update-Fenster vor dem Start offen ist, darf das Schließen die App nicht beenden. */
let booting = true;
function createWindow() {
    // Pencere ekrana göre: büyük ekranda daha geniş ve %10 daha büyük, küçük ekranda ekrana sığar.
    const area = electron_1.screen.getPrimaryDisplay().workAreaSize;
    // Große Bildschirme bekommen ein größeres Fenster und größere Schrift, damit nichts gedrängt wirkt.
    const big = area.width >= 1900 && area.height >= 1000;
    const mid = area.width >= 1600 && area.height >= 900;
    const width = big ? Math.min(1680, area.width - 16) : mid ? Math.min(1520, area.width - 16) : Math.min(1440, area.width);
    const height = big ? Math.min(1000, area.height - 40) : mid ? Math.min(940, area.height - 40) : Math.min(880, area.height);
    const zoomFactor = big ? 1.2 : mid ? 1.1 : width >= 1380 && height >= 820 ? 1.1 : 1;
    win = new electron_1.BrowserWindow({
        width,
        height,
        minWidth: Math.min(1100, area.width),
        minHeight: Math.min(680, area.height),
        frame: false,
        show: false,
        backgroundColor: '#05080f',
        title: 'LOW CLIENT',
        icon: (0, node_path_1.join)(__dirname, '..', 'renderer', 'assets', 'icon.png'),
        webPreferences: {
            preload: (0, node_path_1.join)(__dirname, '..', 'preload', 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
            zoomFactor,
        },
    });
    win.once('ready-to-show', () => win?.show());
    // Links (z. B. zu Modrinth) im normalen Browser öffnen, nicht im Launcher
    win.webContents.setWindowOpenHandler(({ url }) => {
        if (url.startsWith('https://'))
            void electron_1.shell.openExternal(url);
        return { action: 'deny' };
    });
    if (store_1.DEV_MODE && process.env.EZCLIENT_SCREENSHOTS)
        void (0, devtest_1.runDevTest)(win, process.env.EZCLIENT_SCREENSHOTS);
    void win.loadFile((0, node_path_1.join)(__dirname, '..', 'renderer', 'index.html'));
}
function mainWindow() {
    if (!win)
        throw new Error('Kein Fenster');
    return win;
}
/** ipcMain.handle mit verständlichen Fehlermeldungen (in der eingestellten Sprache) für die Oberfläche. */
function handle(channel, fn) {
    electron_1.ipcMain.handle(channel, async (_event, ...args) => {
        try {
            return await fn(...args);
        }
        catch (e) {
            if (e instanceof i18n_1.LocalizedError)
                throw new Error((0, i18n_1.translate)((0, store_1.getSettings)().language, e.key, e.params));
            throw new Error(e.message);
        }
    });
}
const IMAGE_TYPES = {
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    webp: 'image/webp',
    gif: 'image/gif',
    bmp: 'image/bmp',
};
/** Bild für ein eigenes Cape auswählen; die Oberfläche bekommt es als data:-URL und baut daraus das Cape. */
async function pickImage() {
    // automatischer Test: festes Bild statt Dateidialog
    const testFile = store_1.DEV_MODE ? process.env.EZCLIENT_TEST_CAPE : undefined;
    const result = testFile
        ? { canceled: false, filePaths: [testFile] }
        : await electron_1.dialog.showOpenDialog(mainWindow(), {
            properties: ['openFile'],
            filters: [{ name: (0, i18n_1.translate)((0, store_1.getSettings)().language, 'cosmetics.images'), extensions: Object.keys(IMAGE_TYPES) }],
        });
    const file = result.filePaths[0];
    if (result.canceled || !file)
        return null;
    const type = IMAGE_TYPES[file.split('.').pop()?.toLowerCase() ?? ''];
    if (!type)
        throw new i18n_1.LocalizedError('cosmetics.imageError');
    if ((await (0, promises_1.stat)(file)).size > 15 * 1024 * 1024)
        throw new i18n_1.LocalizedError('cosmetics.imageTooBig');
    return `data:${type};base64,${(await (0, promises_1.readFile)(file)).toString('base64')}`;
}
/** Im Wartungsmodus spricht der Launcher gar nicht erst mit dem Kosmetik-Server. */
function assertCosmeticsOpen() {
    if (flags_1.COSMETICS_MAINTENANCE)
        throw new i18n_1.LocalizedError('cosmetics.maintenanceText');
}
/** Wie handle(), aber alle Kosmetik-Aktionen sind im Wartungsmodus gesperrt. */
function handleCosmetics(channel, fn) {
    handle(channel, (...args) => {
        assertCosmeticsOpen();
        return fn(...args);
    });
}
/** Ein Profil darf nicht geändert oder gelöscht werden, während sein Spiel läuft. */
function assertNotBusy(id) {
    if ((0, game_1.profileBusy)(id))
        throw new i18n_1.LocalizedError('profiles.busy');
}
/** Der Spielordner eines Profils, mit der Mod-Logik für dessen Minecraft-Version. */
async function instanceFor(profileId) {
    const profile = (0, profiles_1.findProfile)(profileId);
    return (0, instances_1.openInstance)(store_1.DATA_DIR, profile.id, profile.versionId, await (0, game_1.profileLoader)(profile));
}
// LOW CLIENT updater: GitHub Releases (LOWgrup/client-updaete) + electron-updater.
const UPDATE_INTERVAL = 30 * 60 * 1000;
let updateBusy = false;
const RELEASES_URL = 'https://github.com/LOWgrup/client-updaete/releases';
let pendingUpdateAnswer = null;
/** Zeigt das Update-Fenster in der Oberfläche und wartet auf die Antwort (nach 10 Min. wie „Später“). */
function askUpdate(prompt) {
    return new Promise((resolve) => {
        pendingUpdateAnswer = resolve;
        setTimeout(() => resolve('later'), 10 * 60 * 1000);
        mainWindow().webContents.send('update-prompt', prompt);
    });
}
async function checkForUpdates() {
    if (store_1.DEV_MODE || !electron_1.app.isPackaged || updateBusy)
        return;
    updateBusy = true;
    try {
        const result = await electron_updater_1.autoUpdater.checkForUpdates();
        if (!result?.isUpdateAvailable)
            return;
        // Ana pencere içinde güncelleme penceresi gösterme. Arka planda indir, sonraki açılışta
        // başlangıç güncelleyicisi zorunlu akışla kurulum yapsın.
        electron_updater_1.autoUpdater.autoInstallOnAppQuit = true;
        await electron_updater_1.autoUpdater.downloadUpdate();
    }
    catch (error) {
        console.warn('[LOW updater]', error);
        // İnternet/GitHub hatası launcher'ın normal açılışını engellemez.
    }
    finally {
        updateBusy = false;
    }
}
function registerIpc() {
    handle('app-info', () => ({ version: http_1.LAUNCHER_VERSION, dataDir: store_1.DATA_DIR, dev: store_1.DEV_MODE, defaultApiUrl: store_1.DEFAULT_API_URL }));
    handle('versions', () => (0, game_1.getVersions)());
    handle('settings:get', () => (0, store_1.getSettings)());
    handle('settings:save', (patch) => (0, store_1.saveSettings)(patch));
    handle('system-memory', () => Math.floor(node_os_1.default.totalmem() / 1024 / 1024));
    handle('pc-scan', (profileId) => (0, pcscan_1.scanPc)(profileId));
    handle('import:sources', () => (0, launcherImport_1.findSources)());
    handle('import:pick-folder', async () => {
        const result = await electron_1.dialog.showOpenDialog(mainWindow(), { properties: ['openDirectory'] });
        if (result.canceled || !result.filePaths[0])
            return null;
        const dir = result.filePaths[0];
        // Wurde die Instanz-Hauptmappe gewählt, liegt der Spielordner oft eine Ebene tiefer
        for (const sub of ['', 'minecraft', '.minecraft']) {
            const d = await (0, launcherImport_1.describeFolder)('custom', dir, (0, node_path_1.join)(dir, sub));
            if (d)
                return d;
        }
        return null;
    });
    handle('import:run', async (profileId, dir, what) => {
        assertNotBusy(profileId);
        const allowed = ['options', 'servers', 'mods', 'resourcepacks', 'shaders', 'saves'];
        const picked = what.filter((w) => allowed.includes(w));
        const inst = await instanceFor(profileId);
        return (0, launcherImport_1.importFrom)(dir, (0, instances_1.instanceDir)(store_1.DATA_DIR, (0, profiles_1.findProfile)(profileId).id), inst, picked);
    });
    handle('accounts', () => (0, accounts_1.accountsState)());
    handle('accounts:microsoft', () => (0, accounts_1.loginMicrosoft)(mainWindow()));
    handle('accounts:cancel-login', () => (0, accounts_1.cancelMicrosoftLogin)());
    handle('accounts:offline', (name) => (0, accounts_1.addOffline)(name));
    handle('accounts:select', (id) => (0, accounts_1.selectAccount)(id));
    handle('accounts:remove', (id) => (0, accounts_1.removeAccount)(id));
    handle('skin', () => (0, skin_1.currentSkin)());
    handle('profiles', async () => {
        (0, profiles_1.ensureDefaultProfile)(await (0, game_1.getVersions)(), (0, store_1.getSettings)().lastVersion);
        return (0, profiles_1.profilesState)();
    });
    handle('profiles:create', async (input) => {
        await (0, game_1.versionInfo)(input.versionId);
        return (0, profiles_1.createProfile)(input);
    });
    handle('profiles:update', async (id, patch) => {
        assertNotBusy(id);
        if (patch.versionId !== undefined)
            await (0, game_1.versionInfo)(patch.versionId);
        return (0, profiles_1.updateProfile)(id, patch);
    });
    handle('profiles:duplicate', (id, name) => (0, profiles_1.duplicateProfile)(id, name));
    handle('profiles:delete', async (id) => {
        assertNotBusy(id);
        return (0, profiles_1.deleteProfile)(id);
    });
    handle('profiles:activate', (id) => (0, profiles_1.setActiveProfile)(id));
    handle('play', (profileId, server) => {
        (0, profiles_1.setActiveProfile)(profileId);
        return (0, game_1.play)(profileId, mainWindow(), server ?? null);
    });
    handle('servers', () => (0, servers_1.serverList)());
    handle('news', () => (0, cosmetics_1.news)());
    handle('stats', () => (0, sessions_1.playerStats)());
    handle('releases', () => (0, releases_1.releases)());
    // Skins sind unabhängig von der Kosmetik-Wartung: nicht über handleCosmetics.
    handle('skins:lookup', (name) => (0, skins_1.lookupSkin)(name));
    handle('skins:list', () => (0, skins_1.listSkins)());
    handle('skins:save', (name) => (0, skins_1.saveSkin)(name));
    handle('skins:remove', (uuid) => (0, skins_1.removeSkin)(uuid));
    handle('skins:apply', (uuid) => (0, skins_1.applySkin)(uuid));
    handle('perf', () => ({ ...(0, sessions_1.systemSample)(), gameRunning: (0, game_1.gameRunning)(), gameStartedAt: (0, game_1.gameStartedAt)() }));
    handle('panorama', () => (0, panorama_1.panoramaImages)());
    handle('game:state', () => (0, game_1.gameState)());
    handle('game:kill', () => (0, game_1.killGame)());
    handle('mods:search', async (params) => (0, modrinth_1.search)(params, (await (0, game_1.versionInfo)(params.gameVersion)).loader));
    handle('mods:installed', async (profileId, type) => (await instanceFor(profileId)).list(type));
    handle('mods:install', async (profileId, projectId, type) => (await instanceFor(profileId)).install(type, projectId));
    handle('mods:remove', async (profileId, type, file) => (await instanceFor(profileId)).remove(type, file));
    handle('mods:toggle', async (profileId, type, file) => (await instanceFor(profileId)).toggle(type, file));
    handle('mods:import', async (profileId, type) => {
        if (type !== 'mod' && type !== 'resourcepack' && type !== 'shader')
            throw new Error('invalid type');
        const result = await electron_1.dialog.showOpenDialog(mainWindow(), {
            properties: ['openFile', 'multiSelections'],
            filters: [{ name: (0, i18n_1.translate)((0, store_1.getSettings)().language, 'mods.importFilter'), extensions: type === 'mod' ? ['jar'] : ['zip'] }],
        });
        if (result.canceled || result.filePaths.length === 0)
            return 0;
        return (await instanceFor(profileId)).importFiles(type, result.filePaths);
    });
    handle('mods:shaders-supported', async (version) => (0, modrinth_1.shadersSupported)(version, (await (0, game_1.versionInfo)(version)).loader));
    handleCosmetics('cosmetics', () => (0, cosmetics_1.cosmeticsState)());
    handleCosmetics('cosmetics:model', (id) => (0, cosmetics_1.cosmeticModel)(id));
    handleCosmetics('cosmetics:equip', (slot, id) => slot === 'cape' ? (0, cosmetics_1.chooseCape)(id ? { kind: 'client', id } : { kind: 'none' }) : (0, cosmetics_1.equip)(slot, id));
    handleCosmetics('cosmetics:official', () => (0, cosmetics_1.officialCapesState)());
    handleCosmetics('cosmetics:namemc', () => (0, cosmetics_1.nameMcCapesState)());
    handleCosmetics('cosmetics:choose-cape', async (choice) => {
        const state = await (0, cosmetics_1.chooseCape)(choice);
        (0, store_1.saveSettings)({ randomCape: false });
        return state;
    });
    handleCosmetics('cosmetics:random', async () => {
        const state = await (0, cosmetics_1.enableRandomCape)();
        (0, store_1.saveSettings)({ randomCape: true });
        return state;
    });
    handleCosmetics('cosmetics:pick-image', () => pickImage());
    handleCosmetics('cosmetics:upload-cape', (png) => (0, cosmetics_1.uploadCape)(Buffer.from(png)));
    handleCosmetics('cosmetics:remove-cape', () => (0, cosmetics_1.removeCustomCape)());
    handleCosmetics('cosmetics:mod-status', (profileId) => (0, game_1.cosmeticModStatus)(profileId));
    handleCosmetics('cosmetics:prepare-mod', (profileId) => (0, game_1.prepareCosmeticMod)(profileId));
    handle('open-folder', async (kind, profileId) => {
        const dir = kind === 'data' ? store_1.DATA_DIR : (0, profiles_1.profileFolder)((0, profiles_1.findProfile)(profileId ?? '').id);
        await (0, promises_1.mkdir)(dir, { recursive: true });
        const error = await electron_1.shell.openPath(kind === 'logs' ? (0, node_path_1.join)(dir, 'logs') : dir);
        if (error)
            throw new i18n_1.LocalizedError('error.folderMissing');
    });
    handle('clipboard:write', (text) => electron_1.clipboard.writeText(String(text)));
    handle('open-external', (url) => {
        if (!url.startsWith('https://'))
            throw new i18n_1.LocalizedError('error.unsafeLink');
        return electron_1.shell.openExternal(url);
    });
    electron_1.ipcMain.handle('update-answer', (_event, choice) => {
        pendingUpdateAnswer?.(choice);
        pendingUpdateAnswer = null;
    });
    electron_1.ipcMain.on('window', (_event, action) => {
        if (action === 'minimize')
            win?.minimize();
        else
            win?.close();
    });
}
electron_1.app.setAppUserModelId('gg.lowclient.launcher');
if (!electron_1.app.requestSingleInstanceLock()) {
    electron_1.app.quit();
}
else {
    electron_1.app.on('second-instance', () => {
        if (win && !win.isDestroyed()) {
            win.show();
            win.focus();
        }
        else {
            createWindow();
            // Update-Prüfung sofort nachholen, sonst würde die Meldung bis zur nächsten Prüfung (30 Min.) warten.
            setTimeout(() => void checkForUpdates(), 1000);
        }
    });
    void electron_1.app.whenReady().then(async () => {
        registerIpc();
        // Güncelleme varsa launcher açılmadan ÖNCE kendi penceresinde gösterilir (otomatik güncelleme açıksa sormadan kurulur).
        const installing = await (0, updater_1.runStartupUpdate)();
        if (installing)
            return;
        booting = false;
        createWindow();
        (0, discord_1.presenceLauncher)();
        electron_updater_1.autoUpdater.autoDownload = false;
        setInterval(() => void checkForUpdates(), UPDATE_INTERVAL);
    });
    // Fenster zu, aber Spiel läuft noch: Launcher-Prozess bleibt, damit das Spiel und seine Ausgabe weiterlaufen.
    electron_1.app.on('window-all-closed', () => {
        if (!booting && !(0, game_1.gameRunning)())
            electron_1.app.quit();
    });
}
//# sourceMappingURL=main.js.map
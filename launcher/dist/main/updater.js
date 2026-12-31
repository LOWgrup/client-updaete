"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.releaseNotesText = releaseNotesText;
exports.runStartupUpdate = runStartupUpdate;
// Update vor dem Start: Gibt es eine neue Version, erscheint ein eigenes Fenster, BEVOR der Launcher aufgeht.
// Mit „Automatische Updates“ wird ohne Nachfrage geladen und installiert.
const electron_1 = require("electron");
const electron_updater_1 = require("electron-updater");
const node_path_1 = require("node:path");
const i18n_1 = require("../shared/i18n");
const store_1 = require("./store");
const RELEASES_URL = 'https://github.com/LOWgrup/client-updaete/releases';
const CHECK_TIMEOUT_MS = 7000;
const tr = (key, params) => (0, i18n_1.translate)((0, store_1.getSettings)().language, key, params);
function releaseNotesText(notes) {
    if (typeof notes === 'string')
        return notes.replace(/<[^>]+>/g, '').trim().slice(0, 600);
    if (Array.isArray(notes))
        return notes.map((n) => (typeof n?.note === 'string' ? n.note : '')).join('\n').replace(/<[^>]+>/g, '').trim().slice(0, 600);
    return '';
}
/**
 * Prüft vor dem Launcher-Start auf Updates. Rückgabe true = die Anwendung beendet sich gerade, um zu installieren
 * (dann darf kein Hauptfenster geöffnet werden). false = normal weiterstarten.
 */
async function runStartupUpdate() {
    if (store_1.DEV_MODE || !electron_1.app.isPackaged)
        return false;
    electron_updater_1.autoUpdater.autoDownload = false;
    let version = '';
    let notes = '';
    try {
        const result = await Promise.race([electron_updater_1.autoUpdater.checkForUpdates(), new Promise((resolve) => setTimeout(() => resolve(null), CHECK_TIMEOUT_MS))]);
        if (!result?.isUpdateAvailable)
            return false;
        version = result.updateInfo.version;
        notes = releaseNotesText(result.updateInfo.releaseNotes);
    }
    catch (error) {
        console.warn('[LOW updater]', error);
        return false; // Internet/GitHub-Fehler verhindert den Start nicht
    }
    const win = new electron_1.BrowserWindow({
        width: 580,
        height: 440,
        frame: false,
        resizable: false,
        maximizable: false,
        show: false,
        center: true,
        backgroundColor: '#080808',
        title: 'LOW CLIENT',
        icon: (0, node_path_1.join)(__dirname, '..', 'renderer', 'assets', 'icon.png'),
        webPreferences: {
            preload: (0, node_path_1.join)(__dirname, '..', 'preload', 'update-preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
        },
    });
    // Update window is controlled by its buttons; the app continues if the user chooses Later.
    win.on('close', (event) => event.preventDefault());
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    await win.loadFile((0, node_path_1.join)(__dirname, '..', 'renderer', 'update.html'));
    win.show();
    const send = (state) => {
        if (win.isDestroyed())
            return;
        win.webContents.send('upd:state', {
            phase: 'available',
            version,
            badge: tr('update.newVersion'),
            title: '',
            text: '',
            notes: '',
            percent: 0,
            primary: tr('update.updateNow'),
            notesLabel: tr('update.notes'),
            later: tr('update.later'),
            ...state,
        });
    };
    const ask = () => new Promise((resolve) => {
        const onAnswer = (_e, choice) => {
            electron_1.ipcMain.removeListener('upd:answer', onAnswer);
            resolve(choice);
        };
        electron_1.ipcMain.once('upd:answer', onAnswer);
        win.once('closed', () => resolve('later'));
    });
    const finish = () => {
        electron_1.ipcMain.removeAllListeners('upd:answer');
        if (!win.isDestroyed())
            win.destroy();
    };
    try {
        // A current installer already contains the latest release, so first-time users see no update prompt.
        // Existing installs can choose to update now or continue with their current version.
        const auto = (0, store_1.getSettings)().autoUpdate;
        if (!auto) {
            send({ title: tr('update.availableTitle'), text: tr('update.availableText', { version }), notes, later: tr('update.later') });
            for (;;) {
                const choice = await ask();
                if (choice === 'notes') {
                    void electron_1.shell.openExternal(RELEASES_URL);
                    continue;
                }
                if (choice === 'later') {
                    finish();
                    return false;
                }
                break;
            }
        }
        const title = auto ? tr('update.autoTitle') : tr('update.downloading');
        const text = auto ? tr('update.autoText', { version }) : tr('update.availableText', { version });
        send({ phase: 'downloading', title, text, notes: auto ? '' : notes });
        const onProgress = (p) => send({ phase: 'downloading', title, text, percent: Math.round(p.percent) });
        electron_updater_1.autoUpdater.on('download-progress', onProgress);
        try {
            await electron_updater_1.autoUpdater.downloadUpdate();
        }
        finally {
            electron_updater_1.autoUpdater.removeListener('download-progress', onProgress);
        }
        send({ phase: 'installing', title: tr('update.readyTitle'), text: tr('update.installing'), percent: 100 });
        await new Promise((resolve) => setTimeout(resolve, 900));
        electron_1.ipcMain.removeAllListeners('upd:answer');
        // Stilles Installieren, danach startet LOW CLIENT von selbst wieder
        electron_updater_1.autoUpdater.quitAndInstall(true, true);
        return true;
    }
    catch (error) {
        console.warn('[LOW updater]', error);
        send({ phase: 'error', title: tr('update.error'), text: tr('update.errorText'), primary: tr('update.continue'), later: '' });
        await ask();
        finish();
        return false;
    }
}
//# sourceMappingURL=updater.js.map
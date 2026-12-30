// Update vor dem Start: Gibt es eine neue Version, erscheint ein eigenes Fenster, BEVOR der Launcher aufgeht.
// Mit „Automatische Updates“ wird ohne Nachfrage geladen und installiert.
import { app, BrowserWindow, ipcMain, shell } from 'electron';
import { autoUpdater } from 'electron-updater';
import { join } from 'node:path';
import { translate } from '../shared/i18n';
import type { UpdateWindowState } from '../preload/update-preload';
import { DEV_MODE, getSettings } from './store';

const RELEASES_URL = 'https://github.com/LOWgrup/client-updaete/releases';
const CHECK_TIMEOUT_MS = 7000;

const tr = (key: Parameters<typeof translate>[1], params?: Record<string, string | number>) => translate(getSettings().language, key, params);

export function releaseNotesText(notes: unknown): string {
  if (typeof notes === 'string') return notes.replace(/<[^>]+>/g, '').trim().slice(0, 600);
  if (Array.isArray(notes)) return notes.map((n) => (typeof n?.note === 'string' ? n.note : '')).join('\n').replace(/<[^>]+>/g, '').trim().slice(0, 600);
  return '';
}

/**
 * Prüft vor dem Launcher-Start auf Updates. Rückgabe true = die Anwendung beendet sich gerade, um zu installieren
 * (dann darf kein Hauptfenster geöffnet werden). false = normal weiterstarten.
 */
export async function runStartupUpdate(): Promise<boolean> {
  if (DEV_MODE || !app.isPackaged) return false;
  autoUpdater.autoDownload = false;

  let version = '';
  let notes = '';
  try {
    const result = await Promise.race([autoUpdater.checkForUpdates(), new Promise<null>((resolve) => setTimeout(() => resolve(null), CHECK_TIMEOUT_MS))]);
    if (!result?.isUpdateAvailable) return false;
    version = result.updateInfo.version;
    notes = releaseNotesText(result.updateInfo.releaseNotes);
  } catch (error) {
    console.warn('[LOW updater]', error);
    return false; // Internet/GitHub-Fehler verhindert den Start nicht
  }

  const win = new BrowserWindow({
    width: 580,
    height: 440,
    frame: false,
    resizable: false,
    maximizable: false,
    show: false,
    center: true,
    backgroundColor: '#080808',
    title: 'LOW CLIENT',
    icon: join(__dirname, '..', 'renderer', 'assets', 'icon.png'),
    webPreferences: {
      preload: join(__dirname, '..', 'preload', 'update-preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  // Update window is controlled by its buttons; the app continues if the user chooses Later.
  win.on('close', (event) => event.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  await win.loadFile(join(__dirname, '..', 'renderer', 'update.html'));
  win.show();

  const send = (state: Partial<UpdateWindowState>) => {
    if (win.isDestroyed()) return;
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
    } satisfies UpdateWindowState);
  };

  const ask = () =>
    new Promise<'update' | 'notes' | 'later'>((resolve) => {
      const onAnswer = (_e: unknown, choice: 'update' | 'notes' | 'later') => {
        ipcMain.removeListener('upd:answer', onAnswer);
        resolve(choice);
      };
      ipcMain.once('upd:answer', onAnswer);
      win.once('closed', () => resolve('later'));
    });

  const finish = () => {
    ipcMain.removeAllListeners('upd:answer');
    if (!win.isDestroyed()) win.destroy();
  };

  try {
    // A current installer already contains the latest release, so first-time users see no update prompt.
    // Existing installs can choose to update now or continue with their current version.
    const auto = getSettings().autoUpdate;
    if (!auto) {
      send({ title: tr('update.availableTitle'), text: tr('update.availableText', { version }), notes, later: tr('update.later') });
      for (;;) {
        const choice = await ask();
        if (choice === 'notes') {
          void shell.openExternal(RELEASES_URL);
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
    const onProgress = (p: { percent: number }) => send({ phase: 'downloading', title, text, percent: Math.round(p.percent) });
    autoUpdater.on('download-progress', onProgress);
    try {
      await autoUpdater.downloadUpdate();
    } finally {
      autoUpdater.removeListener('download-progress', onProgress);
    }
    send({ phase: 'installing', title: tr('update.readyTitle'), text: tr('update.installing'), percent: 100 });
    await new Promise((resolve) => setTimeout(resolve, 900));
    ipcMain.removeAllListeners('upd:answer');
    // Stilles Installieren, danach startet LOW CLIENT von selbst wieder
    autoUpdater.quitAndInstall(true, true);
    return true;
  } catch (error) {
    console.warn('[LOW updater]', error);
    send({ phase: 'error', title: tr('update.error'), text: tr('update.errorText'), primary: tr('update.continue'), later: '' });
    await ask();
    finish();
    return false;
  }
}

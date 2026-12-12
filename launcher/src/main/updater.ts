// Auto-update: checks GitHub Releases on start and on request (settings button), downloads a new
// version in the background and installs it when the launcher is closed. The current state is sent
// to the settings page so the user can see what is happening.
import { autoUpdater } from 'electron-updater';
import { translate } from '../shared/i18n';
import type { UpdateStatus } from '../shared/types';
import { DEV_MODE, getSettings } from './store';

let status: UpdateStatus = DEV_MODE ? { state: 'dev' } : { state: 'idle' };
let notify: (next: UpdateStatus) => void = () => {};

function getStatus(): UpdateStatus {
  return status;
}

function setStatus(next: UpdateStatus): void {
  if (JSON.stringify(next) === JSON.stringify(status)) return; // same state again (e.g. a repeated event): nothing new to show
  status = next;
  notify(next);
}

/** Keeps error messages to one readable line. */
function detailOf(error: unknown): string {
  const text = error instanceof Error ? error.message : String(error);
  return text.replace(/\s+/g, ' ').trim().slice(0, 300);
}

/** Call once at startup: connects the updater events to the UI. */
export function initUpdater(onStatus: (next: UpdateStatus) => void): void {
  notify = onStatus;
  autoUpdater.on('checking-for-update', () => setStatus({ state: 'checking' }));
  autoUpdater.on('update-not-available', () => setStatus({ state: 'none' }));
  autoUpdater.on('update-available', (info) => setStatus({ state: 'available', version: info.version }));
  autoUpdater.on('download-progress', (progress) => {
    const current = getStatus();
    const version = 'version' in current ? current.version : '';
    setStatus({ state: 'downloading', version, percent: Math.round(progress.percent) });
  });
  autoUpdater.on('update-downloaded', (event) => setStatus({ state: 'downloaded', version: event.version }));
  // Errors (offline, no release yet, ...) are shown on the settings page instead of a popup.
  autoUpdater.on('error', (error) => setStatus({ state: 'error', detail: detailOf(error) }));
}

export function currentUpdateStatus(): UpdateStatus {
  return getStatus();
}

/** Checks quietly on start; a new version is downloaded in the background. */
export function checkOnStart(): void {
  if (DEV_MODE) return; // "npm start" never updates itself
  void autoUpdater.checkForUpdatesAndNotify().catch(() => {});
}

/** Started by the "check for updates" button. Resolves with the state after the check. */
export async function checkForUpdatesNow(): Promise<UpdateStatus> {
  if (DEV_MODE) {
    setStatus({ state: 'dev' });
    return getStatus();
  }
  const busy = getStatus();
  // A check or download is already running: do not start a second one.
  if (busy.state === 'checking' || busy.state === 'available' || busy.state === 'downloading') return busy;

  setStatus({ state: 'checking' });
  try {
    await autoUpdater.checkForUpdates();
  } catch (error) {
    setStatus({ state: 'error', detail: detailOf(error) });
  }
  // No result and no error event (should not happen): do not leave "checking" on screen forever.
  if (getStatus().state === 'checking') {
    setStatus({ state: 'error', detail: translate(getSettings().language, 'settings.updatesNoResult') });
  }
  return getStatus();
}

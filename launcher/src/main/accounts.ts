// Account-Verwaltung: Microsoft-Login mit Gerätecode, Token-Erneuerung, Offline-Accounts (nur Dev).
import { randomUUID } from 'node:crypto';
import { shell, type BrowserWindow } from 'electron';
import { LocalizedError } from '../shared/i18n';
import type { AccountsState, DeviceCodeInfo } from '../shared/types';
import type { LaunchAccount } from '../core/launch';
import {
  loginMinecraft,
  offlineUuid,
  pollDeviceToken,
  refreshMicrosoft,
  requestDeviceCode,
  type MinecraftSession,
} from '../core/microsoft';
import { MS_CLIENT_ID } from './constants';
import { getAccountsFile, protect, saveAccountsFile, unprotect, type StoredAccount } from './store';

export function accountsState(): AccountsState {
  const file = getAccountsFile();
  return {
    accounts: file.accounts.map(({ id, type, name, uuid }) => ({ id, type, name, uuid })),
    selectedId: file.selectedId,
    offlineAllowed: true,
  };
}

function storeSession(existingId: string | null, msRefreshToken: string, s: MinecraftSession): void {
  saveAccountsFile((file) => {
    const id = existingId ?? file.accounts.find((a) => a.type === 'microsoft' && a.uuid === s.uuid)?.id ?? randomUUID();
    const account: StoredAccount = {
      id,
      type: 'microsoft',
      name: s.name,
      uuid: s.uuid,
      msRefreshToken: protect(msRefreshToken),
      mcAccessToken: protect(s.accessToken),
      mcExpiresAt: s.expiresAt,
      xuid: s.xuid,
    };
    file.accounts = [...file.accounts.filter((a) => a.id !== id), account];
    file.selectedId = id;
  });
}

/** Der gerade laufende Anmeldeversuch; damit lässt er sich abbrechen. */
let loginAttempt: AbortController | null = null;

/**
 * Microsoft-Login mit Gerätecode: Der Spieler bekommt einen kurzen Code, den er auf der
 * Microsoft-Seite eingibt. Das Launcher-Fenster zeigt den Code, bis die Anmeldung fertig ist.
 */
export async function loginMicrosoft(parent: BrowserWindow): Promise<AccountsState> {
  if (!MS_CLIENT_ID) throw new LocalizedError('error.noClientId');
  loginAttempt?.abort();
  const attempt = new AbortController();
  loginAttempt = attempt;
  const show = (info: DeviceCodeInfo | null) => {
    if (!parent.isDestroyed()) parent.webContents.send('device-code', info);
  };
  try {
    const code = await requestDeviceCode(MS_CLIENT_ID);
    // Der Link kommt von Microsoft; zur Sicherheit nur https zulassen
    const link = code.verificationUri.startsWith('https://') ? code.verificationUri : 'https://www.microsoft.com/link';
    show({ userCode: code.userCode, verificationUri: link, expiresInMinutes: Math.max(1, Math.round(code.expiresIn / 60)) });
    void shell.openExternal(link);
    const tokens = await pollDeviceToken(MS_CLIENT_ID, code, attempt.signal);
    const mcSession = await loginMinecraft(tokens.accessToken);
    storeSession(null, tokens.refreshToken, mcSession);
    return accountsState();
  } finally {
    // Ein älterer, abgebrochener Versuch darf den Code eines neuen nicht ausblenden.
    if (loginAttempt === attempt) {
      loginAttempt = null;
      show(null);
    }
  }
}

/** Bricht die laufende Microsoft-Anmeldung ab. */
export function cancelMicrosoftLogin(): void {
  loginAttempt?.abort();
}

/** Low Giriş: nur ein Name, kein Passwort. Ist der Name schon da, wird dieser Account gewählt statt einen neuen anzulegen. */
export function addOffline(name: string): AccountsState {
  if (!/^[A-Za-z0-9_]{3,16}$/.test(name)) throw new LocalizedError('error.invalidName');
  saveAccountsFile((file) => {
    const existing = file.accounts.find((a) => a.type === 'offline' && a.name === name);
    if (existing) {
      file.selectedId = existing.id;
      return;
    }
    const id = randomUUID();
    file.accounts.push({ id, type: 'offline', name, uuid: offlineUuid(name) });
    file.selectedId = id;
  });
  return accountsState();
}

export function selectAccount(id: string): AccountsState {
  saveAccountsFile((file) => {
    if (file.accounts.some((a) => a.id === id)) file.selectedId = id;
  });
  return accountsState();
}

export function removeAccount(id: string): AccountsState {
  saveAccountsFile((file) => {
    file.accounts = file.accounts.filter((a) => a.id !== id);
    if (file.selectedId === id) file.selectedId = file.accounts[0]?.id ?? null;
  });
  return accountsState();
}

export function selectedAccount(): StoredAccount | null {
  const file = getAccountsFile();
  return file.accounts.find((a) => a.id === file.selectedId) ?? null;
}

/** Gültiger Minecraft-Token des gewählten Accounts (wird bei Bedarf erneuert). */
export async function validMinecraftToken(account: StoredAccount): Promise<string> {
  const token = unprotect(account.mcAccessToken);
  if (token && account.mcExpiresAt && account.mcExpiresAt - Date.now() > 5 * 60 * 1000) return token;

  const refresh = unprotect(account.msRefreshToken);
  if (!refresh || !MS_CLIENT_ID) throw new LocalizedError('error.reloginRequired');
  const tokens = await refreshMicrosoft(MS_CLIENT_ID, refresh);
  const mcSession = await loginMinecraft(tokens.accessToken);
  storeSession(account.id, tokens.refreshToken, mcSession);
  return mcSession.accessToken;
}

export async function launchAccount(): Promise<LaunchAccount> {
  const account = selectedAccount();
  if (!account) throw new LocalizedError('error.notLoggedIn');
  if (account.type === 'offline') {
    return { name: account.name, uuid: account.uuid, accessToken: '0', xuid: '0', userType: 'legacy' };
  }
  const accessToken = await validMinecraftToken(account);
  const fresh = selectedAccount()!;
  return { name: fresh.name, uuid: fresh.uuid, accessToken, xuid: fresh.xuid ?? '0', userType: 'msa' };
}

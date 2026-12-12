// Microsoft-Login mit Gerätecode → Xbox Live → XSTS → Minecraft-Token → Minecraft-Profil.
// Ablauf: https://minecraft.wiki/w/Microsoft_authentication
import { createHash } from 'node:crypto';
import { LocalizedError, type I18nKey } from '../shared/i18n';
import { fetchJson, HttpError, postJson } from './http';

const DEVICE_CODE_URL = 'https://login.microsoftonline.com/consumers/oauth2/v2.0/devicecode';
const TOKEN_URL = 'https://login.microsoftonline.com/consumers/oauth2/v2.0/token';
const SCOPE = 'XboxLive.signin offline_access';

export interface MicrosoftTokens {
  accessToken: string;
  refreshToken: string;
}

export interface MinecraftSession {
  accessToken: string;
  /** Millisekunden seit 1970 */
  expiresAt: number;
  uuid: string;
  name: string;
  xuid: string;
}

/** Antwort auf die Anfrage nach einem Gerätecode. */
export interface DeviceCode {
  deviceCode: string;
  /** Der Code, den der Spieler auf der Microsoft-Seite eingibt. */
  userCode: string;
  verificationUri: string;
  /** Sekunden, bis der Code abläuft. */
  expiresIn: number;
  /** Mindestabstand zwischen zwei Abfragen in Sekunden. */
  interval: number;
}

interface TokenResponse {
  access_token?: string;
  refresh_token?: string;
  error?: string;
  error_description?: string;
}

interface DeviceCodeResponse extends TokenResponse {
  device_code?: string;
  user_code?: string;
  verification_uri?: string;
  expires_in?: number;
  interval?: number;
}

/** Fordert einen Gerätecode an. Der Spieler gibt ihn auf microsoft.com/link ein. */
export async function requestDeviceCode(clientId: string): Promise<DeviceCode> {
  const res = await fetch(DEVICE_CODE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: clientId, scope: SCOPE }),
  });
  const json = (await res.json().catch(() => ({}))) as DeviceCodeResponse;
  if (!res.ok || !json.device_code || !json.user_code || !json.verification_uri) {
    if (json.error === 'unauthorized_client') throw new LocalizedError('error.deviceNotAllowed');
    throw new LocalizedError('error.msLogin', { details: json.error_description ?? res.status });
  }
  return {
    deviceCode: json.device_code,
    userCode: json.user_code,
    verificationUri: json.verification_uri,
    expiresIn: json.expires_in ?? 900,
    interval: json.interval ?? 5,
  };
}

/** Schläft, bricht aber sofort ab, wenn die Anmeldung abgebrochen wird. */
function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new LocalizedError('error.loginCancelled'));
    const onAbort = () => {
      clearTimeout(timer);
      reject(new LocalizedError('error.loginCancelled'));
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

/** Wartet, bis der Spieler den Code bestätigt hat – oder er abläuft bzw. abgelehnt wird. */
export async function pollDeviceToken(clientId: string, code: DeviceCode, signal: AbortSignal): Promise<MicrosoftTokens> {
  let interval = code.interval;
  const deadline = Date.now() + code.expiresIn * 1000;
  while (Date.now() < deadline) {
    await sleep(interval * 1000, signal);
    const res = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
        client_id: clientId,
        device_code: code.deviceCode,
      }),
    });
    const json = (await res.json().catch(() => ({}))) as TokenResponse;
    if (res.ok && json.access_token && json.refresh_token) {
      return { accessToken: json.access_token, refreshToken: json.refresh_token };
    }
    switch (json.error) {
      case 'authorization_pending':
        break; // noch nicht bestätigt – weiter warten
      case 'slow_down':
        interval += 5;
        break;
      case 'authorization_declined':
        throw new LocalizedError('error.deviceDeclined');
      case 'expired_token':
        throw new LocalizedError('error.deviceExpired');
      default:
        throw new LocalizedError('error.msLogin', { details: json.error_description ?? res.status });
    }
  }
  throw new LocalizedError('error.deviceExpired');
}

async function tokenRequest(params: Record<string, string>): Promise<MicrosoftTokens> {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params),
  });
  const json = (await res.json()) as TokenResponse;
  if (!res.ok || !json.access_token || !json.refresh_token) {
    throw new LocalizedError('error.msLogin', { details: json.error_description ?? res.status });
  }
  return { accessToken: json.access_token, refreshToken: json.refresh_token };
}

export function refreshMicrosoft(clientId: string, refreshToken: string): Promise<MicrosoftTokens> {
  return tokenRequest({ client_id: clientId, grant_type: 'refresh_token', refresh_token: refreshToken, scope: SCOPE });
}

/** Bekannte Xbox-Fehlercodes (XErr) mit eigener Erklärung. */
const XSTS_ERRORS = ['2148916233', '2148916235', '2148916236', '2148916237', '2148916238'];

/** Macht aus einem Microsoft-Token eine fertige Minecraft-Sitzung. */
export async function loginMinecraft(msAccessToken: string): Promise<MinecraftSession> {
  const xbl = await postJson<{ Token: string; DisplayClaims: { xui: { uhs: string }[] } }>(
    'https://user.auth.xboxlive.com/user/authenticate',
    {
      Properties: { AuthMethod: 'RPS', SiteName: 'user.auth.xboxlive.com', RpsTicket: `d=${msAccessToken}` },
      RelyingParty: 'http://auth.xboxlive.com',
      TokenType: 'JWT',
    },
  );

  let xsts: { Token: string; DisplayClaims: { xui: { uhs: string }[] } };
  try {
    xsts = await postJson('https://xsts.auth.xboxlive.com/xsts/authorize', {
      Properties: { SandboxId: 'RETAIL', UserTokens: [xbl.Token] },
      RelyingParty: 'rp://api.minecraftservices.com/',
      TokenType: 'JWT',
    });
  } catch (e) {
    if (e instanceof HttpError && e.status === 401) {
      const code = String((JSON.parse(e.body || '{}') as { XErr?: number }).XErr ?? '');
      if (XSTS_ERRORS.includes(code)) throw new LocalizedError(`error.xsts.${code}` as I18nKey);
      throw new LocalizedError('error.xstsGeneric', { code });
    }
    throw e;
  }

  const uhs = xsts.DisplayClaims.xui[0].uhs;
  let mc: { access_token: string; expires_in: number };
  try {
    mc = await postJson('https://api.minecraftservices.com/authentication/login_with_xbox', {
      identityToken: `XBL3.0 x=${uhs};${xsts.Token}`,
    });
  } catch (e) {
    if (e instanceof HttpError && e.status === 403) {
      throw new LocalizedError('error.appNotApproved');
    }
    throw e;
  }

  let profile: { id: string; name: string };
  try {
    profile = await fetchJson('https://api.minecraftservices.com/minecraft/profile', {
      headers: { Authorization: `Bearer ${mc.access_token}` },
    });
  } catch (e) {
    if (e instanceof HttpError && e.status === 404) {
      throw new LocalizedError('error.noMinecraft');
    }
    throw e;
  }

  // Die Xbox-User-ID steht im Minecraft-Token (JWT) selbst.
  let xuid = '0';
  try {
    const payload = JSON.parse(Buffer.from(mc.access_token.split('.')[1], 'base64url').toString('utf8')) as { xuid?: string };
    xuid = payload.xuid ?? '0';
  } catch {
    // ohne xuid geht es auch
  }

  return {
    accessToken: mc.access_token,
    expiresAt: Date.now() + mc.expires_in * 1000,
    uuid: profile.id,
    name: profile.name,
    xuid,
  };
}

/**
 * Meldet den Spieler mit einer Kennung bei Mojangs Session-Server an – genau wie beim Betreten eines Servers.
 * Der Server (hier: der ezclient-Cosmetics-Server) kann danach bei Mojang nachfragen, wer das war,
 * ohne den Minecraft-Token selbst zu bekommen.
 */
export async function joinSession(accessToken: string, uuid: string, serverId: string): Promise<void> {
  const res = await fetch('https://sessionserver.mojang.com/session/minecraft/join', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ accessToken, selectedProfile: uuid, serverId }),
  });
  if (!res.ok) throw new HttpError(res.status, 'sessionserver.mojang.com', await res.text().catch(() => ''));
}

/** Offline-UUID wie bei Minecraft selbst: UUID v3 aus "OfflinePlayer:<name>". */
export function offlineUuid(name: string): string {
  const hash = createHash('md5').update(`OfflinePlayer:${name}`).digest();
  hash[6] = (hash[6] & 0x0f) | 0x30;
  hash[8] = (hash[8] & 0x3f) | 0x80;
  return hash.toString('hex');
}

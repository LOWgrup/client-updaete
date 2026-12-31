"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requestDeviceCode = requestDeviceCode;
exports.pollDeviceToken = pollDeviceToken;
exports.refreshMicrosoft = refreshMicrosoft;
exports.loginMinecraft = loginMinecraft;
exports.joinSession = joinSession;
exports.offlineUuid = offlineUuid;
// Microsoft-Login mit Gerätecode → Xbox Live → XSTS → Minecraft-Token → Minecraft-Profil.
// Ablauf: https://minecraft.wiki/w/Microsoft_authentication
const node_crypto_1 = require("node:crypto");
const i18n_1 = require("../shared/i18n");
const http_1 = require("./http");
const DEVICE_CODE_URL = 'https://login.microsoftonline.com/consumers/oauth2/v2.0/devicecode';
const TOKEN_URL = 'https://login.microsoftonline.com/consumers/oauth2/v2.0/token';
const SCOPE = 'XboxLive.signin offline_access';
/** Fordert einen Gerätecode an. Der Spieler gibt ihn auf microsoft.com/link ein. */
async function requestDeviceCode(clientId) {
    const res = await fetch(DEVICE_CODE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ client_id: clientId, scope: SCOPE }),
    });
    const json = (await res.json().catch(() => ({})));
    if (!res.ok || !json.device_code || !json.user_code || !json.verification_uri) {
        if (json.error === 'unauthorized_client')
            throw new i18n_1.LocalizedError('error.deviceNotAllowed');
        throw new i18n_1.LocalizedError('error.msLogin', { details: json.error_description ?? res.status });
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
function sleep(ms, signal) {
    return new Promise((resolve, reject) => {
        if (signal.aborted)
            return reject(new i18n_1.LocalizedError('error.loginCancelled'));
        const onAbort = () => {
            clearTimeout(timer);
            reject(new i18n_1.LocalizedError('error.loginCancelled'));
        };
        const timer = setTimeout(() => {
            signal.removeEventListener('abort', onAbort);
            resolve();
        }, ms);
        signal.addEventListener('abort', onAbort, { once: true });
    });
}
/** Wartet, bis der Spieler den Code bestätigt hat – oder er abläuft bzw. abgelehnt wird. */
async function pollDeviceToken(clientId, code, signal) {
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
        const json = (await res.json().catch(() => ({})));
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
                throw new i18n_1.LocalizedError('error.deviceDeclined');
            case 'expired_token':
                throw new i18n_1.LocalizedError('error.deviceExpired');
            default:
                throw new i18n_1.LocalizedError('error.msLogin', { details: json.error_description ?? res.status });
        }
    }
    throw new i18n_1.LocalizedError('error.deviceExpired');
}
async function tokenRequest(params) {
    const res = await fetch(TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(params),
    });
    const json = (await res.json());
    if (!res.ok || !json.access_token || !json.refresh_token) {
        throw new i18n_1.LocalizedError('error.msLogin', { details: json.error_description ?? res.status });
    }
    return { accessToken: json.access_token, refreshToken: json.refresh_token };
}
function refreshMicrosoft(clientId, refreshToken) {
    return tokenRequest({ client_id: clientId, grant_type: 'refresh_token', refresh_token: refreshToken, scope: SCOPE });
}
/** Bekannte Xbox-Fehlercodes (XErr) mit eigener Erklärung. */
const XSTS_ERRORS = ['2148916233', '2148916235', '2148916236', '2148916237', '2148916238'];
/** Macht aus einem Microsoft-Token eine fertige Minecraft-Sitzung. */
async function loginMinecraft(msAccessToken) {
    const xbl = await (0, http_1.postJson)('https://user.auth.xboxlive.com/user/authenticate', {
        Properties: { AuthMethod: 'RPS', SiteName: 'user.auth.xboxlive.com', RpsTicket: `d=${msAccessToken}` },
        RelyingParty: 'http://auth.xboxlive.com',
        TokenType: 'JWT',
    });
    let xsts;
    try {
        xsts = await (0, http_1.postJson)('https://xsts.auth.xboxlive.com/xsts/authorize', {
            Properties: { SandboxId: 'RETAIL', UserTokens: [xbl.Token] },
            RelyingParty: 'rp://api.minecraftservices.com/',
            TokenType: 'JWT',
        });
    }
    catch (e) {
        if (e instanceof http_1.HttpError && e.status === 401) {
            const code = String(JSON.parse(e.body || '{}').XErr ?? '');
            if (XSTS_ERRORS.includes(code))
                throw new i18n_1.LocalizedError(`error.xsts.${code}`);
            throw new i18n_1.LocalizedError('error.xstsGeneric', { code });
        }
        throw e;
    }
    const uhs = xsts.DisplayClaims.xui[0].uhs;
    let mc;
    try {
        mc = await (0, http_1.postJson)('https://api.minecraftservices.com/authentication/login_with_xbox', {
            identityToken: `XBL3.0 x=${uhs};${xsts.Token}`,
        });
    }
    catch (e) {
        if (e instanceof http_1.HttpError && e.status === 403) {
            throw new i18n_1.LocalizedError('error.appNotApproved');
        }
        throw e;
    }
    let profile;
    try {
        profile = await (0, http_1.fetchJson)('https://api.minecraftservices.com/minecraft/profile', {
            headers: { Authorization: `Bearer ${mc.access_token}` },
        });
    }
    catch (e) {
        if (e instanceof http_1.HttpError && e.status === 404) {
            throw new i18n_1.LocalizedError('error.noMinecraft');
        }
        throw e;
    }
    // Die Xbox-User-ID steht im Minecraft-Token (JWT) selbst.
    let xuid = '0';
    try {
        const payload = JSON.parse(Buffer.from(mc.access_token.split('.')[1], 'base64url').toString('utf8'));
        xuid = payload.xuid ?? '0';
    }
    catch {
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
async function joinSession(accessToken, uuid, serverId) {
    const res = await fetch('https://sessionserver.mojang.com/session/minecraft/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessToken, selectedProfile: uuid, serverId }),
    });
    if (!res.ok)
        throw new http_1.HttpError(res.status, 'sessionserver.mojang.com', await res.text().catch(() => ''));
}
/** Offline-UUID wie bei Minecraft selbst: UUID v3 aus "OfflinePlayer:<name>". */
function offlineUuid(name) {
    const hash = (0, node_crypto_1.createHash)('md5').update(`OfflinePlayer:${name}`).digest();
    hash[6] = (hash[6] & 0x0f) | 0x30;
    hash[8] = (hash[8] & 0x3f) | 0x80;
    return hash.toString('hex');
}
//# sourceMappingURL=microsoft.js.map
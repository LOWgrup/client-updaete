"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.accountsState = accountsState;
exports.loginMicrosoft = loginMicrosoft;
exports.cancelMicrosoftLogin = cancelMicrosoftLogin;
exports.addOffline = addOffline;
exports.selectAccount = selectAccount;
exports.removeAccount = removeAccount;
exports.selectedAccount = selectedAccount;
exports.validMinecraftToken = validMinecraftToken;
exports.launchAccount = launchAccount;
// Account-Verwaltung: Microsoft-Login mit Gerätecode, Token-Erneuerung, LOW-Accounts (offline, nur Name).
const node_crypto_1 = require("node:crypto");
const electron_1 = require("electron");
const i18n_1 = require("../shared/i18n");
const microsoft_1 = require("../core/microsoft");
const constants_1 = require("./constants");
const store_1 = require("./store");
function accountsState() {
    const file = (0, store_1.getAccountsFile)();
    return {
        accounts: file.accounts.map(({ id, type, name, uuid }) => ({ id, type, name, uuid })),
        selectedId: file.selectedId,
        offlineAllowed: true,
    };
}
function storeSession(existingId, msRefreshToken, s) {
    (0, store_1.saveAccountsFile)((file) => {
        const id = existingId ?? file.accounts.find((a) => a.type === 'microsoft' && a.uuid === s.uuid)?.id ?? (0, node_crypto_1.randomUUID)();
        const account = {
            id,
            type: 'microsoft',
            name: s.name,
            uuid: s.uuid,
            msRefreshToken: (0, store_1.protect)(msRefreshToken),
            mcAccessToken: (0, store_1.protect)(s.accessToken),
            mcExpiresAt: s.expiresAt,
            xuid: s.xuid,
        };
        file.accounts = [...file.accounts.filter((a) => a.id !== id), account];
        file.selectedId = id;
    });
}
/** Der gerade laufende Anmeldeversuch; damit lässt er sich abbrechen. */
let loginAttempt = null;
/**
 * Microsoft-Login mit Gerätecode: Der Spieler bekommt einen kurzen Code, den er auf der
 * Microsoft-Seite eingibt. Das Launcher-Fenster zeigt den Code, bis die Anmeldung fertig ist.
 */
async function loginMicrosoft(parent) {
    if (!constants_1.MS_CLIENT_ID)
        throw new i18n_1.LocalizedError('error.noClientId');
    loginAttempt?.abort();
    const attempt = new AbortController();
    loginAttempt = attempt;
    const show = (info) => {
        if (!parent.isDestroyed())
            parent.webContents.send('device-code', info);
    };
    try {
        const code = await (0, microsoft_1.requestDeviceCode)(constants_1.MS_CLIENT_ID);
        // Der Link kommt von Microsoft; zur Sicherheit nur https zulassen
        const link = code.verificationUri.startsWith('https://') ? code.verificationUri : 'https://www.microsoft.com/link';
        show({ userCode: code.userCode, verificationUri: link, expiresInMinutes: Math.max(1, Math.round(code.expiresIn / 60)) });
        void electron_1.shell.openExternal(link);
        const tokens = await (0, microsoft_1.pollDeviceToken)(constants_1.MS_CLIENT_ID, code, attempt.signal);
        const mcSession = await (0, microsoft_1.loginMinecraft)(tokens.accessToken);
        storeSession(null, tokens.refreshToken, mcSession);
        return accountsState();
    }
    finally {
        // Ein älterer, abgebrochener Versuch darf den Code eines neuen nicht ausblenden.
        if (loginAttempt === attempt) {
            loginAttempt = null;
            show(null);
        }
    }
}
/** Bricht die laufende Microsoft-Anmeldung ab. */
function cancelMicrosoftLogin() {
    loginAttempt?.abort();
}
function addOffline(name) {
    if (!/^[A-Za-z0-9_]{3,16}$/.test(name))
        throw new i18n_1.LocalizedError('error.invalidName');
    (0, store_1.saveAccountsFile)((file) => {
        const id = (0, node_crypto_1.randomUUID)();
        file.accounts.push({ id, type: 'offline', name, uuid: (0, microsoft_1.offlineUuid)(name) });
        file.selectedId = id;
    });
    return accountsState();
}
function selectAccount(id) {
    (0, store_1.saveAccountsFile)((file) => {
        if (file.accounts.some((a) => a.id === id))
            file.selectedId = id;
    });
    return accountsState();
}
function removeAccount(id) {
    (0, store_1.saveAccountsFile)((file) => {
        file.accounts = file.accounts.filter((a) => a.id !== id);
        if (file.selectedId === id)
            file.selectedId = file.accounts[0]?.id ?? null;
    });
    return accountsState();
}
function selectedAccount() {
    const file = (0, store_1.getAccountsFile)();
    return file.accounts.find((a) => a.id === file.selectedId) ?? null;
}
/** Gültiger Minecraft-Token des gewählten Accounts (wird bei Bedarf erneuert). */
async function validMinecraftToken(account) {
    const token = (0, store_1.unprotect)(account.mcAccessToken);
    if (token && account.mcExpiresAt && account.mcExpiresAt - Date.now() > 5 * 60 * 1000)
        return token;
    const refresh = (0, store_1.unprotect)(account.msRefreshToken);
    if (!refresh || !constants_1.MS_CLIENT_ID)
        throw new i18n_1.LocalizedError('error.reloginRequired');
    const tokens = await (0, microsoft_1.refreshMicrosoft)(constants_1.MS_CLIENT_ID, refresh);
    const mcSession = await (0, microsoft_1.loginMinecraft)(tokens.accessToken);
    storeSession(account.id, tokens.refreshToken, mcSession);
    return mcSession.accessToken;
}
async function launchAccount() {
    const account = selectedAccount();
    if (!account)
        throw new i18n_1.LocalizedError('error.notLoggedIn');
    if (account.type === 'offline') {
        return { name: account.name, uuid: account.uuid, accessToken: '0', xuid: '0', userType: 'legacy' };
    }
    const accessToken = await validMinecraftToken(account);
    const fresh = selectedAccount();
    return { name: fresh.name, uuid: fresh.uuid, accessToken, xuid: fresh.xuid ?? '0', userType: 'msa' };
}
//# sourceMappingURL=accounts.js.map
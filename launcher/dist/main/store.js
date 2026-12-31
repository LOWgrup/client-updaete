"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_API_URL = exports.DEV_MODE = exports.CLIENT_MODS_DIR = exports.DATA_DIR = void 0;
exports.getSettings = getSettings;
exports.apiUrl = apiUrl;
exports.saveSettings = saveSettings;
exports.getAccountsFile = getAccountsFile;
exports.saveAccountsFile = saveAccountsFile;
exports.protect = protect;
exports.unprotect = unprotect;
exports.getProfilesFile = getProfilesFile;
exports.saveProfilesFile = saveProfilesFile;
// Speichert Einstellungen und Accounts als JSON im .lowclient-Ordner.
const electron_1 = require("electron");
const node_crypto_1 = require("node:crypto");
const node_fs_1 = require("node:fs");
const node_os_1 = __importDefault(require("node:os"));
const node_path_1 = require("node:path");
const i18n_1 = require("../shared/i18n");
const constants_1 = require("./constants");
exports.DATA_DIR = (0, node_path_1.join)(electron_1.app.getPath('appData'), '.lowclient');
// Einmalig: Daten aus dem alten Ordner (.ezclient) übernehmen, damit Konten, Profile und Mods erhalten bleiben.
const LEGACY_DATA_DIR = (0, node_path_1.join)(electron_1.app.getPath('appData'), '.ezclient');
if ((0, node_fs_1.existsSync)(LEGACY_DATA_DIR) && !(0, node_fs_1.existsSync)(exports.DATA_DIR)) {
    try {
        (0, node_fs_1.renameSync)(LEGACY_DATA_DIR, exports.DATA_DIR);
    }
    catch (e) {
        console.warn('[LOW CLIENT] Altes Datenverzeichnis .ezclient konnte nicht übernommen werden:', e);
    }
}
(0, node_fs_1.mkdirSync)(exports.DATA_DIR, { recursive: true });
/** Ordner mit den mitgelieferten ezclient-Mods (ein Unterordner pro Minecraft-Version). */
exports.CLIENT_MODS_DIR = electron_1.app.isPackaged ? (0, node_path_1.join)(process.resourcesPath, 'client-mods') : (0, node_path_1.join)(electron_1.app.getAppPath(), 'client-mods');
/** Offline-Accounts nur beim Entwickeln – im fertigen Launcher braucht man einen echten Minecraft-Account. */
exports.DEV_MODE = !electron_1.app.isPackaged;
function readJson(file, fallback) {
    try {
        return { ...fallback, ...JSON.parse((0, node_fs_1.readFileSync)((0, node_path_1.join)(exports.DATA_DIR, file), 'utf8')) };
    }
    catch {
        return fallback;
    }
}
function writeJson(file, data) {
    (0, node_fs_1.writeFileSync)((0, node_path_1.join)(exports.DATA_DIR, file), JSON.stringify(data, null, 2));
}
const totalMb = Math.floor(node_os_1.default.totalmem() / 1024 / 1024);
const DEFAULT_SETTINGS = {
    language: 'en',
    customServers: [],
    // Standard: ein Viertel des Arbeitsspeichers, mindestens 2 GB, höchstens 6 GB
    memoryMb: Math.min(6144, Math.max(2048, Math.round(totalMb / 4 / 512) * 512)),
    lastVersion: null,
    launcherBehavior: 'hide',
    // leer = Standard-Server (siehe apiUrl())
    apiUrl: '',
    gameWidth: null,
    gameHeight: null,
    randomCape: false,
    fpsBoost: false,
    fpsPreset: 'competitive',
    showPlaytime: true,
    perfWidget: false,
    autoUpdate: false,
};
/** Standard-Cosmetics-Server: beim Entwickeln der Testserver auf dem PC, sonst API_URL (leer = keiner). */
exports.DEFAULT_API_URL = exports.DEV_MODE ? constants_1.LOCAL_API_URL : constants_1.API_URL;
let settings = readJson('launcher.json', DEFAULT_SETTINGS);
if (!(0, i18n_1.isLang)(settings.language))
    settings.language = 'en';
// Früher wurde die Standard-Adresse mitgespeichert – die gilt nicht mehr als eigene Eingabe.
if (settings.apiUrl === 'http://localhost:8787' || settings.apiUrl === exports.DEFAULT_API_URL)
    settings.apiUrl = '';
function getSettings() {
    return settings;
}
/** Adresse des Cosmetics-Servers: selbst eingetragen oder Standard ('' = keiner eingerichtet). */
function apiUrl() {
    return (settings.apiUrl.trim() || exports.DEFAULT_API_URL).replace(/\/+$/, '');
}
function saveSettings(patch) {
    settings = { ...settings, ...patch };
    if (!(0, i18n_1.isLang)(settings.language))
        settings.language = 'en';
    writeJson('launcher.json', settings);
    return settings;
}
let accountsFile = readJson('accounts.json', { accounts: [], selectedId: null, clientId: '' });
if (!accountsFile.clientId) {
    accountsFile.clientId = Buffer.from((0, node_crypto_1.randomUUID)()).toString('base64');
    writeJson('accounts.json', accountsFile);
}
function getAccountsFile() {
    return accountsFile;
}
function saveAccountsFile(update) {
    update(accountsFile);
    writeJson('accounts.json', accountsFile);
    return accountsFile;
}
/** Tokens werden mit dem Windows-Schlüsselspeicher verschlüsselt abgelegt. */
function protect(value) {
    if (electron_1.safeStorage.isEncryptionAvailable())
        return `enc:${electron_1.safeStorage.encryptString(value).toString('base64')}`;
    return `plain:${Buffer.from(value).toString('base64')}`;
}
function unprotect(value) {
    if (!value)
        return null;
    try {
        if (value.startsWith('enc:'))
            return electron_1.safeStorage.decryptString(Buffer.from(value.slice(4), 'base64'));
        if (value.startsWith('plain:'))
            return Buffer.from(value.slice(6), 'base64').toString('utf8');
    }
    catch {
        // z. B. nach Neuinstallation von Windows nicht mehr entschlüsselbar
    }
    return null;
}
let profilesFile = readJson('profiles.json', { profiles: [], activeId: null });
function getProfilesFile() {
    return profilesFile;
}
function saveProfilesFile(update) {
    update(profilesFile);
    writeJson('profiles.json', profilesFile);
    return profilesFile;
}
//# sourceMappingURL=store.js.map
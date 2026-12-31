"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cosmeticsSession = cosmeticsSession;
exports.cosmeticsState = cosmeticsState;
exports.cosmeticModel = cosmeticModel;
exports.equip = equip;
exports.uploadCape = uploadCape;
exports.removeCustomCape = removeCustomCape;
exports.syncLocalCape = syncLocalCape;
exports.news = news;
exports.nameMcCapesState = nameMcCapesState;
exports.officialCapesState = officialCapesState;
exports.chooseCape = chooseCape;
exports.randomCapePick = randomCapePick;
exports.applyRandomCape = applyRandomCape;
exports.enableRandomCape = enableRandomCape;
// Verbindung zum ezclient-Cosmetics-Server (siehe Ordner backend/).
const promises_1 = require("node:fs/promises");
const electron_1 = require("electron");
const node_path_1 = require("node:path");
const node_url_1 = require("node:url");
const i18n_1 = require("../shared/i18n");
const http_1 = require("../core/http");
const microsoft_1 = require("../core/microsoft");
const accounts_1 = require("./accounts");
const store_1 = require("./store");
const t = (key) => (0, i18n_1.translate)((0, store_1.getSettings)().language, key);
const NOTHING = { cape: null, hat: null, face: null, back: null, wings: null, pet: null };
// 11 LOW CLIENT gift capes are bundled with the launcher so the gallery is never empty.
// Equipping/synchronizing them for other players still requires the configured cosmetics server.
const GIFT_CAPES = [
    ['low_gift_royal', 'Royal'], ['low_gift_pulse', 'Pulse'], ['low_gift_nova', 'Nova'],
    ['low_gift_ice', 'Ice'], ['low_gift_shadow', 'Shadow'], ['low_gift_cyber', 'Cyber'],
    ['low_gift_sunset', 'Gün Batımı'], ['low_gift_toxic', 'Toxic'], ['low_gift_galaxy', 'Galaxy'],
    ['low_gift_cherry', 'Cherry'], ['low_gift_aqua', 'Aqua'],
];
const GIFT_CAPE_DIR = electron_1.app.isPackaged
    ? (0, node_path_1.join)(process.resourcesPath, 'cape-assets')
    : (0, node_path_1.join)(__dirname, '..', '..', 'assets', 'capes');
function bundledGiftCapes() {
    return GIFT_CAPES.map(([id, name]) => ({
        id, type: 'cape', rarity: 'common', names: { en: name, tr: name },
        textureUrl: (0, node_url_1.pathToFileURL)((0, node_path_1.join)(GIFT_CAPE_DIR, `${id}.png`)).href,
        modelUrl: null, thumbnailUrl: null,
    }));
}
/** ezclient-Sitzungen je Account und Server-Adresse (gelten 30 Tage, hier nur bis zum Beenden des Launchers gemerkt). */
const sessions = new Map();
/**
 * Sitzung beim Cosmetics-Server. Der Minecraft-Token geht dabei nur an Mojang: Wir melden uns dort mit einer
 * Kennung vom ezclient-Server an, und der fragt bei Mojang nach, wer das war.
 */
async function cosmeticsSession(account) {
    const key = `${account.id}@${(0, store_1.apiUrl)()}`;
    const cached = sessions.get(key);
    if (cached && cached.expiresAt - Date.now() > 24 * 60 * 60 * 1000)
        return cached.token;
    const accessToken = await (0, accounts_1.validMinecraftToken)(account);
    // nach einer Token-Erneuerung stehen Name/UUID frisch in der Account-Datei
    const fresh = (0, store_1.getAccountsFile)().accounts.find((a) => a.id === account.id) ?? account;
    const { serverId } = await (0, http_1.postJson)(`${(0, store_1.apiUrl)()}/api/auth/challenge`, {});
    await (0, microsoft_1.joinSession)(accessToken, fresh.uuid, serverId);
    const session = await (0, http_1.postJson)(`${(0, store_1.apiUrl)()}/api/auth/session`, { name: fresh.name, serverId });
    sessions.set(key, session);
    return session.token;
}
async function authHeaders() {
    const account = (0, accounts_1.selectedAccount)();
    if (!account)
        throw new i18n_1.LocalizedError('cosmetics.loginRequired');
    if (account.type === 'offline') {
        // Nur zum Testen: der Server akzeptiert das nur, wenn er im Testmodus läuft.
        if (!store_1.DEV_MODE)
            throw new i18n_1.LocalizedError('cosmetics.microsoftOnly');
        return { 'X-Dev-Uuid': account.uuid };
    }
    return { Authorization: `Bearer ${await cosmeticsSession(account)}` };
}
async function cosmeticsState() {
    if (!(0, store_1.apiUrl)())
        return { online: false, catalog: bundledGiftCapes(), equipped: { ...NOTHING, cape: (0, store_1.getSettings)().localCape ?? null }, customCape: null, error: null };
    let catalog;
    try {
        const list = await (0, http_1.fetchJson)(`${(0, store_1.apiUrl)()}/api/cosmetics`);
        catalog = list.map((c) => ({
            id: c.id,
            type: c.type,
            rarity: c.rarity ?? 'common',
            names: c.names ?? {},
            textureUrl: (0, store_1.apiUrl)() + c.texture,
            modelUrl: c.model ? (0, store_1.apiUrl)() + c.model : null,
            thumbnailUrl: c.thumbnail ? (0, store_1.apiUrl)() + c.thumbnail : null,
        }));
    }
    catch {
        // The free LOW CLIENT gift capes are independent from the cosmetics service.
        // Keep the gallery and the locally selected cape available if the service is down.
        return { online: false, catalog: bundledGiftCapes(), equipped: { ...NOTHING, cape: (0, store_1.getSettings)().localCape ?? null }, customCape: null, error: null };
    }
    const account = (0, accounts_1.selectedAccount)();
    // Gift capes are always available, including to users without a premium subscription
    // and even before they sign in to a cosmetics account.
    const giftCapes = bundledGiftCapes();
    catalog = [...giftCapes, ...catalog.filter((item) => !giftCapes.some((gift) => gift.id === item.id))];
    if (!account)
        return { online: true, catalog, equipped: { ...NOTHING, cape: (0, store_1.getSettings)().localCape ?? null }, customCape: null, error: null };
    const players = await (0, http_1.fetchJson)(`${(0, store_1.apiUrl)()}/api/players?uuids=${account.uuid}`).catch(() => ({}));
    const { customCape = null, ...slots } = players[account.uuid] ?? NOTHING;
    // A locally selected gift cape takes precedence over server/premium cosmetics.
    const localCape = (0, store_1.getSettings)().localCape;
    if (localCape)
        slots.cape = localCape;
    if (customCape) {
        // eigenes Cape erscheint als erstes Cape im Katalog (Name übersetzt die Oberfläche)
        catalog.unshift({
            id: customCape,
            type: 'cape',
            rarity: 'legendary',
            names: {},
            textureUrl: `${(0, store_1.apiUrl)()}/textures/capes/${customCape}.png`,
            modelUrl: null,
            thumbnailUrl: null,
            custom: true,
        });
    }
    const error = account.type === 'offline' && !store_1.DEV_MODE ? t('cosmetics.microsoftOnly') : null;
    return { online: true, catalog, equipped: { ...NOTHING, ...slots }, customCape, error };
}
/** 3D-Modell eines Cosmetics (JSON) – über den Hauptprozess, weil die Oberfläche keine fremden Server abfragen darf. */
async function cosmeticModel(id) {
    if (!/^[a-z0-9_]+$/.test(id))
        throw new Error('invalid id');
    return (0, http_1.fetchJson)(`${(0, store_1.apiUrl)()}/models/${id}.json`);
}
async function equip(slot, id) {
    await send('/api/me', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ [slot]: id }) });
    return cosmeticsState();
}
/** Fertiges Cape-PNG (2:1) hochladen – der Server zieht es direkt an. */
async function uploadCape(png) {
    await send('/api/me/cape', { method: 'PUT', headers: { 'Content-Type': 'image/png' }, body: png });
    return cosmeticsState();
}
async function removeCustomCape() {
    await send('/api/me/cape', { method: 'DELETE' });
    return cosmeticsState();
}
async function send(path, init, retry = true) {
    try {
        await (0, http_1.fetchJson)(`${(0, store_1.apiUrl)()}${path}`, { ...init, headers: { ...init.headers, ...(await authHeaders()) } });
    }
    catch (e) {
        // Sitzung abgelaufen (z. B. Server neu aufgesetzt) → einmal neu anmelden
        if (e instanceof http_1.HttpError && e.status === 401 && retry && sessions.size) {
            sessions.clear();
            return send(path, init, false);
        }
        if (e instanceof http_1.HttpError)
            throw new i18n_1.LocalizedError('error.server', { details: serverMessage(e) });
        throw e;
    }
}
/** Fehlermeldung aus der Server-Antwort ({"error": "..."}) – sonst Statuscode. */
function serverMessage(e) {
    try {
        return JSON.parse(e.body).error ?? String(e.status);
    }
    catch {
        return e.body || String(e.status);
    }
}
/** Copy the selected bundled cape into the active Minecraft instance for local rendering. */
async function syncLocalCape(gameDir) {
    const id = (0, store_1.getSettings)().localCape;
    if (id === undefined)
        return; // preserve a locally uploaded cape unless the launcher explicitly manages this slot
    const targetDir = (0, node_path_1.join)(gameDir, 'config', 'ezclient');
    const targetCape = (0, node_path_1.join)(targetDir, 'cape.png');
    await (0, promises_1.mkdir)(targetDir, { recursive: true });
    if (id && GIFT_CAPES.some(([giftId]) => giftId === id)) {
        await (0, promises_1.copyFile)((0, node_path_1.join)(GIFT_CAPE_DIR, `${id}.png`), targetCape);
        const props = (0, node_path_1.join)(targetDir, 'look.properties');
        let content = '';
        try {
            content = await (0, promises_1.readFile)(props, 'utf8');
        }
        catch { /* first run */ }
        const lines = content.split(/\r?\n/).filter((line) => line && !line.startsWith('cape='));
        lines.push('cape=local');
        await (0, promises_1.writeFile)(props, `${lines.join('\n')}\n`, 'utf8');
    }
    else {
        // Remove only the local cape selection; keep any other local-look properties.
        const props = (0, node_path_1.join)(targetDir, 'look.properties');
        let content = '';
        try {
            content = await (0, promises_1.readFile)(props, 'utf8');
        }
        catch { /* no file yet */ }
        const lines = content.split(/\r?\n/).filter((line) => line && !line.startsWith('cape='));
        if (lines.length)
            await (0, promises_1.writeFile)(props, `${lines.join('\n')}\n`, 'utf8');
        else
            await (0, promises_1.writeFile)(props, '', 'utf8');
        try {
            await (0, promises_1.rm)(targetCape, { force: true });
        }
        catch { /* ignore */ }
    }
}
async function news() {
    if (!(0, store_1.apiUrl)())
        return bundledNews();
    return (0, http_1.fetchJson)(`${(0, store_1.apiUrl)()}/api/news`).catch(() => bundledNews());
}
/** Ohne Server: die mitgelieferten News (Stand beim Bauen des Launchers). */
async function bundledNews() {
    try {
        return JSON.parse(await (0, promises_1.readFile)((0, node_path_1.join)(__dirname, '..', 'renderer', 'assets', 'news', 'news.json'), 'utf8'));
    }
    catch {
        return [];
    }
}
// ---------- Minecraft-Pelerinen und zufällige Pelerin ----------
const MOJANG_PROFILE_URL = 'https://api.minecraftservices.com/minecraft/profile';
const MOJANG_ACTIVE_CAPE_URL = 'https://api.minecraftservices.com/minecraft/profile/capes/active';
/** Pelerinen-Bilder kommen nur von diesem Host – der Launcher lädt keine beliebigen Adressen. */
const TEXTURE_HOST = 'textures.minecraft.net';
const textureCache = new Map();
/** Bild einer Minecraft-Pelerin als data:-URL (nur von textures.minecraft.net). */
async function textureDataUrl(url) {
    if (!url)
        return null;
    const parsed = new URL(url);
    if (parsed.hostname !== TEXTURE_HOST)
        return null;
    const cached = textureCache.get(url);
    if (cached)
        return cached;
    const res = await fetch(parsed);
    if (!res.ok)
        return null;
    const dataUrl = `data:image/png;base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`;
    textureCache.set(url, dataUrl);
    return dataUrl;
}
/** Alle Pelerinen, die dem gewählten Minecraft-Account gehören (aus dem Mojang-Profil). */
/**
 * Holt die auf NameMC für den ausgewählten Spielernamen gespeicherten Cape-Einträge.
 * NameMC stellt dafür keine stabile öffentliche API bereit; deshalb wird die öffentliche Profilseite
 * gelesen. Die Ergebnisse sind reine Vorschau/Verweise und werden nicht als Mojang-eigene Capes ausgegeben.
 */
async function nameMcCapesState() {
    const account = (0, accounts_1.selectedAccount)();
    if (!account?.name)
        return [];
    const username = account.name.trim();
    if (!/^[A-Za-z0-9_]{1,16}$/.test(username))
        return [];
    const headers = { 'User-Agent': 'LOW-Client/1.0 (Minecraft cape preview)', 'Accept': 'text/html' };
    try {
        const profileResponse = await fetch(`https://namemc.com/profile/${encodeURIComponent(username)}`, { headers, signal: AbortSignal.timeout(10000) });
        if (!profileResponse.ok)
            return [];
        const html = await profileResponse.text();
        const ids = [...new Set([...html.matchAll(/href=["'](?:https?:\/\/namemc\.com)?\/cape\/([a-f0-9]{8,64})["']/gi)].map((m) => m[1]))].slice(0, 24);
        const results = await Promise.all(ids.map(async (id) => {
            try {
                const pageUrl = `https://namemc.com/cape/${id}`;
                const page = await fetch(pageUrl, { headers, signal: AbortSignal.timeout(8000) });
                if (!page.ok)
                    return null;
                const capeHtml = await page.text();
                const match = capeHtml.match(/https?:\/\/texture\.namemc\.com\/[a-z0-9/._-]+\.png(?:\?[^\"'\s<>]*)?/i);
                if (!match)
                    return null;
                const textureUrl = match[0].replace(/&amp;/g, '&');
                // Only allow NameMC's texture host; never pass arbitrary page URLs to the renderer.
                const parsed = new URL(textureUrl);
                if (parsed.hostname !== 'texture.namemc.com')
                    return null;
                const image = await fetch(parsed, { headers: { 'User-Agent': headers['User-Agent'] }, signal: AbortSignal.timeout(8000) });
                if (!image.ok)
                    return null;
                const data = Buffer.from(await image.arrayBuffer());
                if (data.length > 2_000_000)
                    return null;
                const textureData = `data:image/png;base64,${data.toString('base64')}`;
                const title = capeHtml.match(/<title[^>]*>(.*?)<\/title>/is)?.[1]?.replace(/\s+/g, ' ').trim();
                return { id, name: title?.replace(/\s*[-|].*$/, '') || `NameMC Cape ${id.slice(0, 6)}`, textureUrl: textureData, pageUrl };
            }
            catch {
                return null;
            }
        }));
        return results.filter((cape) => cape !== null);
    }
    catch {
        return [];
    }
}
async function officialCapesState() {
    const account = (0, accounts_1.selectedAccount)();
    if (!account || account.type !== 'microsoft')
        return { available: false, capes: [], error: null };
    try {
        const token = await (0, accounts_1.validMinecraftToken)(account);
        const profile = await (0, http_1.fetchJson)(MOJANG_PROFILE_URL, {
            headers: { Authorization: `Bearer ${token}` },
        });
        const capes = await Promise.all((profile.capes ?? []).map(async (c) => ({
            id: c.id,
            alias: c.alias || c.id,
            active: c.state === 'ACTIVE',
            textureUrl: await textureDataUrl(c.url).catch(() => null),
        })));
        return { available: true, capes, error: null };
    }
    catch {
        return { available: false, capes: [], error: t('cosmetics.officialUnavailable') };
    }
}
/** Setzt die aktive Minecraft-Pelerin (mit capeId) oder blendet sie aus (ohne capeId). */
async function setOfficialActive(capeId) {
    const account = (0, accounts_1.selectedAccount)();
    if (!account || account.type !== 'microsoft')
        throw new i18n_1.LocalizedError('cosmetics.microsoftOnly');
    const token = await (0, accounts_1.validMinecraftToken)(account);
    const res = await fetch(MOJANG_ACTIVE_CAPE_URL, {
        method: capeId ? 'PUT' : 'DELETE',
        headers: { Authorization: `Bearer ${token}`, ...(capeId ? { 'Content-Type': 'application/json' } : {}) },
        body: capeId ? JSON.stringify({ capeId }) : undefined,
    });
    if (!res.ok)
        throw new i18n_1.LocalizedError('cosmetics.officialFailed', { status: res.status });
}
/**
 * Eine Pelerin anziehen. Immer nur eine ist sichtbar: entweder eine LOW-Pelerin oder eine Minecraft-Pelerin.
 * Eine Minecraft-Pelerin wird als aktive Pelerin des Mojang-Profils gesetzt (dann sehen sie alle Spieler).
 */
async function chooseCape(choice) {
    // LOW CLIENT gift capes are free local cosmetics. They never require a premium
    // entitlement, a cosmetics-server address, or an authenticated cosmetics session.
    if (choice.kind === 'client' && GIFT_CAPES.some(([id]) => id === choice.id)) {
        // Save locally first: selecting a free gift never depends on Premium, login, or server availability.
        (0, store_1.saveSettings)({ localCape: choice.id, randomCape: false });
        // If a cosmetics server and account are configured, also publish the free selection so other
        // LOW CLIENT players can see it. A failed sync must never undo the local selection.
        const account = (0, accounts_1.selectedAccount)();
        if ((0, store_1.apiUrl)() && account && (account.type === 'microsoft' || store_1.DEV_MODE)) {
            try {
                await send('/api/me', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ cape: choice.id }),
                });
            }
            catch (error) {
                console.warn('[LOW CLIENT] Free cape saved locally; multiplayer sync unavailable:', error);
            }
        }
        return cosmeticsState();
    }
    if (choice.kind === 'none' && !(0, store_1.apiUrl)()) {
        (0, store_1.saveSettings)({ localCape: null, randomCape: false });
        return cosmeticsState();
    }
    if (choice.kind === 'official')
        (0, store_1.saveSettings)({ localCape: null, randomCape: false });
    if (choice.kind === 'none')
        (0, store_1.saveSettings)({ localCape: null, randomCape: false });
    const official = await officialCapesState();
    const active = official.capes.find((c) => c.active);
    const json = { 'Content-Type': 'application/json' };
    if (choice.kind === 'official') {
        if (!official.capes.some((c) => c.id === choice.id))
            throw new i18n_1.LocalizedError('cosmetics.notOwned');
        await setOfficialActive(choice.id);
        if ((0, store_1.apiUrl)())
            await send('/api/me', { method: 'PUT', headers: json, body: JSON.stringify({ cape: null }) });
    }
    else {
        if ((0, store_1.apiUrl)()) {
            await send('/api/me', {
                method: 'PUT',
                headers: json,
                body: JSON.stringify({ cape: choice.kind === 'client' ? choice.id : null }),
            });
        }
        if (active)
            await setOfficialActive(null);
    }
    return cosmeticsState();
}
/** Zufällig eine Pelerin aus allen eigenen wählen: Minecraft-Pelerinen und LOW-Pelerinen (eigene Uploads zählen nicht). */
async function randomCapePick() {
    const [official, state] = await Promise.all([officialCapesState(), cosmeticsState()]);
    const pool = [
        ...official.capes.map((c) => ({ kind: 'official', id: c.id })),
        ...state.catalog
            .filter((c) => c.type === 'cape' && !c.custom)
            .map((c) => ({ kind: 'client', id: c.id })),
    ];
    return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
}
/** Zieht eine neue Zufalls-Pelerin an (beim Spielstart und beim Einschalten). */
async function applyRandomCape() {
    const pick = await randomCapePick();
    if (pick)
        await chooseCape(pick);
}
/** Zufällige Pelerin einschalten und sofort eine anziehen. */
async function enableRandomCape() {
    await applyRandomCape();
    return cosmeticsState();
}
//# sourceMappingURL=cosmetics.js.map
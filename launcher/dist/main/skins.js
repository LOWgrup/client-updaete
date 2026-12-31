"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.lookupSkin = lookupSkin;
exports.saveSkin = saveSkin;
exports.listSkins = listSkins;
exports.removeSkin = removeSkin;
exports.applySkin = applySkin;
// Skins: nach Spielername suchen, in der eigenen Bibliothek speichern und auf den aktiven Account hochladen.
// Quellen: Mojang-API (Name -> UUID), Session-Server (Texturen), Minecraft-Services (Upload).
const promises_1 = require("node:fs/promises");
const node_path_1 = require("node:path");
const i18n_1 = require("../shared/i18n");
const accounts_1 = require("./accounts");
const store_1 = require("./store");
const DIR = (0, node_path_1.join)(store_1.DATA_DIR, 'skins');
const INDEX = (0, node_path_1.join)(DIR, 'index.json');
const NAME = /^[A-Za-z0-9_]{3,16}$/;
const TIMEOUT = 15000;
async function getJson(url) {
    const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT) });
    if (res.status === 204 || res.status === 404)
        return null;
    if (!res.ok)
        throw new Error(`${url}: HTTP ${res.status}`);
    return (await res.json());
}
/** Sucht einen Spieler und liefert seinen Skin (PNG als Base64). */
async function lookupSkin(name) {
    if (!NAME.test(name))
        throw new i18n_1.LocalizedError('skins.invalidName');
    const profile = await getJson(`https://api.mojang.com/users/profiles/minecraft/${encodeURIComponent(name)}`);
    if (!profile)
        throw new i18n_1.LocalizedError('skins.notFound');
    const session = await getJson(`https://sessionserver.mojang.com/session/minecraft/profile/${profile.id}`);
    const prop = session?.properties?.find((p) => p.name === 'textures');
    if (!prop)
        throw new i18n_1.LocalizedError('skins.noSkin');
    const textures = JSON.parse(Buffer.from(prop.value, 'base64').toString('utf8'));
    const skin = textures.textures?.SKIN;
    if (!skin)
        throw new i18n_1.LocalizedError('skins.noSkin');
    const res = await fetch(skin.url, { signal: AbortSignal.timeout(TIMEOUT) });
    if (!res.ok)
        throw new i18n_1.LocalizedError('skins.noSkin');
    const png = Buffer.from(await res.arrayBuffer());
    return {
        uuid: profile.id,
        name: profile.name,
        model: skin.metadata?.model === 'slim' ? 'slim' : 'classic',
        png: png.toString('base64'),
    };
}
async function readIndex() {
    try {
        return JSON.parse(await (0, promises_1.readFile)(INDEX, 'utf8'));
    }
    catch {
        return [];
    }
}
async function writeIndex(list) {
    await (0, promises_1.mkdir)(DIR, { recursive: true });
    await (0, promises_1.writeFile)(INDEX, JSON.stringify(list, null, 2));
}
/** Speichert einen gefundenen Skin in der Bibliothek (ersetzt einen vorhandenen mit gleicher UUID). */
async function saveSkin(name) {
    const found = await lookupSkin(name);
    await (0, promises_1.mkdir)(DIR, { recursive: true });
    await (0, promises_1.writeFile)((0, node_path_1.join)(DIR, `${found.uuid}.png`), Buffer.from(found.png, 'base64'));
    const entry = { uuid: found.uuid, name: found.name, model: found.model, savedAt: Date.now() };
    await writeIndex([entry, ...(await readIndex()).filter((s) => s.uuid !== found.uuid)]);
    return { ...entry, png: found.png };
}
/** Alle gespeicherten Skins, neueste zuerst. */
async function listSkins() {
    const list = await readIndex();
    return Promise.all(list.map(async (s) => ({
        ...s,
        png: await (0, promises_1.readFile)((0, node_path_1.join)(DIR, `${s.uuid}.png`))
            .then((b) => b.toString('base64'))
            .catch(() => null),
    })));
}
async function removeSkin(uuid) {
    await writeIndex((await readIndex()).filter((s) => s.uuid !== uuid));
    await (0, promises_1.rm)((0, node_path_1.join)(DIR, `${uuid}.png`), { force: true });
}
/** Lädt einen gespeicherten Skin auf den aktiven Microsoft-Account hoch. */
async function applySkin(uuid) {
    const account = (0, accounts_1.selectedAccount)();
    if (!account)
        throw new i18n_1.LocalizedError('cosmetics.loginRequired');
    if (account.type === 'offline')
        throw new i18n_1.LocalizedError('skins.offline');
    const entry = (await readIndex()).find((s) => s.uuid === uuid);
    if (!entry)
        throw new i18n_1.LocalizedError('skins.notFound');
    const png = await (0, promises_1.readFile)((0, node_path_1.join)(DIR, `${uuid}.png`));
    const token = await (0, accounts_1.validMinecraftToken)(account);
    const form = new FormData();
    form.append('variant', entry.model);
    form.append('file', new Blob([png], { type: 'image/png' }), `${entry.name}.png`);
    const res = await fetch('https://api.minecraftservices.com/minecraft/profile/skins', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: form,
        signal: AbortSignal.timeout(TIMEOUT),
    });
    if (!res.ok)
        throw new i18n_1.LocalizedError('skins.uploadFailed');
}
//# sourceMappingURL=skins.js.map
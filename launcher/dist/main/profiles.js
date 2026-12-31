"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.profilesState = profilesState;
exports.findProfile = findProfile;
exports.profileFolder = profileFolder;
exports.ensureDefaultProfile = ensureDefaultProfile;
exports.createProfile = createProfile;
exports.updateProfile = updateProfile;
exports.duplicateProfile = duplicateProfile;
exports.deleteProfile = deleteProfile;
exports.setActiveProfile = setActiveProfile;
// Spielprofile (wie bei Lunar): jedes Profil hat seine Minecraft-Version, eigene Mods, Einstellungen und Welten.
// Die Minecraft-Dateien selbst (Libraries, Assets, Java) teilen sich alle Profile einer Version.
const node_crypto_1 = require("node:crypto");
const node_fs_1 = require("node:fs");
const promises_1 = require("node:fs/promises");
const node_path_1 = require("node:path");
const i18n_1 = require("../shared/i18n");
const profile_style_1 = require("../shared/profile-style");
const instances_1 = require("../core/instances");
const store_1 = require("./store");
/** Diese Teile eines Spielordners werden beim Kopieren mitgenommen – keine Welten, Screenshots oder Logs. */
const COPIED_ITEMS = ['mods', 'config', 'resourcepacks', 'shaderpacks', 'options.txt', 'ezclient-index.json'];
function profilesState() {
    const file = (0, store_1.getProfilesFile)();
    return { profiles: file.profiles.map(withStyle), activeId: file.activeId };
}
/** Profile aus älteren Versionen haben noch kein Symbol und keine Farbe. */
function withStyle(p) {
    return { ...p, icon: (0, profile_style_1.cleanProfileIcon)(p.icon), color: (0, profile_style_1.cleanProfileColor)(p.color) };
}
function findProfile(id) {
    const profile = (0, store_1.getProfilesFile)().profiles.find((p) => p.id === id);
    if (!profile)
        throw new i18n_1.LocalizedError('profiles.notFound');
    return profile;
}
/** Spielordner eines Profils (eigene Mods, Welten, Einstellungen). */
function profileFolder(id) {
    return (0, instances_1.instanceDir)(store_1.DATA_DIR, id);
}
function cleanName(name) {
    const trimmed = name.trim();
    if (trimmed.length < 1 || trimmed.length > 32)
        throw new i18n_1.LocalizedError('profiles.nameInvalid');
    return trimmed;
}
/**
 * Legt beim ersten Start die Profile an. Jeder Spielordner aus der Zeit vor den Profilen (einer pro
 * Version) wird als Profil übernommen – nichts geht verloren. Gibt es keinen, entsteht ein Profil
 * für die zuletzt benutzte Version.
 */
function ensureDefaultProfile(versions, lastVersion) {
    if ((0, store_1.getProfilesFile)().profiles.length)
        return;
    const supported = versions.filter((v) => v.ezclient).map((v) => v.id);
    if (!supported.length)
        return;
    const existing = supported.filter((id) => (0, node_fs_1.existsSync)(profileFolder(id)));
    const versionIds = existing.length
        ? existing
        : [lastVersion && supported.includes(lastVersion) ? lastVersion : supported[0]];
    const active = lastVersion && versionIds.includes(lastVersion) ? lastVersion : versionIds[0];
    (0, store_1.saveProfilesFile)((file) => {
        for (const versionId of versionIds) {
            // Alte Ordner behalten ihren Namen als Profil-ID, damit ihre Mods und Welten erhalten bleiben
            const id = existing.includes(versionId) ? versionId : (0, node_crypto_1.randomUUID)();
            file.profiles.push({ id, name: versionId, versionId, memoryMb: null, icon: null, color: null, createdAt: Date.now() });
            if (versionId === active)
                file.activeId = id;
        }
    });
}
function createProfile(input, id = (0, node_crypto_1.randomUUID)()) {
    const profile = {
        id,
        name: cleanName(input.name),
        versionId: input.versionId,
        memoryMb: input.memoryMb,
        icon: (0, profile_style_1.cleanProfileIcon)(input.icon),
        color: (0, profile_style_1.cleanProfileColor)(input.color),
        loader: input.loader ?? null,
        createdAt: Date.now(),
    };
    (0, store_1.saveProfilesFile)((file) => {
        file.profiles.push(profile);
        file.activeId ??= id;
    });
    return profilesState();
}
function updateProfile(id, patch) {
    findProfile(id);
    (0, store_1.saveProfilesFile)((file) => {
        const profile = file.profiles.find((p) => p.id === id);
        if (patch.name !== undefined)
            profile.name = cleanName(patch.name);
        if (patch.versionId !== undefined)
            profile.versionId = patch.versionId;
        if (patch.memoryMb !== undefined)
            profile.memoryMb = patch.memoryMb;
        if (patch.icon !== undefined)
            profile.icon = (0, profile_style_1.cleanProfileIcon)(patch.icon);
        if (patch.color !== undefined)
            profile.color = (0, profile_style_1.cleanProfileColor)(patch.color);
        if (patch.loader !== undefined)
            profile.loader = patch.loader;
    });
    return profilesState();
}
/** Kopiert Mods, Einstellungen und Ressourcenpakete in ein neues Profil; Welten bleiben beim Original. */
async function duplicateProfile(id, name) {
    const source = findProfile(id);
    const copyId = (0, node_crypto_1.randomUUID)();
    const from = profileFolder(source.id);
    if ((0, node_fs_1.existsSync)(from)) {
        const to = profileFolder(copyId);
        await (0, promises_1.mkdir)(to, { recursive: true });
        for (const item of COPIED_ITEMS) {
            const path = (0, node_path_1.join)(from, item);
            if ((0, node_fs_1.existsSync)(path))
                await (0, promises_1.cp)(path, (0, node_path_1.join)(to, item), { recursive: true });
        }
    }
    return createProfile({ name, versionId: source.versionId, memoryMb: source.memoryMb, icon: source.icon, color: source.color }, copyId);
}
/** Löscht das Profil samt Spielordner (Welten und Mods sind dann weg). */
async function deleteProfile(id) {
    findProfile(id);
    (0, store_1.saveProfilesFile)((file) => {
        file.profiles = file.profiles.filter((p) => p.id !== id);
        if (file.activeId === id)
            file.activeId = file.profiles[0]?.id ?? null;
    });
    await (0, promises_1.rm)(profileFolder(id), { recursive: true, force: true });
    return profilesState();
}
function setActiveProfile(id) {
    findProfile(id);
    (0, store_1.saveProfilesFile)((file) => {
        file.activeId = id;
    });
    return profilesState();
}
//# sourceMappingURL=profiles.js.map
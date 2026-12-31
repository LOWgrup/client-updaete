"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createProfileBackup = createProfileBackup;
exports.restoreProfileBackup = restoreProfileBackup;
exports.backupSuggestedName = backupSuggestedName;
const adm_zip_1 = __importDefault(require("adm-zip"));
const node_fs_1 = require("node:fs");
const promises_1 = require("node:fs/promises");
const node_path_1 = require("node:path");
const profiles_1 = require("./profiles");
const FORMAT = 'lowclient-profile-backup';
const FORMAT_VERSION = 1;
const MAX_BACKUP_BYTES = 800 * 1024 * 1024;
const BACKUP_ITEMS = new Set(['mods', 'config', 'resourcepacks', 'shaderpacks', 'saves', 'screenshots', 'options.txt', 'servers.dat', 'servers.dat_old', 'defaultconfigs', 'datapacks', 'schematics', '.lowclient-fps-original.json']);
async function measure(path) {
    const info = await (0, promises_1.stat)(path);
    if (info.isFile())
        return info.size;
    if (!info.isDirectory())
        return 0;
    let total = 0;
    for (const name of await (0, promises_1.readdir)(path))
        total += await measure((0, node_path_1.join)(path, name));
    return total;
}
async function createProfileBackup(profileId, destination) {
    const profile = (0, profiles_1.findProfile)(profileId);
    const source = (0, profiles_1.profileFolder)(profileId);
    const zip = new adm_zip_1.default();
    const contents = [];
    let totalBytes = 0;
    for (const item of await (0, promises_1.readdir)(source).catch(() => [])) {
        if (!BACKUP_ITEMS.has(item))
            continue;
        const full = (0, node_path_1.join)(source, item);
        if (!(0, node_fs_1.existsSync)(full))
            continue;
        totalBytes += await measure(full);
        if (totalBytes > MAX_BACKUP_BYTES)
            throw new Error('Profile backup is larger than 800 MB. Remove large screenshots or worlds, then try again.');
        const info = await (0, promises_1.stat)(full);
        if (info.isDirectory())
            zip.addLocalFolder(full, item);
        else
            zip.addLocalFile(full, '');
        contents.push(item);
    }
    zip.addFile('lowclient-profile.json', Buffer.from(JSON.stringify({
        format: FORMAT,
        formatVersion: FORMAT_VERSION,
        createdAt: Date.now(),
        profile: { name: profile.name, versionId: profile.versionId, memoryMb: profile.memoryMb, icon: profile.icon, color: profile.color, loader: profile.loader ?? null },
        contents,
    }, null, 2), 'utf8'));
    await (0, promises_1.mkdir)((0, node_path_1.dirname)(destination), { recursive: true });
    zip.writeZip(destination);
}
async function restoreProfileBackup(profileId, archivePath) {
    const profile = (0, profiles_1.findProfile)(profileId);
    let zip;
    try {
        zip = new adm_zip_1.default(archivePath);
    }
    catch {
        throw new Error('This file is not a valid LOW CLIENT profile backup.');
    }
    const entries = zip.getEntries();
    const metaEntry = entries.find((entry) => entry.entryName === 'lowclient-profile.json');
    if (!metaEntry)
        throw new Error('LOW CLIENT backup information is missing.');
    let meta;
    try {
        meta = JSON.parse(metaEntry.getData().toString('utf8'));
    }
    catch {
        throw new Error('LOW CLIENT backup information is damaged.');
    }
    if (meta.format !== FORMAT || meta.formatVersion !== FORMAT_VERSION || !Array.isArray(meta.contents))
        throw new Error('Unsupported LOW CLIENT backup version.');
    if (meta.profile?.versionId !== profile.versionId)
        throw new Error(`This backup is for Minecraft ${meta.profile?.versionId ?? 'unknown'}, but the selected profile uses ${profile.versionId}.`);
    let expandedBytes = 0;
    for (const entry of entries) {
        const parts = entry.entryName.replace(/\\/g, '/').split('/');
        if (entry.entryName.startsWith('/') || /^[A-Za-z]:/.test(entry.entryName) || parts.some((part) => part === '..'))
            throw new Error('The backup contains an unsafe file path.');
        if (entry.entryName !== 'lowclient-profile.json' && !BACKUP_ITEMS.has(parts[0]))
            throw new Error('The backup contains an unsupported file.');
        expandedBytes += entry.header.size;
        if (expandedBytes > MAX_BACKUP_BYTES)
            throw new Error('This backup is larger than the 800 MB safety limit.');
    }
    const contents = [...new Set(meta.contents)].filter((item) => typeof item === 'string' && BACKUP_ITEMS.has(item));
    const target = (0, profiles_1.profileFolder)(profileId);
    const staging = await (0, promises_1.mkdtemp)((0, node_path_1.join)((0, node_path_1.dirname)(target), 'backup-restore-'));
    try {
        for (const entry of entries) {
            if (entry.isDirectory || entry.entryName === 'lowclient-profile.json')
                continue;
            const normalized = entry.entryName.replace(/\\/g, '/');
            const dest = (0, node_path_1.resolve)(staging, normalized);
            if (!dest.startsWith((0, node_path_1.resolve)(staging) + node_path_1.sep) && dest !== (0, node_path_1.resolve)(staging))
                throw new Error('The backup contains an unsafe file path.');
            await (0, promises_1.mkdir)((0, node_path_1.dirname)(dest), { recursive: true });
            await (0, promises_1.writeFile)(dest, entry.getData());
        }
        await (0, promises_1.mkdir)(target, { recursive: true });
        for (const item of contents) {
            const staged = (0, node_path_1.join)(staging, item);
            const live = (0, node_path_1.join)(target, item);
            await (0, promises_1.rm)(live, { recursive: true, force: true });
            if ((0, node_fs_1.existsSync)(staged))
                await (0, promises_1.cp)(staged, live, { recursive: true, force: true });
        }
        const saved = meta.profile ?? {};
        const patch = {};
        if (typeof saved.name === 'string')
            patch.name = saved.name;
        if (saved.memoryMb === null || (typeof saved.memoryMb === 'number' && Number.isFinite(saved.memoryMb)))
            patch.memoryMb = saved.memoryMb;
        if (saved.icon === null || typeof saved.icon === 'string')
            patch.icon = saved.icon;
        if (saved.color === null || typeof saved.color === 'string')
            patch.color = saved.color;
        if (saved.loader === null || saved.loader === 'fabric' || saved.loader === 'legacy-fabric' || saved.loader === 'quilt')
            patch.loader = saved.loader;
        if (Object.keys(patch).length)
            (0, profiles_1.updateProfile)(profileId, patch);
    }
    finally {
        await (0, promises_1.rm)(staging, { recursive: true, force: true });
    }
}
function backupSuggestedName(profile) {
    const safeName = profile.name.replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'profile';
    return `LOW-CLIENT-${safeName}-${new Date().toISOString().replace(/[:.]/g, '-')}.zip`;
}
//# sourceMappingURL=profileBackups.js.map
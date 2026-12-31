"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.describeFolder = describeFolder;
exports.findSources = findSources;
exports.importFrom = importFrom;
// Aktarma: ayarlar, modlar, kaynak paketleri, shader'lar, sunucu listesi ve dünyalar başka bir launcher'dan LOW-CLIENT-Profiline kopyalamak.
const adm_zip_1 = __importDefault(require("adm-zip"));
const node_fs_1 = require("node:fs");
const promises_1 = require("node:fs/promises");
const node_path_1 = require("node:path");
const MAX_INSTANCES = 40;
async function names(dir) {
    return (0, promises_1.readdir)(dir).catch(() => []);
}
async function dirs(dir) {
    const out = [];
    for (const n of await names(dir)) {
        if ((await (0, promises_1.stat)((0, node_path_1.join)(dir, n)).catch(() => null))?.isDirectory())
            out.push(n);
    }
    return out;
}
/** Prüft einen Minecraft-Spielordner und zählt, was sich übernehmen lässt. null = nichts Brauchbares. */
async function describeFolder(id, name, dir) {
    if (!(0, node_fs_1.existsSync)(dir))
        return null;
    const mods = (await names((0, node_path_1.join)(dir, 'mods'))).filter((f) => f.toLowerCase().endsWith('.jar')).length;
    const resourcepacks = (await names((0, node_path_1.join)(dir, 'resourcepacks'))).filter((f) => f.toLowerCase().endsWith('.zip')).length;
    const shaders = (await names((0, node_path_1.join)(dir, 'shaderpacks'))).filter((f) => f.toLowerCase().endsWith('.zip')).length;
    let saves = 0;
    for (const w of await dirs((0, node_path_1.join)(dir, 'saves')))
        if ((0, node_fs_1.existsSync)((0, node_path_1.join)(dir, 'saves', w, 'level.dat')))
            saves++;
    const options = (0, node_fs_1.existsSync)((0, node_path_1.join)(dir, 'options.txt'));
    const servers = (0, node_fs_1.existsSync)((0, node_path_1.join)(dir, 'servers.dat'));
    if (!options && !servers && !mods && !resourcepacks && !shaders && !saves)
        return null;
    return { id, name, dir, options, servers, mods, resourcepacks, shaders, saves };
}
/** Sucht installierte Launcher (Windows): Minecraft/TLauncher, Prism, CurseForge, Modrinth App, GDLauncher. */
async function findSources() {
    const appData = process.env.APPDATA ?? '';
    const home = process.env.USERPROFILE ?? '';
    const candidates = [];
    if (appData)
        candidates.push({ name: 'Minecraft (.minecraft)', dir: (0, node_path_1.join)(appData, '.minecraft') });
    const groups = [];
    if (appData) {
        groups.push({ label: 'Prism Launcher', root: (0, node_path_1.join)(appData, 'PrismLauncher', 'instances'), sub: ['minecraft', '.minecraft'] });
        groups.push({ label: 'PolyMC', root: (0, node_path_1.join)(appData, 'PolyMC', 'instances'), sub: ['minecraft', '.minecraft'] });
        groups.push({ label: 'Modrinth App', root: (0, node_path_1.join)(appData, 'ModrinthApp', 'profiles'), sub: [''] });
        groups.push({ label: 'GDLauncher', root: (0, node_path_1.join)(appData, 'gdlauncher_next', 'instances'), sub: [''] });
    }
    if (home)
        groups.push({ label: 'CurseForge', root: (0, node_path_1.join)(home, 'curseforge', 'minecraft', 'Instances'), sub: [''] });
    for (const g of groups) {
        for (const inst of (await dirs(g.root)).slice(0, MAX_INSTANCES)) {
            const base = (0, node_path_1.join)(g.root, inst);
            const sub = g.sub.find((s) => (0, node_fs_1.existsSync)((0, node_path_1.join)(base, s, 'mods')) || (0, node_fs_1.existsSync)((0, node_path_1.join)(base, s, 'options.txt'))) ?? g.sub[0];
            candidates.push({ name: `${g.label}: ${inst}`, dir: (0, node_path_1.join)(base, sub) });
        }
    }
    const found = [];
    for (const [i, c] of candidates.entries()) {
        const d = await describeFolder(`src${i}`, c.name, c.dir);
        if (d)
            found.push(d);
    }
    return found;
}
/** Kopiert die gewählten Teile aus `source` in den Spielordner `gameDir` des Profils. */
async function importFrom(source, gameDir, inst, what) {
    const result = { options: false, servers: false, mods: 0, modsSkipped: 0, resourcepacks: 0, shaders: 0, saves: 0 };
    await (0, promises_1.mkdir)(gameDir, { recursive: true });
    if (what.includes('options') && (0, node_fs_1.existsSync)((0, node_path_1.join)(source, 'options.txt'))) {
        const target = (0, node_path_1.join)(gameDir, 'options.txt');
        if ((0, node_fs_1.existsSync)(target))
            await (0, promises_1.copyFile)(target, `${target}.bak`);
        await (0, promises_1.copyFile)((0, node_path_1.join)(source, 'options.txt'), target);
        result.options = true;
    }
    if (what.includes('servers') && (0, node_fs_1.existsSync)((0, node_path_1.join)(source, 'servers.dat'))) {
        const target = (0, node_path_1.join)(gameDir, 'servers.dat');
        if ((0, node_fs_1.existsSync)(target))
            await (0, promises_1.copyFile)(target, `${target}.bak`);
        await (0, promises_1.copyFile)((0, node_path_1.join)(source, 'servers.dat'), target);
        result.servers = true;
    }
    if (what.includes('mods')) {
        const ok = [];
        for (const f of (await names((0, node_path_1.join)(source, 'mods'))).filter((n) => n.toLowerCase().endsWith('.jar'))) {
            const full = (0, node_path_1.join)(source, 'mods', f);
            let fabric = false;
            try {
                fabric = !!new adm_zip_1.default(full).getEntry('fabric.mod.json');
            }
            catch {
                fabric = false;
            }
            if (fabric && !inst.present('mod', f))
                ok.push(full);
            else
                result.modsSkipped++;
        }
        for (const full of ok) {
            try {
                result.mods += await inst.importFiles('mod', [full]);
            }
            catch {
                result.modsSkipped++;
            }
        }
    }
    for (const [key, folder, type] of [
        ['resourcepacks', 'resourcepacks', 'resourcepack'],
        ['shaders', 'shaderpacks', 'shader'],
    ]) {
        if (!what.includes(key))
            continue;
        for (const f of (await names((0, node_path_1.join)(source, folder))).filter((n) => n.toLowerCase().endsWith('.zip'))) {
            if (inst.present(type, f))
                continue;
            try {
                result[key] += await inst.importFiles(type, [(0, node_path_1.join)(source, folder, f)]);
            }
            catch {
                // beschädigte Datei überspringen
            }
        }
    }
    if (what.includes('saves')) {
        await (0, promises_1.mkdir)((0, node_path_1.join)(gameDir, 'saves'), { recursive: true });
        for (const w of await dirs((0, node_path_1.join)(source, 'saves'))) {
            if (!(0, node_fs_1.existsSync)((0, node_path_1.join)(source, 'saves', w, 'level.dat')))
                continue;
            const target = (0, node_path_1.join)(gameDir, 'saves', w);
            if ((0, node_fs_1.existsSync)(target))
                continue;
            await (0, promises_1.cp)((0, node_path_1.join)(source, 'saves', w), target, { recursive: true });
            result.saves++;
        }
    }
    return result;
}
//# sourceMappingURL=launcherImport.js.map
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.describeFolder = describeFolder;
exports.findSources = findSources;
exports.importFrom = importFrom;
// Safe, real-file importer for common Minecraft launchers.
const adm_zip_1 = __importDefault(require("adm-zip"));
const node_fs_1 = require("node:fs");
const promises_1 = require("node:fs/promises");
const node_path_1 = require("node:path");
const MAX_INSTANCES = 80;
async function names(dir) { return (0, promises_1.readdir)(dir).catch(() => []); }
async function dirs(dir) {
    const out = [];
    for (const n of await names(dir))
        if ((await (0, promises_1.stat)((0, node_path_1.join)(dir, n)).catch(() => null))?.isDirectory())
            out.push(n);
    return out;
}
async function countFiles(dir, extensions) {
    let count = 0;
    for (const n of await names(dir)) {
        const p = (0, node_path_1.join)(dir, n);
        const st = await (0, promises_1.stat)(p).catch(() => null);
        if (st?.isFile() && (!extensions || extensions.some(e => n.toLowerCase().endsWith(e))))
            count++;
    }
    return count;
}
async function describeFolder(id, name, dir) {
    if (!(0, node_fs_1.existsSync)(dir))
        return null;
    const mods = await countFiles((0, node_path_1.join)(dir, 'mods'), ['.jar']);
    const resourcepacks = await countFiles((0, node_path_1.join)(dir, 'resourcepacks'), ['.zip']);
    const shaders = await countFiles((0, node_path_1.join)(dir, 'shaderpacks'), ['.zip']);
    const saves = (await dirs((0, node_path_1.join)(dir, 'saves'))).filter(w => (0, node_fs_1.existsSync)((0, node_path_1.join)(dir, 'saves', w, 'level.dat'))).length;
    const screenshots = await countFiles((0, node_path_1.join)(dir, 'screenshots'));
    const config = (await dirs((0, node_path_1.join)(dir, 'config'))).length;
    const options = (0, node_fs_1.existsSync)((0, node_path_1.join)(dir, 'options.txt'));
    const servers = (0, node_fs_1.existsSync)((0, node_path_1.join)(dir, 'servers.dat'));
    const hasConfig = (0, node_fs_1.existsSync)((0, node_path_1.join)(dir, 'config')) || (0, node_fs_1.existsSync)((0, node_path_1.join)(dir, 'optionsof.txt')) || (0, node_fs_1.existsSync)((0, node_path_1.join)(dir, 'optionsshaders.txt'));
    if (!options && !servers && !mods && !resourcepacks && !shaders && !saves && !screenshots && !hasConfig)
        return null;
    return { id, name, dir, options, servers, mods, resourcepacks, shaders, saves, configs: hasConfig ? Math.max(1, config) : 0, screenshots };
}
/** Only reports profiles backed by real directories; no synthetic launcher/profile entries. */
async function findSources() {
    const appData = process.env.APPDATA ?? '';
    const local = process.env.LOCALAPPDATA ?? '';
    const home = process.env.USERPROFILE ?? '';
    const candidates = [];
    const add = (name, dir) => candidates.push({ name, dir });
    if (appData)
        add('Minecraft: .minecraft', (0, node_path_1.join)(appData, '.minecraft'));
    if (home)
        add('TLauncher: .minecraft', (0, node_path_1.join)(home, 'AppData', 'Roaming', '.minecraft'));
    const groups = [];
    if (appData) {
        groups.push({ label: 'Prism Launcher', root: (0, node_path_1.join)(appData, 'PrismLauncher', 'instances'), sub: ['.minecraft', 'minecraft'] }, { label: 'MultiMC', root: (0, node_path_1.join)(appData, 'MultiMC', 'instances'), sub: ['.minecraft', 'minecraft'] }, { label: 'MultiMC', root: (0, node_path_1.join)(home, 'MultiMC', 'instances'), sub: ['.minecraft', 'minecraft'] }, { label: 'PolyMC', root: (0, node_path_1.join)(appData, 'PolyMC', 'instances'), sub: ['.minecraft', 'minecraft'] }, { label: 'Modrinth App', root: (0, node_path_1.join)(appData, 'ModrinthApp', 'profiles'), sub: [''] }, { label: 'Modrinth App', root: (0, node_path_1.join)(local, 'ModrinthApp', 'profiles'), sub: [''] }, { label: 'GDLauncher', root: (0, node_path_1.join)(appData, 'gdlauncher_next', 'instances'), sub: [''] });
    }
    if (home)
        groups.push({ label: 'CurseForge', root: (0, node_path_1.join)(home, 'curseforge', 'minecraft', 'Instances'), sub: [''] });
    if (local) {
        groups.push({ label: 'CurseForge', root: (0, node_path_1.join)(local, 'CurseForge', 'Minecraft', 'Instances'), sub: [''] }, { label: 'Lunar Client', root: (0, node_path_1.join)(local, 'LunarClient', 'profiles'), sub: [''] });
    }
    for (const g of groups) {
        for (const inst of (await dirs(g.root)).slice(0, MAX_INSTANCES)) {
            const base = (0, node_path_1.join)(g.root, inst);
            const sub = g.sub.find(s => (0, node_fs_1.existsSync)((0, node_path_1.join)(base, s, 'mods')) || (0, node_fs_1.existsSync)((0, node_path_1.join)(base, s, 'options.txt'))) ?? g.sub[0];
            add(`${g.label}: ${inst}`, (0, node_path_1.join)(base, sub));
        }
    }
    const found = [];
    const seen = new Set();
    for (const [i, c] of candidates.entries()) {
        const key = c.dir.toLowerCase();
        if (seen.has(key))
            continue;
        seen.add(key);
        const d = await describeFolder(`src${i}`, c.name, c.dir);
        if (d)
            found.push(d);
    }
    return found;
}
async function copyNewFile(source, target) {
    await (0, promises_1.mkdir)((0, node_path_1.join)(target, '..'), { recursive: true });
    if ((0, node_fs_1.existsSync)(target))
        return false;
    await (0, promises_1.copyFile)(source, target, 1); // COPYFILE_EXCL: never overwrite.
    return true;
}
async function copyNewTree(source, target) {
    if ((0, node_fs_1.existsSync)(target))
        return false;
    await (0, promises_1.mkdir)((0, node_path_1.join)(target, '..'), { recursive: true });
    await (0, promises_1.cp)(source, target, { recursive: true, errorOnExist: true, force: false });
    return true;
}
async function importFrom(source, gameDir, inst, what) {
    const result = { options: false, servers: false, mods: 0, modsSkipped: 0, resourcepacks: 0, shaders: 0, saves: 0, configs: 0, screenshots: 0, conflicts: [] };
    await (0, promises_1.mkdir)(gameDir, { recursive: true });
    for (const [key, file] of [['options', 'options.txt'], ['servers', 'servers.dat']]) {
        if (what.includes(key) && (0, node_fs_1.existsSync)((0, node_path_1.join)(source, file))) {
            try {
                result[key] = await copyNewFile((0, node_path_1.join)(source, file), (0, node_path_1.join)(gameDir, file));
            }
            catch {
                result.conflicts.push(file);
            }
        }
    }
    if (what.includes('mods')) {
        for (const f of (await names((0, node_path_1.join)(source, 'mods'))).filter(n => n.toLowerCase().endsWith('.jar'))) {
            const full = (0, node_path_1.join)(source, 'mods', f);
            try {
                const fabric = !!new adm_zip_1.default(full).getEntry('fabric.mod.json');
                if (!fabric || inst.present('mod', f)) {
                    result.modsSkipped++;
                    if (inst.present('mod', f))
                        result.conflicts.push(`mods/${f}`);
                    continue;
                }
                result.mods += await inst.importFiles('mod', [full]);
            }
            catch {
                result.modsSkipped++;
            }
        }
    }
    for (const [key, folder, type] of [['resourcepacks', 'resourcepacks', 'resourcepack'], ['shaders', 'shaderpacks', 'shader']]) {
        if (!what.includes(key))
            continue;
        for (const f of (await names((0, node_path_1.join)(source, folder))).filter(n => n.toLowerCase().endsWith('.zip'))) {
            if (inst.present(type, f)) {
                result.conflicts.push(`${folder}/${f}`);
                continue;
            }
            try {
                result[key] += await inst.importFiles(type, [(0, node_path_1.join)(source, folder, f)]);
            }
            catch {
                result.conflicts.push(`${folder}/${f}`);
            }
        }
    }
    if (what.includes('saves'))
        for (const w of await dirs((0, node_path_1.join)(source, 'saves'))) {
            if (!(0, node_fs_1.existsSync)((0, node_path_1.join)(source, 'saves', w, 'level.dat')))
                continue;
            try {
                if (await copyNewTree((0, node_path_1.join)(source, 'saves', w), (0, node_path_1.join)(gameDir, 'saves', w)))
                    result.saves++;
                else
                    result.conflicts.push(`saves/${w}`);
            }
            catch {
                result.conflicts.push(`saves/${w}`);
            }
        }
    if (what.includes('configs'))
        for (const folder of ['config', 'defaultconfigs']) {
            for (const name of await names((0, node_path_1.join)(source, folder))) {
                const from = (0, node_path_1.join)(source, folder, name), to = (0, node_path_1.join)(gameDir, folder, name);
                try {
                    const st = await (0, promises_1.stat)(from).catch(() => null);
                    if (!st)
                        continue;
                    const copied = st.isDirectory() ? await copyNewTree(from, to) : await copyNewFile(from, to);
                    if (copied)
                        result.configs++;
                    else
                        result.conflicts.push(`${folder}/${name}`);
                }
                catch {
                    result.conflicts.push(`${folder}/${name}`);
                }
            }
        }
    if (what.includes('screenshots'))
        for (const f of await names((0, node_path_1.join)(source, 'screenshots'))) {
            const from = (0, node_path_1.join)(source, 'screenshots', f);
            const st = await (0, promises_1.stat)(from).catch(() => null);
            if (!st?.isFile())
                continue;
            try {
                if (await copyNewFile(from, (0, node_path_1.join)(gameDir, 'screenshots', f)))
                    result.screenshots++;
                else
                    result.conflicts.push(`screenshots/${f}`);
            }
            catch {
                result.conflicts.push(`screenshots/${f}`);
            }
        }
    return result;
}
//# sourceMappingURL=launcherImport.js.map
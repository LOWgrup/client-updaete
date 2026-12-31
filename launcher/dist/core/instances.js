"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.instanceDir = instanceDir;
exports.writeDefaultOptions = writeDefaultOptions;
exports.applyFpsBoost = applyFpsBoost;
exports.restoreFpsBoost = restoreFpsBoost;
exports.openInstance = openInstance;
exports.ezclientJava = ezclientJava;
exports.ownModCurrent = ownModCurrent;
exports.ezclientVersions = ezclientVersions;
// Jedes Spielprofil bekommt einen eigenen Spielordner (eigene Mods, Welten, Einstellungen).
const adm_zip_1 = __importDefault(require("adm-zip"));
const node_crypto_1 = require("node:crypto");
const node_fs_1 = require("node:fs");
const promises_1 = require("node:fs/promises");
const node_path_1 = require("node:path");
const i18n_1 = require("../shared/i18n");
const http_1 = require("./http");
const modrinth_1 = require("./modrinth");
const FOLDERS = { mod: 'mods', resourcepack: 'resourcepacks', shader: 'shaderpacks' };
/** Mods, die ezclient automatisch mitinstalliert (Performance + Grundlagen). */
/** Sık kullanılan kütüphaneler, küçük kolaylık modları ve ek FPS modları (Modrinth slug). */
const LIBRARIES = ['cloth-config', 'yacl', 'architectury-api', 'fabric-language-kotlin'];
const QOL = ['appleskin', 'mouse-tweaks', 'shulkerboxtooltip'];
const PERF_MORE = ['badoptimizations', 'ebe', 'cull-leaves', 'scalablelux'];
const PACK = {
    fabric: ['fabric-api', 'sodium', 'lithium', 'ferrite-core', 'modmenu', 'iris', ...LIBRARIES, ...QOL],
    'legacy-fabric': ['legacy-fabric-api'],
    quilt: ['quilted-fabric-api', 'sodium', 'lithium', 'ferrite-core', 'modmenu', 'iris', ...LIBRARIES, ...QOL],
};
/**
 * Zusätzlich nur mit „FPS Boost“ (Modrinth-Slugs): Entity Culling, ImmediatelyFast, Dynamic FPS,
 * Sodium Extra, More Culling, ModernFix, Noisium (schnelleres Laden) und Krypton (Netzwerk).
 * Gibt es für eine Version keinen Build, wird die Mod übersprungen.
 */
const FPS_BOOST_EXTRA = {
    fabric: ['entityculling', 'immediatelyfast', 'dynamic-fps', 'sodium-extra', 'moreculling', 'modernfix', 'noisium', 'krypton', ...PERF_MORE],
    'legacy-fabric': [],
    quilt: ['entityculling', 'immediatelyfast', 'dynamic-fps', 'sodium-extra', 'moreculling', 'modernfix', 'noisium', 'krypton', ...PERF_MORE],
};
function instanceDir(dataDir, profileId) {
    return (0, node_path_1.join)(dataDir, 'instances', profileId);
}
/**
 * Neue Spielordner bekommen eine options.txt mit der Sprache des Launchers und ohne
 * Tutorial-/Einführungshinweise. Bestehende Einstellungen werden nie überschrieben.
 */
async function writeDefaultOptions(dir, minecraftLang) {
    const file = (0, node_path_1.join)(dir, 'options.txt');
    if ((0, node_fs_1.existsSync)(file))
        return;
    await (0, promises_1.mkdir)(dir, { recursive: true });
    await (0, promises_1.writeFile)(file, `lang:${minecraftLang}\ntutorialStep:none\nonboardAccessibility:false\n`);
}
/** LOW CLIENT FPS profiles. Only graphics values in this profile's options.txt are changed. */
const FPS_BOOST_PROFILES = {
    competitive: {
        graphicsMode: '0', fancyGraphics: 'false', clouds: 'false', renderDistance: '6', particles: '2', entityShadows: 'false',
        biomeBlendRadius: '0', mipmapLevels: '0', ao: 'false', enableVsync: 'false',
        maxFps: '260', simulationDistance: '5', entityDistanceScaling: '0.5',
        useVbo: 'true', fboEnable: 'true', showAutosaveIndicator: 'false', reducedDebugInfo: 'false',
    },
    balanced: {
        graphicsMode: '0', fancyGraphics: 'false', clouds: 'false', renderDistance: '10', particles: '1', entityShadows: 'false',
        biomeBlendRadius: '2', mipmapLevels: '2', ao: 'false', enableVsync: 'false',
        maxFps: '240', simulationDistance: '8', entityDistanceScaling: '0.75',
        useVbo: 'true', fboEnable: 'true', showAutosaveIndicator: 'false', reducedDebugInfo: 'false',
    },
    'low-end': {
        graphicsMode: '0', fancyGraphics: 'false', clouds: 'false', renderDistance: '4', particles: '2', entityShadows: 'false',
        biomeBlendRadius: '0', mipmapLevels: '0', ao: 'false', enableVsync: 'false',
        maxFps: '180', simulationDistance: '4', entityDistanceScaling: '0.5',
        useVbo: 'true', fboEnable: 'true', showAutosaveIndicator: 'false', reducedDebugInfo: 'false',
    },
};
/** FPS Boost: writes the selected LOW CLIENT profile while preserving every unrelated options.txt line. */
const FPS_BOOST_BACKUP = 'options.lowclient-fps-backup.txt';
async function applyFpsBoost(dir, preset = 'competitive') {
    const options = FPS_BOOST_PROFILES[preset] ?? FPS_BOOST_PROFILES.competitive;
    const file = (0, node_path_1.join)(dir, 'options.txt');
    const backup = (0, node_path_1.join)(dir, FPS_BOOST_BACKUP);
    // Keep the player's original graphics settings exactly once. Repeated launches must
    // never replace the backup with already-optimized values.
    if ((0, node_fs_1.existsSync)(file) && !(0, node_fs_1.existsSync)(backup))
        await (0, promises_1.copyFile)(file, backup);
    const lines = (0, node_fs_1.existsSync)(file) ? (await (0, promises_1.readFile)(file, 'utf8')).split(/\r?\n/).filter((line) => line !== '') : [];
    const done = new Set();
    const out = lines.map((line) => {
        const key = line.split(':')[0];
        if (!Object.hasOwn(options, key))
            return line;
        done.add(key);
        return `${key}:${options[key]}`;
    });
    for (const [key, value] of Object.entries(options)) {
        if (!done.has(key))
            out.push(`${key}:${value}`);
    }
    await (0, promises_1.mkdir)(dir, { recursive: true });
    await (0, promises_1.writeFile)(file, out.join('\n') + '\n');
}
/** Restore the player's pre-boost options when FPS Boost is disabled. */
async function restoreFpsBoost(dir) {
    const file = (0, node_path_1.join)(dir, 'options.txt');
    const backup = (0, node_path_1.join)(dir, FPS_BOOST_BACKUP);
    if (!(0, node_fs_1.existsSync)(backup))
        return false;
    await (0, promises_1.copyFile)(backup, file);
    await (0, promises_1.rm)(backup, { force: true });
    return true;
}
const baseName = (file) => file.replace(/\.disabled$/, '');
class Instance {
    dir;
    mcVersion;
    loader;
    indexFile;
    constructor(dir, mcVersion, loader) {
        this.dir = dir;
        this.mcVersion = mcVersion;
        this.loader = loader;
        this.indexFile = (0, node_path_1.join)(dir, 'ezclient-index.json');
    }
    async readIndex() {
        try {
            return JSON.parse(await (0, promises_1.readFile)(this.indexFile, 'utf8'));
        }
        catch {
            return { files: {} };
        }
    }
    async writeIndex(index) {
        await (0, promises_1.mkdir)(this.dir, { recursive: true });
        await (0, promises_1.writeFile)(this.indexFile, JSON.stringify(index, null, 2));
    }
    folder(type) {
        return (0, node_path_1.join)(this.dir, FOLDERS[type]);
    }
    /** Ist die Datei noch da (aktiv oder deaktiviert)? */
    present(type, file) {
        const path = (0, node_path_1.join)(this.folder(type), file);
        return (0, node_fs_1.existsSync)(path) || (0, node_fs_1.existsSync)(`${path}.disabled`);
    }
    async list(type) {
        const index = await this.readIndex();
        const files = await (0, promises_1.readdir)(this.folder(type)).catch(() => []);
        return files
            .filter((f) => /\.(jar|zip)(\.disabled)?$/.test(f))
            .map((file) => {
            const meta = index.files[baseName(file)];
            return {
                file,
                title: meta?.title ?? baseName(file),
                enabled: !file.endsWith('.disabled'),
                source: meta?.source ?? 'unknown',
                projectId: meta?.projectId ?? null,
                iconUrl: meta?.iconUrl ?? null,
            };
        })
            .sort((a, b) => a.title.localeCompare(b.title));
    }
    /** Entfernt alle Dateien eines Projekts (alte Versionen beim Update). */
    async removeProject(index, type, projectId) {
        let disabled = false;
        for (const [file, meta] of Object.entries(index.files)) {
            if (meta.projectId !== projectId)
                continue;
            const path = (0, node_path_1.join)(this.folder(type), file);
            if ((0, node_fs_1.existsSync)(`${path}.disabled`))
                disabled = true;
            await (0, promises_1.rm)(path, { force: true });
            await (0, promises_1.rm)(`${path}.disabled`, { force: true });
            delete index.files[file];
        }
        return disabled;
    }
    async installVersions(type, versions, source) {
        const index = await this.readIndex();
        for (const version of versions) {
            const file = (0, modrinth_1.primaryFile)(version);
            const found = Object.entries(index.files).find(([, m]) => m.projectId === version.project_id);
            const current = found?.[1];
            // Gleiche Version, aber Datei fehlt (z. B. gelöscht)? Dann wird sie neu geladen.
            if (current?.versionId === version.id && found && this.present(type, found[0]))
                continue;
            const project = await (0, modrinth_1.getProject)(version.project_id).catch(() => null);
            // Abhängigkeiten, die der Nutzer schon selbst installiert hat, behalten ihre Herkunft.
            const keepSource = current && current.source === 'user' ? 'user' : source;
            const wasDisabled = await this.removeProject(index, type, version.project_id);
            const target = (0, node_path_1.join)(this.folder(type), file.filename);
            await (0, http_1.downloadFile)({ url: file.url, path: target, sha1: file.hashes.sha1, size: file.size });
            if (wasDisabled)
                await (0, promises_1.rename)(target, `${target}.disabled`);
            index.files[file.filename] = {
                projectId: version.project_id,
                versionId: version.id,
                title: project?.title ?? file.filename,
                iconUrl: project?.icon_url ?? null,
                source: keepSource,
            };
        }
        await this.writeIndex(index);
    }
    /**
     * Kopiert Dateien von der eigenen Festplatte in den Ordner des Profils (Mods als .jar mit fabric.mod.json,
     * Pakete als .zip). Ungültige oder doppelte Dateien brechen den ganzen Import ab, bevor etwas kopiert wird.
     */
    async importFiles(type, sources) {
        const ext = type === 'mod' ? '.jar' : '.zip';
        const plan = [];
        for (const src of sources) {
            const file = (0, node_path_1.basename)(src);
            const bad = () => new i18n_1.LocalizedError('mods.importBadFile', { name: file });
            if (!file.toLowerCase().endsWith(ext))
                throw bad();
            let zip;
            try {
                zip = new adm_zip_1.default(src);
            }
            catch {
                throw bad();
            }
            let title = file.slice(0, -ext.length);
            if (type === 'mod') {
                const entry = zip.getEntry('fabric.mod.json');
                if (!entry)
                    throw bad();
                try {
                    title = JSON.parse(entry.getData().toString('utf8')).name || title;
                }
                catch {
                    throw bad();
                }
            }
            if (this.present(type, file) || plan.some((p) => p.file === file))
                throw new i18n_1.LocalizedError('mods.importExists', { name: file });
            plan.push({ src, file, title });
        }
        await (0, promises_1.mkdir)(this.folder(type), { recursive: true });
        const index = await this.readIndex();
        for (const { src, file, title } of plan) {
            await (0, promises_1.copyFile)(src, (0, node_path_1.join)(this.folder(type), file));
            index.files[file] = { projectId: null, versionId: null, title, iconUrl: null, source: 'user' };
        }
        await this.writeIndex(index);
        return plan.length;
    }
    async install(type, projectId) {
        const versions = await (0, modrinth_1.resolveWithDependencies)(projectId, this.mcVersion, (0, modrinth_1.loadersFor)(type, this.loader));
        // Das gewählte Projekt zählt als "user", mitgezogene Abhängigkeiten ebenfalls.
        await this.installVersions(type, versions, 'user');
    }
    async remove(type, file) {
        const index = await this.readIndex();
        await (0, promises_1.rm)((0, node_path_1.join)(this.folder(type), file), { force: true });
        delete index.files[baseName(file)];
        await this.writeIndex(index);
    }
    async toggle(type, file) {
        const path = (0, node_path_1.join)(this.folder(type), file);
        await (0, promises_1.rename)(path, file.endsWith('.disabled') ? path.replace(/\.disabled$/, '') : `${path}.disabled`);
    }
    /**
     * Hält das ezclient-Paket aktuell: Performance-Mods von Modrinth + unsere eigene Mod.
     * Ohne Internet wird einfach mit dem gestartet, was schon da ist.
     */
    async syncPack(clientModsDir, log, fpsBoost = false) {
        if (!this.loader)
            return;
        await (0, promises_1.mkdir)(this.folder('mod'), { recursive: true });
        await this.syncOwnMod(clientModsDir);
        const index = await this.readIndex();
        const hourAgo = Date.now() - 60 * 60 * 1000;
        const slugs = [...PACK[this.loader], ...(fpsBoost ? FPS_BOOST_EXTRA[this.loader] : [])];
        const key = slugs.join(',');
        // Schneller Weg: Liste unverändert, alle Pack-Mods sind noch da und wurden vor Kurzem geprüft.
        // Fehlt eine Datei oder wurde die Liste geändert, wird sofort vollständig geprüft.
        const allPresent = Object.entries(index.files)
            .filter(([, m]) => m.source === 'pack')
            .every(([file]) => this.present('mod', file));
        if (allPresent && index.packCheckedAt && index.packCheckedAt > hourAgo && index.packFpsBoost === fpsBoost && index.packKey === key)
            return;
        const loaders = (0, modrinth_1.loadersFor)('mod', this.loader);
        const versions = [];
        let complete = true;
        for (const slug of slugs) {
            try {
                const v = await (0, modrinth_1.latestVersion)(slug, this.mcVersion, loaders);
                if (v)
                    versions.push(v);
                else
                    log(`[LOW CLIENT] ${slug} has no build for ${this.mcVersion}`);
            }
            catch (e) {
                complete = false;
                log(`[LOW CLIENT] Could not check ${slug}: ${e.message}`);
            }
        }
        try {
            await this.installVersions('mod', versions, 'pack');
            const updated = await this.readIndex();
            updated.packCheckedAt = Date.now();
            updated.packFpsBoost = fpsBoost;
            // Nur vollständige Prüfungen merken; sonst wird beim nächsten Start erneut versucht.
            updated.packKey = complete ? key : undefined;
            await this.writeIndex(updated);
        }
        catch (e) {
            log(`[LOW CLIENT] Pack update failed: ${e.message}`);
        }
    }
    /** Kopiert die mitgelieferte ezclient-Mod (falls es eine für diese Version gibt) in den mods-Ordner. */
    async syncOwnMod(clientModsDir) {
        const sourceDir = (0, node_path_1.join)(clientModsDir, this.mcVersion);
        const jar = (await (0, promises_1.readdir)(sourceDir).catch(() => [])).find((f) => f.endsWith('.jar'));
        const index = await this.readIndex();
        const old = Object.entries(index.files).filter(([, m]) => m.source === 'ezclient');
        if (!jar) {
            for (const [file] of old) {
                await (0, promises_1.rm)((0, node_path_1.join)(this.folder('mod'), file), { force: true });
                delete index.files[file];
            }
            await this.writeIndex(index);
            return;
        }
        const source = (0, node_path_1.join)(sourceDir, jar);
        const target = (0, node_path_1.join)(this.folder('mod'), jar);
        const sha1 = async (p) => (0, node_crypto_1.createHash)('sha1').update(await (0, promises_1.readFile)(p)).digest('hex');
        if ((0, node_fs_1.existsSync)(target) && (await sha1(source)) === (await sha1(target)))
            return;
        for (const [file] of old) {
            await (0, promises_1.rm)((0, node_path_1.join)(this.folder('mod'), file), { force: true });
            delete index.files[file];
        }
        await (0, promises_1.copyFile)(source, target);
        index.files[jar] = { projectId: 'ezclient', versionId: null, title: 'LOW CLIENT', iconUrl: null, source: 'ezclient' };
        await this.writeIndex(index);
    }
}
function openInstance(dataDir, profileId, mcVersion, loader) {
    return new Instance(instanceDir(dataDir, profileId), mcVersion, loader);
}
/** Mindest-Java der ezclient-Mod für eine Version (aus ihrer fabric.mod.json, 0 = keine Angabe). */
async function ezclientJava(clientModsDir, mcVersion) {
    const dir = (0, node_path_1.join)(clientModsDir, mcVersion);
    const jar = (await (0, promises_1.readdir)(dir).catch(() => [])).find((f) => f.endsWith('.jar'));
    if (!jar)
        return 0;
    try {
        const entry = new adm_zip_1.default((0, node_path_1.join)(dir, jar)).getEntry('fabric.mod.json');
        const java = JSON.parse(entry?.getData().toString('utf8') ?? '{}')?.depends?.java;
        return Number(/(\d+)/.exec(String(java ?? ''))?.[1] ?? 0);
    }
    catch {
        return 0;
    }
}
/** Ist die mitgelieferte LOW-CLIENT-Mod für diese Version schon aktuell im Spielordner des Profils? */
async function ownModCurrent(dataDir, profileId, clientModsDir, mcVersion) {
    const sourceDir = (0, node_path_1.join)(clientModsDir, mcVersion);
    const jar = (await (0, promises_1.readdir)(sourceDir).catch(() => [])).find((f) => f.endsWith('.jar'));
    if (!jar)
        return false;
    const target = (0, node_path_1.join)(instanceDir(dataDir, profileId), 'mods', jar);
    if (!(0, node_fs_1.existsSync)(target))
        return false;
    const sha1 = async (p) => (0, node_crypto_1.createHash)('sha1').update(await (0, promises_1.readFile)(p)).digest('hex');
    return (await sha1((0, node_path_1.join)(sourceDir, jar))) === (await sha1(target));
}
/** Versionen, für die der Launcher eine eigene ezclient-Mod mitbringt. */
async function ezclientVersions(clientModsDir) {
    const dirs = await (0, promises_1.readdir)(clientModsDir, { withFileTypes: true }).catch(() => []);
    const result = new Set();
    for (const d of dirs) {
        if (!d.isDirectory())
            continue;
        const files = await (0, promises_1.readdir)((0, node_path_1.join)(clientModsDir, d.name)).catch(() => []);
        if (files.some((f) => f.endsWith('.jar')))
            result.add(d.name);
    }
    return result;
}
//# sourceMappingURL=instances.js.map
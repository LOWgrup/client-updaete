"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listGameVersions = listGameVersions;
exports.getVanillaJson = getVanillaJson;
exports.getLoaderProfile = getLoaderProfile;
exports.mergeProfile = mergeProfile;
exports.withDefaultJvmArgs = withDefaultJvmArgs;
// Versionsliste von Mojang + Fabric/Legacy Fabric und das Zusammenführen der Versions-JSONs.
const promises_1 = require("node:fs/promises");
const node_path_1 = require("node:path");
const i18n_1 = require("../shared/i18n");
const http_1 = require("./http");
const MANIFEST_URL = 'https://piston-meta.mojang.com/mc/game/version_manifest_v2.json';
const LOADER_META = {
    fabric: 'https://meta.fabricmc.net/v2',
    'legacy-fabric': 'https://meta.legacyfabric.net/v2',
    quilt: 'https://meta.quiltmc.org/v3',
};
/** Ältere Versionen nutzen ein anderes Asset-System; 1.8 ist die älteste, die wir anbieten. */
const OLDEST_RELEASE = '2014-09-02';
let manifestCache = null;
/** JSON aus dem Netz laden und auf der Platte merken – ohne Internet gilt die gemerkte Fassung. */
async function cachedJson(url, file) {
    try {
        const json = await (0, http_1.fetchJson)(url);
        await (0, promises_1.mkdir)((0, node_path_1.dirname)(file), { recursive: true });
        await (0, promises_1.writeFile)(file, JSON.stringify(json));
        return json;
    }
    catch (e) {
        const cached = await readCached(file);
        if (cached)
            return cached;
        throw e;
    }
}
async function getManifest(dataDir) {
    manifestCache ??= await cachedJson(MANIFEST_URL, (0, node_path_1.join)(dataDir, 'versions', 'version_manifest_v2.json'));
    return manifestCache;
}
/**
 * Versionen, die der Loader unterstützt. Ohne Antwort (und ohne gemerkte Liste) lieber einen Fehler melden,
 * als Minecraft still ohne Fabric – und damit ohne ezclient – zu starten.
 */
async function stableGameVersions(dataDir, loader) {
    const list = await cachedJson(`${LOADER_META[loader]}/versions/game`, (0, node_path_1.join)(dataDir, 'versions', `${loader}-game-versions.json`));
    return new Set(list.filter((v) => v.stable).map((v) => v.version));
}
/** Alle spielbaren Release-Versionen, neueste zuerst. */
async function listGameVersions(dataDir, ezclientVersions) {
    const [manifest, fabric, legacy, quilt] = await Promise.all([
        getManifest(dataDir),
        stableGameVersions(dataDir, 'fabric'),
        stableGameVersions(dataDir, 'legacy-fabric'),
        // Quilt ist optional: fällt die Liste aus, bleiben Fabric und Legacy trotzdem verfügbar.
        stableGameVersions(dataDir, 'quilt').catch(() => new Set()),
    ]);
    return manifest.versions
        .filter((v) => v.type === 'release' && v.releaseTime >= OLDEST_RELEASE)
        .map((v) => ({
        id: v.id,
        releaseTime: v.releaseTime,
        loader: fabric.has(v.id) ? 'fabric' : legacy.has(v.id) ? 'legacy-fabric' : null,
        quilt: quilt.has(v.id),
        ezclient: ezclientVersions.has(v.id),
    }));
}
async function readCached(file) {
    try {
        return JSON.parse(await (0, promises_1.readFile)(file, 'utf8'));
    }
    catch {
        return null;
    }
}
/** Lädt die Versions-JSON von Mojang (oder aus dem Cache, wenn man offline ist). */
async function getVanillaJson(dataDir, id) {
    const file = (0, node_path_1.join)(dataDir, 'versions', id, `${id}.json`);
    try {
        const entry = (await getManifest(dataDir)).versions.find((v) => v.id === id);
        if (!entry)
            throw new i18n_1.LocalizedError('error.unknownVersion', { version: id });
        const json = await (0, http_1.fetchJson)(entry.url);
        await (0, promises_1.mkdir)((0, node_path_1.join)(dataDir, 'versions', id), { recursive: true });
        await (0, promises_1.writeFile)(file, JSON.stringify(json));
        return json;
    }
    catch (e) {
        const cached = await readCached(file);
        if (cached)
            return cached;
        throw e;
    }
}
/** Lädt das Loader-Profil (Fabric/Legacy Fabric) mit dem neuesten stabilen Loader. */
async function getLoaderProfile(dataDir, loader, mc) {
    const file = (0, node_path_1.join)(dataDir, 'versions', `${loader}-${mc}`, 'profile.json');
    try {
        const base = LOADER_META[loader];
        const loaders = await (0, http_1.fetchJson)(`${base}/versions/loader/${mc}`);
        const best = loaders.find((l) => l.loader.stable) ?? loaders[0];
        if (!best)
            throw new i18n_1.LocalizedError('error.loaderUnsupported', { loader, version: mc });
        const json = await (0, http_1.fetchJson)(`${base}/versions/loader/${mc}/${best.loader.version}/profile/json`);
        await (0, promises_1.mkdir)((0, node_path_1.join)(dataDir, 'versions', `${loader}-${mc}`), { recursive: true });
        await (0, promises_1.writeFile)(file, JSON.stringify(json));
        return json;
    }
    catch (e) {
        const cached = await readCached(file);
        if (cached)
            return cached;
        throw e;
    }
}
/** "gruppe:artefakt[:classifier]" – damit erkennen wir doppelte Bibliotheken in verschiedenen Versionen. */
function libraryKey(name) {
    const [group, artifact, , classifier] = name.split('@')[0].split(':');
    return classifier ? `${group}:${artifact}:${classifier}` : `${group}:${artifact}`;
}
/**
 * Führt Loader-Profil (Kind) und Vanilla-Version (Eltern) zusammen.
 * Bibliotheken des Loaders haben Vorrang (z. B. ersetzt Legacy Fabric LWJGL 2).
 */
function mergeProfile(parent, child) {
    const base = withDefaultJvmArgs(parent);
    const childKeys = new Set(child.libraries.map((l) => libraryKey(l.name)));
    const libraries = [...child.libraries, ...base.libraries.filter((l) => !childKeys.has(libraryKey(l.name)))];
    return {
        ...base,
        libraries,
        mainClass: child.mainClass ?? base.mainClass,
        minecraftArguments: child.minecraftArguments ?? base.minecraftArguments,
        arguments: {
            game: [...(base.arguments?.game ?? []), ...(child.arguments?.game ?? [])],
            jvm: [...(base.arguments?.jvm ?? []), ...(child.arguments?.jvm ?? [])],
        },
    };
}
/** Versionen vor 1.13 bringen keine JVM-Argumente mit – dann nehmen wir die Standard-Argumente des offiziellen Launchers. */
function withDefaultJvmArgs(version) {
    if (version.arguments?.jvm)
        return version;
    return {
        ...version,
        arguments: {
            game: version.arguments?.game ?? [],
            jvm: [
                { rules: [{ action: 'allow', os: { name: 'windows' } }], value: '-XX:HeapDumpPath=MojangTricksIntelDriversForPerformance_javaw.exe_minecraft.exe.heapdump' },
                '-Djava.library.path=${natives_directory}',
                '-Dminecraft.launcher.brand=${launcher_name}',
                '-Dminecraft.launcher.version=${launcher_version}',
                '-cp',
                '${classpath}',
            ],
        },
    };
}
//# sourceMappingURL=versions.js.map
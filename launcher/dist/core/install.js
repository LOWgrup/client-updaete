"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.mavenPath = mavenPath;
exports.installVersion = installVersion;
// Installiert eine Minecraft-Version: Versions-JSON, Java, Client, Bibliotheken, Assets, Natives.
const adm_zip_1 = __importDefault(require("adm-zip"));
const node_fs_1 = require("node:fs");
const promises_1 = require("node:fs/promises");
const node_path_1 = require("node:path");
const i18n_1 = require("../shared/i18n");
const http_1 = require("./http");
const java_1 = require("./java");
const rules_1 = require("./rules");
const versions_1 = require("./versions");
/** "gruppe:artefakt:version[:classifier][@ext]" → Pfad im Maven-Repository */
function mavenPath(name) {
    const [coords, ext = 'jar'] = name.split('@');
    const [group, artifact, version, classifier] = coords.split(':');
    const file = `${artifact}-${version}${classifier ? `-${classifier}` : ''}.${ext}`;
    return `${group.replace(/\./g, '/')}/${artifact}/${version}/${file}`;
}
function resolveLibrary(lib, librariesDir) {
    if (!(0, rules_1.rulesAllow)(lib.rules))
        return null;
    const repo = (lib.url ?? 'https://libraries.minecraft.net/').replace(/\/?$/, '/');
    if (lib.natives) {
        const classifier = lib.natives[(0, rules_1.osName)()]?.replace('${arch}', (0, rules_1.is64Bit)() ? '64' : '32');
        if (!classifier)
            return null;
        const art = lib.downloads?.classifiers?.[classifier];
        const rel = art?.path ?? mavenPath(`${lib.name}:${classifier}`);
        const path = (0, node_path_1.join)(librariesDir, rel);
        return {
            task: { url: art?.url ?? repo + rel, path, sha1: art?.sha1, size: art?.size },
            path,
            natives: true,
            exclude: lib.extract?.exclude ?? [],
        };
    }
    const art = lib.downloads?.artifact;
    const rel = art?.path ?? mavenPath(lib.name);
    const path = (0, node_path_1.join)(librariesDir, rel);
    const url = art ? art.url : repo + rel;
    return {
        task: url ? { url, path, sha1: art?.sha1 ?? lib.sha1, size: art?.size ?? lib.size } : null,
        path,
        natives: false,
        exclude: [],
    };
}
async function extractNatives(jars, nativesDir) {
    await (0, promises_1.mkdir)(nativesDir, { recursive: true });
    for (const jar of jars) {
        const zip = new adm_zip_1.default(jar.path);
        for (const entry of zip.getEntries()) {
            if (entry.isDirectory)
                continue;
            if (jar.exclude.some((ex) => entry.entryName.startsWith(ex)))
                continue;
            const target = (0, node_path_1.join)(nativesDir, entry.entryName);
            if ((0, node_fs_1.existsSync)(target))
                continue;
            await (0, promises_1.mkdir)((0, node_path_1.dirname)(target), { recursive: true });
            await (0, promises_1.writeFile)(target, entry.getData());
        }
    }
}
async function installAssets(version, assetsDir, progress) {
    const index = version.assetIndex;
    if (!index)
        return;
    const indexFile = (0, node_path_1.join)(assetsDir, 'indexes', `${index.id}.json`);
    let objects;
    try {
        if (!(0, node_fs_1.existsSync)(indexFile))
            await (0, http_1.downloadFile)({ url: index.url, path: indexFile, sha1: index.sha1 });
        objects = JSON.parse(await (0, promises_1.readFile)(indexFile, 'utf8')).objects;
    }
    catch {
        objects = (await (0, http_1.fetchJson)(index.url)).objects;
    }
    const tasks = Object.values(objects).map(({ hash, size }) => ({
        url: `https://resources.download.minecraft.net/${hash.slice(0, 2)}/${hash}`,
        path: (0, node_path_1.join)(assetsDir, 'objects', hash.slice(0, 2), hash),
        sha1: hash,
        size,
    }));
    await (0, http_1.downloadAll)(tasks, (done, total) => progress({ stage: 'stage.assets', done, total }));
}
/** Mojangs Java-Laufzeiten mit ihrer Hauptversion (aufsteigend). */
const JAVA_RUNTIMES = [
    [8, 'jre-legacy'],
    [16, 'java-runtime-alpha'],
    [17, 'java-runtime-gamma'],
    [21, 'java-runtime-delta'],
    [25, 'java-runtime-epsilon'],
];
/** Java der Version – oder eine neuere, wenn eine Mod das verlangt (z. B. ezclient auf 1.16.5 → Java 17). */
function javaComponent(vanilla, minJava) {
    const own = vanilla.javaVersion ?? { component: 'jre-legacy', majorVersion: 8 };
    if (own.majorVersion >= minJava)
        return own.component;
    return JAVA_RUNTIMES.find(([major]) => major >= minJava)?.[1] ?? own.component;
}
async function installVersion(dataDir, mcVersion, loader, progress, minJava = 0) {
    progress({ stage: 'stage.version', done: 0, total: 1 });
    const vanilla = await (0, versions_1.getVanillaJson)(dataDir, mcVersion);
    const version = loader ? (0, versions_1.mergeProfile)(vanilla, await (0, versions_1.getLoaderProfile)(dataDir, loader, mcVersion)) : (0, versions_1.withDefaultJvmArgs)(vanilla);
    const librariesDir = (0, node_path_1.join)(dataDir, 'libraries');
    const assetsDir = (0, node_path_1.join)(dataDir, 'assets');
    const versionDir = (0, node_path_1.join)(dataDir, 'versions', mcVersion);
    const nativesDir = (0, node_path_1.join)(versionDir, 'natives');
    const component = javaComponent(vanilla, minJava);
    const javaPath = await (0, java_1.ensureJava)(dataDir, component, (done, total) => progress({ stage: 'stage.java', done, total }));
    // Client-Jar + Bibliotheken
    const tasks = [];
    const clientJar = (0, node_path_1.join)(versionDir, `${mcVersion}.jar`);
    const client = vanilla.downloads?.client;
    if (!client)
        throw new i18n_1.LocalizedError('error.noClient', { version: mcVersion });
    tasks.push({ url: client.url, path: clientJar, sha1: client.sha1, size: client.size });
    const libs = version.libraries.map((l) => resolveLibrary(l, librariesDir)).filter((l) => l !== null);
    for (const lib of libs)
        if (lib.task)
            tasks.push(lib.task);
    await (0, http_1.downloadAll)(tasks, (done, total) => progress({ stage: 'stage.libraries', done, total }));
    await extractNatives(libs.filter((l) => l.natives), nativesDir);
    await installAssets(version, assetsDir, progress);
    let logConfigArg = null;
    const logging = vanilla.logging?.client;
    if (logging) {
        const file = (0, node_path_1.join)(assetsDir, 'log_configs', logging.file.id);
        await (0, http_1.downloadAll)([{ url: logging.file.url, path: file, sha1: logging.file.sha1, size: logging.file.size }]);
        logConfigArg = logging.argument.replace('${path}', file);
    }
    const classpath = [...new Set(libs.filter((l) => !l.natives).map((l) => l.path)), clientJar];
    return { version, javaPath, classpath, nativesDir, assetsDir, librariesDir, logConfigArg };
}
//# sourceMappingURL=install.js.map
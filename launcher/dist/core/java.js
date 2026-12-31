"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.javaExecutable = javaExecutable;
exports.ensureJava = ensureJava;
// Lädt die passende Java-Version direkt von Mojang – Spieler müssen kein Java installieren.
const node_fs_1 = require("node:fs");
const promises_1 = require("node:fs/promises");
const node_path_1 = require("node:path");
const i18n_1 = require("../shared/i18n");
const http_1 = require("./http");
const rules_1 = require("./rules");
const RUNTIMES_URL = 'https://launchermeta.mojang.com/v1/products/java-runtime/2ec0cc96c44e5a76b9c8b7c39df7210883d12871/all.json';
function platformKey() {
    const arm = process.arch === 'arm64';
    switch ((0, rules_1.osName)()) {
        case 'windows':
            return arm ? 'windows-arm64' : process.arch === 'ia32' ? 'windows-x86' : 'windows-x64';
        case 'osx':
            return arm ? 'mac-os-arm64' : 'mac-os';
        default:
            return process.arch === 'ia32' ? 'linux-i386' : 'linux';
    }
}
function javaExecutable(home) {
    if ((0, rules_1.osName)() === 'windows')
        return (0, node_path_1.join)(home, 'bin', 'javaw.exe');
    if ((0, rules_1.osName)() === 'osx')
        return (0, node_path_1.join)(home, 'jre.bundle', 'Contents', 'Home', 'bin', 'java');
    return (0, node_path_1.join)(home, 'bin', 'java');
}
/**
 * Stellt sicher, dass die Java-Laufzeit "component" (z. B. java-runtime-epsilon) installiert ist,
 * und gibt den Pfad zur java-Datei zurück.
 */
async function ensureJava(dataDir, component, onProgress) {
    const home = (0, node_path_1.join)(dataDir, 'runtime', component);
    const marker = (0, node_path_1.join)(home, '.ezclient-installed');
    const exe = javaExecutable(home);
    let index;
    try {
        index = await (0, http_1.fetchJson)(RUNTIMES_URL);
    }
    catch (e) {
        // Offline: vorhandene Installation nutzen.
        if ((0, node_fs_1.existsSync)(exe))
            return exe;
        throw e;
    }
    const entry = index[platformKey()]?.[component]?.[0];
    if (!entry)
        throw new i18n_1.LocalizedError('error.javaUnavailable', { component });
    const installed = await (0, promises_1.readFile)(marker, 'utf8').catch(() => '');
    if (installed === entry.manifest.sha1 && (0, node_fs_1.existsSync)(exe))
        return exe;
    const manifest = await (0, http_1.fetchJson)(entry.manifest.url);
    const tasks = [];
    const executables = [];
    for (const [path, file] of Object.entries(manifest.files)) {
        const target = (0, node_path_1.join)(home, path);
        if (file.type === 'directory') {
            await (0, promises_1.mkdir)(target, { recursive: true });
        }
        else if (file.type === 'file' && file.downloads) {
            tasks.push({ url: file.downloads.raw.url, path: target, sha1: file.downloads.raw.sha1, size: file.downloads.raw.size });
            if (file.executable)
                executables.push(target);
        }
    }
    await (0, http_1.downloadAll)(tasks, onProgress);
    if ((0, rules_1.osName)() !== 'windows') {
        await Promise.all(executables.map((f) => (0, promises_1.chmod)(f, 0o755)));
    }
    await (0, promises_1.writeFile)(marker, entry.manifest.sha1);
    return exe;
}
//# sourceMappingURL=java.js.map
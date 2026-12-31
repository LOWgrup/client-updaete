"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.panoramaImages = panoramaImages;
// Das Minecraft-Hauptmenü-Panorama als bewegter Hintergrund im Launcher.
// Die Bilder kommen aus den Minecraft-Assets (lokal installiert oder direkt von Mojang geladen).
const node_fs_1 = require("node:fs");
const promises_1 = require("node:fs/promises");
const node_path_1 = require("node:path");
const http_1 = require("../core/http");
const store_1 = require("./store");
const KEYS = [0, 1, 2, 3].map((i) => `minecraft/textures/gui/title/background/panorama_${i}.png`);
const MANIFEST = 'https://piston-meta.mojang.com/mc/game/version_manifest_v2.json';
let cached = null;
async function objectsFromIndex(index) {
    const objects = KEYS.map((k) => index.objects[k]);
    return objects.every(Boolean) ? objects : null;
}
async function localIndex() {
    const dir = (0, node_path_1.join)(store_1.DATA_DIR, 'assets', 'indexes');
    if (!(0, node_fs_1.existsSync)(dir))
        return null;
    // neueste Indizes zuerst (höhere Nummern = neuere Versionen)
    const files = (0, node_fs_1.readdirSync)(dir).sort((a, b) => parseFloat(b) - parseFloat(a));
    for (const file of files) {
        try {
            const index = JSON.parse(await (0, promises_1.readFile)((0, node_path_1.join)(dir, file), 'utf8'));
            if (await objectsFromIndex(index))
                return index;
        }
        catch {
            // kaputte Datei überspringen
        }
    }
    return null;
}
async function remoteIndex() {
    const manifest = await (0, http_1.fetchJson)(MANIFEST);
    const entry = manifest.versions.find((v) => v.id === manifest.latest.release);
    const version = await (0, http_1.fetchJson)(entry.url);
    return (0, http_1.fetchJson)(version.assetIndex.url);
}
async function panoramaImages() {
    if (cached)
        return cached;
    const index = (await localIndex()) ?? (await remoteIndex());
    const objects = (await objectsFromIndex(index)) ?? [];
    const paths = objects.map((o) => (0, node_path_1.join)(store_1.DATA_DIR, 'assets', 'objects', o.hash.slice(0, 2), o.hash));
    await (0, http_1.downloadAll)(objects.map((o, i) => ({
        url: `https://resources.download.minecraft.net/${o.hash.slice(0, 2)}/${o.hash}`,
        path: paths[i],
        sha1: o.hash,
        size: o.size,
    })));
    cached = await Promise.all(paths.map(async (p) => `data:image/png;base64,${(await (0, promises_1.readFile)(p)).toString('base64')}`));
    return cached;
}
//# sourceMappingURL=panorama.js.map
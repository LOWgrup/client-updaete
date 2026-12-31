"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.currentSkin = currentSkin;
// Skin des angemeldeten Spielers für die 3D-Vorschau im Launcher.
const adm_zip_1 = __importDefault(require("adm-zip"));
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const http_1 = require("../core/http");
const accounts_1 = require("./accounts");
const store_1 = require("./store");
const cache = new Map();
async function mojangSkin(uuid) {
    const profile = await (0, http_1.fetchJson)(`https://sessionserver.mojang.com/session/minecraft/profile/${uuid}`);
    const textures = profile.properties.find((p) => p.name === 'textures');
    if (!textures)
        return null;
    const data = JSON.parse(Buffer.from(textures.value, 'base64').toString('utf8'));
    const skin = data.textures.SKIN;
    if (!skin)
        return null;
    const res = await fetch(skin.url.replace(/^http:/, 'https:'), { headers: { 'User-Agent': http_1.USER_AGENT } });
    if (!res.ok)
        return null;
    const png = Buffer.from(await res.arrayBuffer());
    return { dataUrl: `data:image/png;base64,${png.toString('base64')}`, slim: skin.metadata?.model === 'slim' };
}
/** Standard-Skin (Steve) aus einer bereits installierten Minecraft-Version holen. */
function defaultSkin() {
    try {
        for (const version of (0, node_fs_1.readdirSync)((0, node_path_1.join)(store_1.DATA_DIR, 'versions'))) {
            const jar = (0, node_path_1.join)(store_1.DATA_DIR, 'versions', version, `${version}.jar`);
            try {
                const entry = new adm_zip_1.default(jar).getEntry('assets/minecraft/textures/entity/player/wide/steve.png');
                if (entry)
                    return { dataUrl: `data:image/png;base64,${entry.getData().toString('base64')}`, slim: false };
            }
            catch {
                // diese Version hat keine Jar – nächste probieren
            }
        }
    }
    catch {
        // noch nichts installiert
    }
    return { dataUrl: null, slim: false };
}
async function currentSkin() {
    const account = (0, accounts_1.selectedAccount)();
    const key = account ? `${account.type}:${account.uuid}` : 'none';
    const cached = cache.get(key);
    if (cached)
        return cached;
    let info = null;
    if (account?.type === 'microsoft')
        info = await mojangSkin(account.uuid).catch(() => null);
    info ??= defaultSkin();
    if (info.dataUrl)
        cache.set(key, info);
    return info;
}
//# sourceMappingURL=skin.js.map
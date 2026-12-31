"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildArguments = buildArguments;
exports.launchGame = launchGame;
// Baut die Startargumente zusammen und startet Minecraft.
const node_child_process_1 = require("node:child_process");
const promises_1 = require("node:fs/promises");
const node_path_1 = require("node:path");
const http_1 = require("./http");
const rules_1 = require("./rules");
/** Kann diese Version per Quick Play direkt einem Server beitreten (ab 1.20)? */
function supportsQuickPlay(args) {
    return (args ?? []).some((a) => typeof a !== 'string' && a.rules?.some((r) => r.features?.is_quick_play_multiplayer));
}
function expand(args, features) {
    const out = [];
    for (const arg of args ?? []) {
        if (typeof arg === 'string')
            out.push(arg);
        else if ((0, rules_1.rulesAllow)(arg.rules, features))
            out.push(...(Array.isArray(arg.value) ? arg.value : [arg.value]));
    }
    return out;
}
function buildArguments(opts) {
    const { install, account } = opts;
    const v = install.version;
    const customResolution = Boolean(opts.width && opts.height);
    const quickPlay = Boolean(opts.joinServer) && supportsQuickPlay(v.arguments?.game);
    const features = { has_custom_resolution: customResolution, is_quick_play_multiplayer: quickPlay };
    const vars = {
        auth_player_name: account.name,
        version_name: v.id,
        game_directory: opts.gameDir,
        assets_root: install.assetsDir,
        game_assets: install.assetsDir,
        assets_index_name: v.assetIndex?.id ?? v.assets ?? v.id,
        auth_uuid: account.uuid,
        auth_access_token: account.accessToken,
        auth_session: `token:${account.accessToken}:${account.uuid}`,
        auth_xuid: account.xuid,
        clientid: opts.clientId,
        user_type: account.userType,
        user_properties: '{}',
        // Wird unten links im Hauptmenü angezeigt: "Minecraft 26.3/LOW CLIENT"
        version_type: 'LOW CLIENT',
        natives_directory: install.nativesDir,
        launcher_name: 'LOW CLIENT',
        launcher_version: http_1.LAUNCHER_VERSION,
        classpath: install.classpath.join(node_path_1.delimiter),
        classpath_separator: node_path_1.delimiter,
        library_directory: install.librariesDir,
        resolution_width: String(opts.width ?? ''),
        resolution_height: String(opts.height ?? ''),
        quickPlayMultiplayer: opts.joinServer ?? '',
    };
    const fill = (s) => s.replace(/\$\{(\w+)\}/g, (m, key) => vars[key] ?? m);
    const jvm = [
        `-Xmx${opts.memoryMb}M`,
        `-Xms${opts.fixedHeap ? opts.memoryMb : Math.min(opts.memoryMb, 1024)}M`,
        ...(opts.jvmArgs ?? []),
        ...Object.entries(opts.systemProperties ?? {}).map(([k, val]) => `-D${k}=${val}`),
        ...expand(v.arguments?.jvm, features).map(fill),
    ];
    if (install.logConfigArg)
        jvm.push(install.logConfigArg);
    const game = [...(v.minecraftArguments?.split(' ') ?? []), ...expand(v.arguments?.game, features)].map(fill);
    // Alte Versionen kennen --width/--height nur über minecraftArguments nicht – dann selbst anhängen.
    if (customResolution && !game.includes('--width'))
        game.push('--width', vars.resolution_width, '--height', vars.resolution_height);
    // Ältere Versionen kennen kein Quick Play, aber --server/--port
    if (opts.joinServer && !quickPlay) {
        const [host, port = '25565'] = opts.joinServer.split(':');
        game.push('--server', host, '--port', port);
    }
    game.push(...(opts.extraGameArgs ?? []));
    return [...jvm, v.mainClass, ...game];
}
async function launchGame(opts) {
    // Manche älteren Mods (z. B. FerriteCore für 1.17) stürzen ab, wenn es den config-Ordner noch nicht gibt
    await (0, promises_1.mkdir)((0, node_path_1.join)(opts.gameDir, 'config'), { recursive: true });
    return (0, node_child_process_1.spawn)(opts.install.javaPath, buildArguments(opts), {
        cwd: opts.gameDir,
        stdio: ['ignore', 'pipe', 'pipe'],
    });
}
//# sourceMappingURL=launch.js.map
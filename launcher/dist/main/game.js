"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.gameStartedAt = gameStartedAt;
exports.profileBusy = profileBusy;
exports.getVersions = getVersions;
exports.versionInfo = versionInfo;
exports.profileLoader = profileLoader;
exports.gameState = gameState;
exports.gameRunning = gameRunning;
exports.killGame = killGame;
exports.play = play;
exports.cosmeticModStatus = cosmeticModStatus;
exports.prepareCosmeticMod = prepareCosmeticMod;
// "Spielen"-Knopf: installieren, ezclient-Mods aktualisieren, Minecraft starten und überwachen.
const electron_1 = require("electron");
const node_os_1 = __importDefault(require("node:os"));
const node_readline_1 = require("node:readline");
const i18n_1 = require("../shared/i18n");
const install_1 = require("../core/install");
const instances_1 = require("../core/instances");
const launch_1 = require("../core/launch");
const versions_1 = require("../core/versions");
const sessions_1 = require("./sessions");
const discord_1 = require("./discord");
const accounts_1 = require("./accounts");
const cosmetics_1 = require("./cosmetics");
const profiles_1 = require("./profiles");
const store_1 = require("./store");
/** Wie lange der Launcher nach dem Start von Minecraft sichtbar bleibt, bevor er sich schließt (Modus „hide“). */
const LAUNCHER_CLOSE_DELAY_MS = 3000;
let versionsCache = null;
let child = null;
/**
 * FPS Boost (launcherseitig): G1-GC mit kurzen Pausen, weniger Ruckler durch Speicher-Aufräumen.
 * Nur Flags, die in Java 8 bis 21 gleich funktionieren.
 */
const FPS_BOOST_JVM = [
    '-XX:+UnlockExperimentalVMOptions',
    '-XX:+UseG1GC',
    '-XX:+ParallelRefProcEnabled',
    '-XX:MaxGCPauseMillis=50',
    '-XX:+DisableExplicitGC',
    '-XX:+PerfDisableSharedMem',
    '-XX:G1NewSizePercent=30',
    '-XX:G1MaxNewSizePercent=40',
    '-XX:G1HeapRegionSize=8M',
    '-XX:G1ReservePercent=20',
    '-XX:G1HeapWastePercent=5',
    '-XX:G1MixedGCCountTarget=4',
    '-XX:InitiatingHeapOccupancyPercent=15',
    '-XX:G1MixedGCLiveThresholdPercent=90',
    '-XX:G1RSetUpdatingPauseTimePercent=5',
    '-XX:SurvivorRatio=32',
    '-XX:MaxTenuringThreshold=1',
    '-Dfile.encoding=UTF-8',
];
/** Start des laufenden Spiels (für Sitzungen und das Performance-Widget). */
let runningSince = null;
function gameStartedAt() {
    return runningSince;
}
let starting = false;
let killedByUser = false;
let state = { running: false };
/** Profil, das gerade startet oder läuft – es lässt sich dann nicht bearbeiten oder löschen. */
let busyProfileId = null;
const lastLines = [];
function profileBusy(id) {
    return busyProfileId === id;
}
async function getVersions() {
    versionsCache ??= await (0, versions_1.listGameVersions)(store_1.DATA_DIR, await (0, instances_1.ezclientVersions)(store_1.CLIENT_MODS_DIR));
    return versionsCache;
}
async function versionInfo(id) {
    const v = (await getVersions()).find((x) => x.id === id);
    if (!v)
        throw new i18n_1.LocalizedError('error.unknownVersion', { version: id });
    return v;
}
/** Mod-Loader eines Profils: der gespeicherte (z. B. Quilt), sonst aus der Version abgeleitet. */
async function profileLoader(profile) {
    return profile.loader ?? (await versionInfo(profile.versionId)).loader;
}
function gameState() {
    return state;
}
/** Läuft gerade ein Spiel? Dann bleibt der Launcher-Prozess am Leben, auch wenn das Fenster zu ist. */
function gameRunning() {
    return child !== null;
}
function killGame() {
    if (!child)
        return;
    killedByUser = true;
    child.kill();
}
async function play(profileId, win, server = null) {
    if (child || starting)
        throw new i18n_1.LocalizedError('error.alreadyRunning');
    const profile = (0, profiles_1.findProfile)(profileId);
    starting = true;
    busyProfileId = profile.id;
    const send = (channel, payload) => {
        if (!win.isDestroyed())
            win.webContents.send(channel, payload);
    };
    const progress = (p) => send('progress', p);
    const log = (line) => {
        lastLines.push(line);
        if (lastLines.length > 300)
            lastLines.shift();
        send('game-log', line);
    };
    try {
        const version = profile.versionId;
        const info = await versionInfo(version);
        const account = await (0, accounts_1.launchAccount)();
        // Zufällige Pelerin: vor dem Start eine neue aus allen eigenen Pelerinen anziehen
        if ((0, store_1.getSettings)().randomCape) {
            await (0, cosmetics_1.applyRandomCape)().catch((e) => log(`[LOW CLIENT] Random cape not changed: ${e.message}`));
        }
        const minJava = info.ezclient ? await (0, instances_1.ezclientJava)(store_1.CLIENT_MODS_DIR, version) : 0;
        const loader = await profileLoader(profile);
        const install = await (0, install_1.installVersion)(store_1.DATA_DIR, version, loader, progress, minJava);
        progress({ stage: 'stage.mods', done: 0, total: 1 });
        await (0, instances_1.openInstance)(store_1.DATA_DIR, profile.id, version, loader).syncPack(store_1.CLIENT_MODS_DIR, log, (0, store_1.getSettings)().fpsBoost);
        progress({ stage: 'stage.starting', done: 1, total: 1 });
        const settings = (0, store_1.getSettings)();
        const gameDir = (0, instances_1.instanceDir)(store_1.DATA_DIR, profile.id);
        await (0, cosmetics_1.syncLocalCape)(gameDir);
        await (0, instances_1.writeDefaultOptions)(gameDir, (0, i18n_1.minecraftLang)(settings.language, info.releaseTime));
        if (settings.fpsBoost) {
            await (0, instances_1.applyFpsBoost)(gameDir, settings.fpsPreset).catch((e) => log(`[LOW CLIENT] FPS boost not applied: ${e.message}`));
        }
        else {
            await (0, instances_1.restoreFpsBoost)(gameDir).catch((e) => log(`[LOW CLIENT] Original video settings could not be restored: ${e.message}`));
        }
        // Damit man auch im Spiel Cosmetics anziehen kann – ohne dass die Mod den Minecraft-Token weitergeben muss.
        // Ist der Cosmetics-Server gerade nicht erreichbar, startet das Spiel trotzdem.
        const selected = (0, accounts_1.selectedAccount)();
        const cosmetics = selected?.type === 'microsoft' && (0, store_1.apiUrl)() ? await (0, cosmetics_1.cosmeticsSession)(selected).catch(() => null) : null;
        lastLines.length = 0;
        child = await (0, launch_1.launchGame)({
            install,
            gameDir,
            account,
            clientId: (0, store_1.getAccountsFile)().clientId,
            memoryMb: profile.memoryMb ?? settings.memoryMb,
            systemProperties: { 'ezclient.api': (0, store_1.apiUrl)(), ...(settings.plan && Date.now() < Date.parse('2027-01-21T00:00:00+03:00') ? { 'lowclient.plan': settings.plan } : {}), ...(cosmetics ? { 'ezclient.session': cosmetics } : {}) },
            joinServer: server,
            jvmArgs: settings.fpsBoost ? FPS_BOOST_JVM : undefined,
            fixedHeap: settings.fpsBoost,
        });
        // FPS Boost: das Spiel bekommt etwas mehr CPU-Vorrang als andere Programme
        if (settings.fpsBoost && child.pid) {
            try {
                node_os_1.default.setPriority(child.pid, node_os_1.default.constants.priority.PRIORITY_ABOVE_NORMAL);
            }
            catch {
                // ohne Rechte egal
            }
        }
    }
    finally {
        starting = false;
        progress(null);
        if (!child)
            busyProfileId = null;
    }
    const proc = child;
    for (const stream of [proc.stdout, proc.stderr]) {
        if (stream)
            (0, node_readline_1.createInterface)({ input: stream }).on('line', log);
    }
    runningSince = Date.now();
    (0, discord_1.presencePlaying)(profile.name, profile.versionId, runningSince);
    state = { running: true, version: profile.versionId };
    send('game-state', state);
    // Modus „hide“: der Launcher bleibt 3 Sekunden sichtbar und schließt sich dann. Minecraft läuft weiter.
    if ((0, store_1.getSettings)().launcherBehavior === 'hide') {
        setTimeout(() => {
            // Nur schließen, wenn das Spiel noch läuft. Ist es schon beendet, zeigt der Launcher das Ergebnis.
            if (child === proc && !win.isDestroyed())
                win.close();
        }, LAUNCHER_CLOSE_DELAY_MS);
    }
    killedByUser = false;
    const finished = (code, crashed) => {
        if (child !== proc)
            return;
        child = null;
        busyProfileId = null;
        if (runningSince !== null) {
            (0, sessions_1.recordSession)(profile.id, runningSince, Date.now());
            runningSince = null;
        }
        (0, discord_1.presenceLauncher)();
        state = { running: false, exitCode: code, crashed, lastLines: crashed ? lastLines.slice(-60) : [] };
        if (!win.isDestroyed()) {
            win.show();
            send('game-state', state);
            return;
        }
        // Das Fenster ist schon zu (Modus „Kapat“). Bei einem Absturz zeigt ein Hinweis den Grund, dann beendet sich der Launcher.
        if (crashed)
            electron_1.dialog.showErrorBox((0, i18n_1.translate)((0, store_1.getSettings)().language, 'home.crashTitle'), lastLines.slice(-30).join('\n'));
        electron_1.app.quit();
    };
    // Java ließ sich gar nicht starten: dann kommt oft kein "exit" – Launcher trotzdem wieder zeigen
    proc.on('error', (e) => {
        log(`[LOW CLIENT] Could not start Java: ${e.message}`);
        finished(null, true);
    });
    proc.on('exit', (code) => finished(code, code !== 0 && code !== null && !killedByUser));
}
/** Kozmetik braucht die LOW-CLIENT-Mod im Spielordner des Profils. Hier steht, ob sie dort schon aktuell ist. */
async function cosmeticModStatus(profileId) {
    const profile = (0, profiles_1.findProfile)(profileId);
    const info = await versionInfo(profile.versionId);
    return {
        profileName: profile.name,
        versionId: profile.versionId,
        supported: info.ezclient,
        installed: info.ezclient && (await (0, instances_1.ownModCurrent)(store_1.DATA_DIR, profile.id, store_1.CLIENT_MODS_DIR, profile.versionId)),
        running: profileBusy(profile.id),
    };
}
/**
 * Installiert die LOW-CLIENT-Mod und die Standardmods in das Profil. Läuft für genau dieses Profil gerade
 * Minecraft, wird es vorher beendet: eine Mod lässt sich im laufenden Spiel nicht austauschen.
 */
async function prepareCosmeticMod(profileId) {
    const profile = (0, profiles_1.findProfile)(profileId);
    const info = await versionInfo(profile.versionId);
    if (!info.ezclient)
        throw new i18n_1.LocalizedError('cosmetics.modUnsupported', { version: profile.versionId });
    if (profileBusy(profile.id)) {
        if (!child)
            throw new i18n_1.LocalizedError('cosmetics.gameStarting');
        killGame();
        const deadline = Date.now() + 20_000;
        while (profileBusy(profile.id) && Date.now() < deadline)
            await new Promise((resolve) => setTimeout(resolve, 250));
        if (profileBusy(profile.id))
            throw new i18n_1.LocalizedError('cosmetics.gameStillRunning');
    }
    await (0, instances_1.openInstance)(store_1.DATA_DIR, profile.id, profile.versionId, info.loader).syncPack(store_1.CLIENT_MODS_DIR, (line) => console.warn(line), (0, store_1.getSettings)().fpsBoost);
}
//# sourceMappingURL=game.js.map
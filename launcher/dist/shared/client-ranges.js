"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CLIENTS = void 0;
exports.compareMc = compareMc;
exports.inRange = inRange;
exports.clientAllows = clientAllows;
exports.clientFor = clientFor;
exports.loaderForClient = loaderForClient;
/** Obergrenze ohne Begrenzung: jede Version, die der Loader und die Mod-Liste hergeben. */
const NO_LIMIT = '99.0';
exports.CLIENTS = [
    { id: 'fabric', label: 'Fabric', loader: 'fabric', min: '1.8', max: NO_LIMIT, enabled: true, also: ['legacy-fabric'] },
    { id: 'pvp', label: 'PvP', loader: 'legacy-fabric', min: '1.8.9', max: '1.8.9', enabled: true },
    // Kein Motor vorhanden: Sekme bleibt „Yakında“, bis Forge startbar ist.
    { id: 'forge', label: 'Forge', loader: null, min: '1.8', max: NO_LIMIT, enabled: false },
    { id: 'quilt', label: 'Quilt', loader: 'quilt', min: '1.8', max: NO_LIMIT, enabled: true },
];
/** Vergleicht Minecraft-Versionen numerisch: "1.9" < "1.10.2" < "1.16.5". */
function compareMc(a, b) {
    const pa = a.split('.').map((n) => parseInt(n, 10));
    const pb = b.split('.').map((n) => parseInt(n, 10));
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
        const d = (pa[i] ?? 0) - (pb[i] ?? 0);
        if (d !== 0)
            return d;
    }
    return 0;
}
function inRange(version, min, max) {
    return compareMc(version, min) >= 0 && compareMc(version, max) <= 0;
}
/** Ist diese Version über diesen Client spielbar? Quilt-Clients prüfen die Quilt-Unterstützung, die anderen den Loader. */
function clientAllows(client, v) {
    if (!client.enabled || client.loader === null)
        return false;
    const supported = client.loader === 'quilt'
        ? v.quilt === true
        : v.loader === client.loader || (v.loader !== null && (client.also ?? []).includes(v.loader));
    return supported && inRange(v.id, client.min, client.max);
}
/** Der passende Client für eine Version (oder undefined, wenn keiner passt). */
function clientFor(v) {
    // Exakter Loader zuerst (1.8.9 -> PvP), sonst irgendein passender Client (1.10 -> Fabric).
    return exports.CLIENTS.find((c) => c.loader === v.loader && clientAllows(c, v)) ?? exports.CLIENTS.find((c) => clientAllows(c, v));
}
/** Der Loader, mit dem ein Client-Profil gestartet wird. */
function loaderForClient(id) {
    return exports.CLIENTS.find((c) => c.id === id)?.loader ?? null;
}
//# sourceMappingURL=client-ranges.js.map
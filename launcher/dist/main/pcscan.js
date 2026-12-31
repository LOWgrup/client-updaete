"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.scanPc = scanPc;
// PC taraması: donanımı okur ve oyunda kasmayı azaltan Fabric modlarını önerir.
const electron_1 = require("electron");
const node_os_1 = __importDefault(require("node:os"));
const instances_1 = require("../core/instances");
const modrinth_1 = require("../core/modrinth");
const game_1 = require("./game");
const profiles_1 = require("./profiles");
const store_1 = require("./store");
const BASE = ['sodium', 'lithium', 'ferrite-core', 'immediatelyfast', 'entityculling'];
async function gpuName() {
    try {
        const info = (await electron_1.app.getGPUInfo('complete'));
        const raw = info.auxAttributes?.glRenderer ?? '';
        // "ANGLE (NVIDIA, NVIDIA GeForce ... Direct3D11 ..., D3D11)" -> kart adı
        return /^ANGLE \([^,]+, (.+?)(?: \(0x[0-9A-Fa-f]+\))?(?: Direct3D.*)?, [^,]+\)$/.exec(raw)?.[1] ?? raw;
    }
    catch {
        return '';
    }
}
async function scanPc(profileId) {
    const totalMb = Math.floor(node_os_1.default.totalmem() / 1024 / 1024);
    const cpus = node_os_1.default.cpus();
    const gpu = await gpuName();
    const weakGpu = /intel.*(hd|uhd|iris)|radeon(\(tm\))? graphics|vega|basic render/i.test(gpu);
    const tier = totalMb <= 8600 || cpus.length <= 4 ? 'low' : totalMb >= 15000 && cpus.length >= 8 && !weakGpu ? 'high' : 'medium';
    const wanted = { low: totalMb <= 6200 ? 2048 : 3072, medium: 4096, high: 6144 }[tier];
    const profile = (0, profiles_1.findProfile)(profileId);
    const loader = profile.loader ?? (await (0, game_1.versionInfo)(profile.versionId)).loader;
    const mods = [];
    if (loader === 'fabric') {
        const instance = await (0, instances_1.openInstance)(store_1.DATA_DIR, profile.id, profile.versionId, loader);
        const installed = new Set((await instance.list('mod')).map((m) => m.projectId));
        for (const slug of tier === 'high' ? BASE : [...BASE, 'dynamic-fps']) {
            const version = await (0, modrinth_1.latestVersion)(slug, profile.versionId, [loader]).catch(() => null);
            if (!version)
                continue;
            const title = (await (0, modrinth_1.getProject)(version.project_id).catch(() => null))?.title ?? slug;
            mods.push({ projectId: version.project_id, title, installed: installed.has(version.project_id) });
        }
    }
    return {
        cpu: cpus[0]?.model.trim() ?? '?',
        threads: cpus.length,
        memoryMb: totalMb,
        gpu: gpu || '?',
        tier,
        recommendedMemoryMb: Math.max(1024, Math.min(wanted, Math.floor((totalMb - 1024) / 512) * 512)),
        supported: loader === 'fabric',
        mods,
    };
}
//# sourceMappingURL=pcscan.js.map
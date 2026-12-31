"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.scanModConflicts = scanModConflicts;
const adm_zip_1 = __importDefault(require("adm-zip"));
const promises_1 = require("node:fs/promises");
const node_path_1 = require("node:path");
function dependencyIds(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value))
        return [];
    return Object.keys(value);
}
function readMetadata(path) {
    try {
        const zip = new adm_zip_1.default(path);
        const fabric = zip.getEntry('fabric.mod.json');
        if (fabric)
            return JSON.parse(fabric.getData().toString('utf8'));
        const quilt = zip.getEntry('quilt.mod.json');
        if (quilt) {
            const parsed = JSON.parse(quilt.getData().toString('utf8'));
            const ids = (items) => Object.fromEntries((items ?? []).flatMap((item) => typeof item.id === 'string' ? [[item.id, '*']] : []));
            return { id: parsed.quilt_loader?.id, name: parsed.quilt_loader?.metadata?.name, version: parsed.quilt_loader?.metadata?.version, depends: ids(parsed.quilt_loader?.depends), breaks: ids(parsed.quilt_loader?.breaks) };
        }
    }
    catch {
        return null;
    }
    return null;
}
/** Local/offline validation of active Fabric/Quilt mod metadata. Does not guess version-range compatibility. */
async function scanModConflicts(modsFolder, loader) {
    const files = (await (0, promises_1.readdir)(modsFolder).catch(() => [])).filter((name) => name.toLowerCase().endsWith('.jar'));
    const diagnostics = [];
    const parsed = [];
    for (const file of files) {
        const metadata = readMetadata((0, node_path_1.join)(modsFolder, file));
        if (!metadata) {
            diagnostics.push({ severity: 'warning', code: 'metadata-missing', title: file, detail: 'Mod metadata could not be read. This may be a damaged JAR or a mod for another loader.', files: [file] });
            continue;
        }
        const id = typeof metadata.id === 'string' ? metadata.id.trim() : '';
        const name = typeof metadata.name === 'string' && metadata.name.trim() ? metadata.name.trim() : file;
        if (!id) {
            diagnostics.push({ severity: 'warning', code: 'id-missing', title: name, detail: 'The mod metadata does not declare a valid mod ID.', files: [file] });
            continue;
        }
        parsed.push({ file, id, name, metadata });
    }
    const byId = new Map();
    for (const mod of parsed)
        byId.set(mod.id, [...(byId.get(mod.id) ?? []), mod]);
    for (const [id, matches] of byId) {
        if (matches.length > 1)
            diagnostics.push({ severity: 'error', code: 'duplicate-id', title: `Duplicate mod ID: ${id}`, detail: `${matches.length} enabled files declare the same mod ID. Keep only one copy.`, files: matches.map((m) => m.file) });
    }
    const platformIds = new Set(['minecraft', 'fabricloader', 'quilt_loader', 'java', 'fabric']);
    for (const mod of parsed) {
        for (const dependencyId of dependencyIds(mod.metadata.depends)) {
            if (platformIds.has(dependencyId) || byId.has(dependencyId))
                continue;
            diagnostics.push({ severity: 'error', code: 'missing-dependency', title: `${mod.name}: missing ${dependencyId}`, detail: `A required dependency declared by ${mod.name} is not installed.`, files: [mod.file] });
        }
        for (const blockedId of [...dependencyIds(mod.metadata.breaks), ...dependencyIds(mod.metadata.conflicts)]) {
            const conflict = byId.get(blockedId);
            if (!conflict)
                continue;
            diagnostics.push({ severity: 'error', code: 'declared-conflict', title: `${mod.name} conflicts with ${blockedId}`, detail: `${mod.name} declares ${blockedId} as incompatible.`, files: [mod.file, ...conflict.map((m) => m.file)] });
        }
    }
    if (!loader)
        diagnostics.push({ severity: 'info', code: 'vanilla-profile', title: 'Vanilla profile', detail: 'This profile does not have a Fabric or Quilt loader. Fabric mod checks may not apply.', files: [] });
    if (diagnostics.length === 0)
        diagnostics.push({ severity: 'success', code: 'clean', title: 'No metadata conflicts found', detail: 'No duplicate IDs or missing/declared dependencies were detected. This does not guarantee every mod is compatible at runtime.', files: [] });
    return diagnostics;
}
//# sourceMappingURL=modDiagnostics.js.map
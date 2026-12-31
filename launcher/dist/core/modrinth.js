"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IRIS_PROJECT_ID = void 0;
exports.loadersFor = loadersFor;
exports.search = search;
exports.getProject = getProject;
exports.latestVersion = latestVersion;
exports.shadersSupported = shadersSupported;
exports.getVersion = getVersion;
exports.primaryFile = primaryFile;
exports.resolveWithDependencies = resolveWithDependencies;
const i18n_1 = require("../shared/i18n");
const http_1 = require("./http");
const API = 'https://api.modrinth.com/v2';
/** Welche Modrinth-"Loader" zu einem Projekttyp passen. */
function loadersFor(type, loader) {
    if (type === 'resourcepack')
        return ['minecraft'];
    if (type === 'shader')
        return ['iris', 'optifine'];
    if (loader === 'quilt')
        return ['quilt', 'fabric'];
    return loader ? [loader] : [];
}
const q = (v) => encodeURIComponent(JSON.stringify(v));
async function search(params, loader) {
    const facets = [[`project_type:${params.type}`], [`versions:${params.gameVersion}`]];
    if (params.type === 'mod' && loader)
        facets.push([`categories:${loader}`]);
    if (params.type === 'shader')
        facets.push(['categories:iris']);
    if (params.category)
        facets.push([`categories:${params.category}`]);
    const index = params.sort ?? (params.query ? 'relevance' : 'downloads');
    const url = `${API}/search?query=${encodeURIComponent(params.query)}&facets=${q(facets)}` +
        `&index=${index}&limit=20&offset=${params.offset}`;
    const res = await (0, http_1.fetchJson)(url);
    return {
        total: res.total_hits,
        hits: res.hits.map((h) => ({
            projectId: h.project_id,
            slug: h.slug,
            title: h.title,
            description: h.description,
            author: h.author,
            downloads: h.downloads,
            iconUrl: h.icon_url || null,
        })),
    };
}
async function getProject(idOrSlug) {
    return (0, http_1.fetchJson)(`${API}/project/${idOrSlug}`);
}
/** Neueste Version eines Projekts für Spielversion + Loader (oder null, wenn es keine gibt). */
async function latestVersion(idOrSlug, gameVersion, loaders) {
    try {
        const url = `${API}/project/${idOrSlug}/version?game_versions=${q([gameVersion])}${loaders.length ? `&loaders=${q(loaders)}` : ''}`;
        const versions = await (0, http_1.fetchJson)(url);
        return versions[0] ?? null;
    }
    catch (e) {
        if (e instanceof http_1.HttpError && e.status === 404)
            return null;
        throw e;
    }
}
/** Modrinth-Projekt von Iris – Shader laufen nur damit. */
exports.IRIS_PROJECT_ID = 'YL57xq9U';
const shaderSupport = new Map();
/** Gibt es Iris für diese Spielversion? (Iris gibt es erst ab 1.16.5.) Ohne Antwort von Modrinth: ja annehmen. */
function shadersSupported(gameVersion, loader) {
    let result = shaderSupport.get(gameVersion);
    if (!result) {
        result = latestVersion(exports.IRIS_PROJECT_ID, gameVersion, loadersFor('mod', loader)).then((v) => v !== null, () => {
            shaderSupport.delete(gameVersion);
            return true;
        });
        shaderSupport.set(gameVersion, result);
    }
    return result;
}
async function getVersion(id) {
    return (0, http_1.fetchJson)(`${API}/version/${id}`);
}
function primaryFile(v) {
    return v.files.find((f) => f.primary) ?? v.files[0];
}
/**
 * Löst ein Projekt samt aller Pflicht-Abhängigkeiten auf (z. B. braucht Mod Menu die Fabric API).
 * Gibt die Liste aller zu installierenden Versionen zurück.
 */
async function resolveWithDependencies(projectId, gameVersion, loaders) {
    const result = new Map();
    const queue = [{ projectId, versionId: null }];
    while (queue.length > 0) {
        const next = queue.shift();
        if (next.projectId && result.has(next.projectId))
            continue;
        const version = next.versionId
            ? await getVersion(next.versionId)
            : await latestVersion(next.projectId, gameVersion, loaders);
        if (!version) {
            if (next.projectId === projectId)
                throw new i18n_1.LocalizedError('error.noCompatibleFile');
            continue; // optionale Lücke in Abhängigkeiten – überspringen statt abbrechen
        }
        if (result.has(version.project_id))
            continue;
        result.set(version.project_id, version);
        for (const dep of version.dependencies) {
            if (dep.dependency_type === 'required')
                queue.push({ projectId: dep.project_id, versionId: dep.version_id });
        }
    }
    return [...result.values()];
}
//# sourceMappingURL=modrinth.js.map
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HttpError = exports.USER_AGENT = exports.LAUNCHER_VERSION = void 0;
exports.fetchJson = fetchJson;
exports.postJson = postJson;
exports.downloadFile = downloadFile;
exports.downloadAll = downloadAll;
// Netzwerk-Hilfen: JSON laden und Dateien parallel herunterladen (mit SHA-1-Prüfung).
const node_crypto_1 = require("node:crypto");
const node_fs_1 = require("node:fs");
const promises_1 = require("node:fs/promises");
const node_path_1 = require("node:path");
const node_stream_1 = require("node:stream");
const promises_2 = require("node:stream/promises");
const i18n_1 = require("../shared/i18n");
exports.LAUNCHER_VERSION = '0.2.0';
exports.USER_AGENT = `LOW-CLIENT-launcher/${exports.LAUNCHER_VERSION} (github.com/LOWgrup/client-updaete)`;
class HttpError extends i18n_1.LocalizedError {
    status;
    url;
    body;
    constructor(status, url, body) {
        super('error.http', { status, url });
        this.status = status;
        this.url = url;
        this.body = body;
    }
}
exports.HttpError = HttpError;
async function withRetries(fn, attempts = 3) {
    let lastError;
    for (let i = 0; i < attempts; i++) {
        try {
            return await fn();
        }
        catch (e) {
            lastError = e;
            // Client-Fehler (4xx) wiederholen bringt nichts.
            if (e instanceof HttpError && e.status >= 400 && e.status < 500)
                throw e;
            await new Promise((r) => setTimeout(r, 500 * (i + 1)));
        }
    }
    throw lastError;
}
async function fetchJson(url, init = {}) {
    return withRetries(async () => {
        const res = await fetch(url, {
            ...init,
            headers: { 'User-Agent': exports.USER_AGENT, Accept: 'application/json', ...(init.headers ?? {}) },
            // ein hängender Server soll den Launcher nicht ewig warten lassen
            signal: init.signal ?? AbortSignal.timeout(20_000),
        });
        if (!res.ok)
            throw new HttpError(res.status, url, await res.text().catch(() => ''));
        return (await res.json());
    });
}
async function postJson(url, body, headers = {}) {
    return fetchJson(url, {
        method: 'POST',
        body: JSON.stringify(body),
        headers: { 'Content-Type': 'application/json', ...headers },
    });
}
async function fileMatches(task) {
    try {
        const s = await (0, promises_1.stat)(task.path);
        return task.size === undefined ? s.size > 0 : s.size === task.size;
    }
    catch {
        return false;
    }
}
async function downloadFile(task) {
    await withRetries(async () => {
        await (0, promises_1.mkdir)((0, node_path_1.dirname)(task.path), { recursive: true });
        const tmp = `${task.path}.part`;
        const res = await fetch(task.url, { headers: { 'User-Agent': exports.USER_AGENT } });
        if (!res.ok || !res.body)
            throw new HttpError(res.status, task.url, '');
        const hash = (0, node_crypto_1.createHash)('sha1');
        const hasher = new node_stream_1.Transform({
            transform(chunk, _enc, cb) {
                hash.update(chunk);
                cb(null, chunk);
            },
        });
        try {
            await (0, promises_2.pipeline)(node_stream_1.Readable.fromWeb(res.body), hasher, (0, node_fs_1.createWriteStream)(tmp));
            const digest = hash.digest('hex');
            if (task.sha1 && digest !== task.sha1.toLowerCase()) {
                throw new i18n_1.LocalizedError('error.checksum', { url: task.url });
            }
            await (0, promises_1.rename)(tmp, task.path);
        }
        catch (e) {
            await (0, promises_1.rm)(tmp, { force: true });
            throw e;
        }
    });
}
/**
 * Lädt alle fehlenden Dateien parallel herunter. Bereits vorhandene Dateien
 * mit passender Größe werden übersprungen.
 */
async function downloadAll(tasks, onProgress, concurrency = 16) {
    // Doppelte Ziele (kommt bei Bibliotheken vor) nur einmal laden.
    const unique = [...new Map(tasks.map((t) => [t.path, t])).values()];
    const missing = [];
    await Promise.all(unique.map(async (t) => {
        if (!(await fileMatches(t)))
            missing.push(t);
    }));
    let done = 0;
    const total = missing.length;
    onProgress?.(0, total);
    let index = 0;
    const worker = async () => {
        while (index < missing.length) {
            const task = missing[index++];
            await downloadFile(task);
            done++;
            onProgress?.(done, total);
        }
    };
    await Promise.all(Array.from({ length: Math.min(concurrency, total) }, worker));
}
//# sourceMappingURL=http.js.map
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createBenchmark = createBenchmark;
exports.latestBenchmark = latestBenchmark;
const node_crypto_1 = require("node:crypto");
const node_fs_1 = require("node:fs");
const promises_1 = require("node:fs/promises");
const node_path_1 = require("node:path");
const store_1 = require("./store");
const BENCHMARK_DIR = (0, node_path_1.join)(store_1.DATA_DIR, 'benchmarks');
const LATEST_FILE = (0, node_path_1.join)(BENCHMARK_DIR, 'latest.json');
const DEFAULT_SECONDS = 60;
async function createBenchmark(profileId, profileName, versionId) {
    await (0, promises_1.mkdir)(BENCHMARK_DIR, { recursive: true });
    const id = (0, node_crypto_1.randomUUID)();
    const file = (0, node_path_1.join)(BENCHMARK_DIR, `${id}.jsonl`);
    await (0, promises_1.writeFile)(file, '', 'utf8');
    const meta = { id, profileId, profileName, versionId, file, createdAt: Date.now(), durationSeconds: DEFAULT_SECONDS };
    await (0, promises_1.writeFile)(LATEST_FILE, JSON.stringify(meta, null, 2), 'utf8');
    return meta;
}
async function latestBenchmark(gameIsRunning = false) {
    if (!(0, node_fs_1.existsSync)(LATEST_FILE))
        return null;
    let meta;
    try {
        meta = JSON.parse(await (0, promises_1.readFile)(LATEST_FILE, 'utf8'));
        if (!meta || typeof meta.file !== 'string' || (0, node_path_1.dirname)((0, node_path_1.resolve)(meta.file)) !== (0, node_path_1.resolve)(BENCHMARK_DIR) || !(0, node_path_1.basename)(meta.file).endsWith('.jsonl'))
            return null;
    }
    catch {
        return null;
    }
    const samples = [];
    try {
        const raw = await (0, promises_1.readFile)(meta.file, 'utf8');
        for (const line of raw.split(/\r?\n/)) {
            if (!line.trim())
                continue;
            try {
                const item = JSON.parse(line);
                if (typeof item.timestamp === 'number' && Number.isFinite(item.timestamp) && typeof item.fps === 'number' && Number.isFinite(item.fps) && item.fps >= 0) {
                    samples.push({ timestamp: item.timestamp, fps: Math.round(item.fps) });
                }
            }
            catch {
                // Ignore one incomplete line if Minecraft was closed while writing.
            }
        }
    }
    catch {
        // The game has not written its first sample yet.
    }
    const first = samples[0]?.timestamp ?? null;
    const last = samples[samples.length - 1]?.timestamp ?? null;
    const elapsedSeconds = first !== null && last !== null ? Math.max(0, (last - first) / 1000) : 0;
    const finished = samples.length >= Math.max(3, meta.durationSeconds - 4) && elapsedSeconds >= meta.durationSeconds - 5;
    const expired = Date.now() > meta.createdAt + meta.durationSeconds * 1000 + 180_000;
    const stoppedEarly = !gameIsRunning && !finished && Date.now() > meta.createdAt + 5000;
    const values = samples.map((s) => s.fps).sort((a, b) => a - b);
    const average = values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
    const lowCount = values.length ? Math.max(1, Math.ceil(values.length * 0.01)) : 0;
    const onePercentLow = lowCount ? values.slice(0, lowCount).reduce((sum, value) => sum + value, 0) / lowCount : null;
    return {
        id: meta.id,
        profileName: meta.profileName,
        versionId: meta.versionId,
        durationSeconds: meta.durationSeconds,
        sampleCount: samples.length,
        averageFps: average === null ? null : Math.round(average),
        onePercentLowFps: onePercentLow === null ? null : Math.round(onePercentLow),
        minFps: values.length ? values[0] : null,
        maxFps: values.length ? values[values.length - 1] : null,
        startedAt: first,
        finishedAt: finished ? last : null,
        status: finished ? 'complete' : expired || stoppedEarly ? 'unavailable' : samples.length ? 'running' : 'waiting',
    };
}
//# sourceMappingURL=benchmark.js.map
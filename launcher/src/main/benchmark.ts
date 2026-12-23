import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import type { FpsBenchmarkResult } from '../shared/types';
import { DATA_DIR } from './store';

const BENCHMARK_DIR = join(DATA_DIR, 'benchmarks');
const LATEST_FILE = join(BENCHMARK_DIR, 'latest.json');
const DEFAULT_SECONDS = 60;

interface BenchmarkMeta {
  id: string;
  profileId: string;
  profileName: string;
  versionId: string;
  file: string;
  createdAt: number;
  durationSeconds: number;
}

export async function createBenchmark(profileId: string, profileName: string, versionId: string): Promise<BenchmarkMeta> {
  await mkdir(BENCHMARK_DIR, { recursive: true });
  const id = randomUUID();
  const file = join(BENCHMARK_DIR, `${id}.jsonl`);
  await writeFile(file, '', 'utf8');
  const meta: BenchmarkMeta = { id, profileId, profileName, versionId, file, createdAt: Date.now(), durationSeconds: DEFAULT_SECONDS };
  await writeFile(LATEST_FILE, JSON.stringify(meta, null, 2), 'utf8');
  return meta;
}

export async function latestBenchmark(gameIsRunning = false): Promise<FpsBenchmarkResult | null> {
  if (!existsSync(LATEST_FILE)) return null;
  let meta: BenchmarkMeta;
  try {
    meta = JSON.parse(await readFile(LATEST_FILE, 'utf8')) as BenchmarkMeta;
    if (!meta || typeof meta.file !== 'string' || dirname(resolve(meta.file)) !== resolve(BENCHMARK_DIR) || !basename(meta.file).endsWith('.jsonl')) return null;
  } catch {
    return null;
  }

  const samples: { timestamp: number; fps: number }[] = [];
  try {
    const raw = await readFile(meta.file, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      if (!line.trim()) continue;
      try {
        const item = JSON.parse(line) as { timestamp?: unknown; fps?: unknown };
        if (typeof item.timestamp === 'number' && Number.isFinite(item.timestamp) && typeof item.fps === 'number' && Number.isFinite(item.fps) && item.fps >= 0) {
          samples.push({ timestamp: item.timestamp, fps: Math.round(item.fps) });
        }
      } catch {
        // Ignore one incomplete line if Minecraft was closed while writing.
      }
    }
  } catch {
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

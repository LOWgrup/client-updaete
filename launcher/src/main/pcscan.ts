// PC taraması: donanımı okur ve oyunda kasmayı azaltan Fabric modlarını önerir.
import { app } from 'electron';
import os from 'node:os';
import { openInstance } from '../core/instances';
import { getProject, latestVersion } from '../core/modrinth';
import type { PcScan, PcTier } from '../shared/types';
import { versionInfo } from './game';
import { findProfile } from './profiles';
import { DATA_DIR } from './store';

const BASE = ['sodium', 'sodium-extra', 'lithium', 'ferrite-core', 'immediatelyfast', 'entityculling', 'moreculling', 'badoptimizations', 'modernfix', 'noisium', 'krypton', 'memoryleakfix'];

async function gpuName(): Promise<string> {
  try {
    const info = (await app.getGPUInfo('complete')) as { auxAttributes?: { glRenderer?: string } };
    const raw = info.auxAttributes?.glRenderer ?? '';
    // "ANGLE (NVIDIA, NVIDIA GeForce ... Direct3D11 ..., D3D11)" -> kart adı
    return /^ANGLE \([^,]+, (.+?)(?: \(0x[0-9A-Fa-f]+\))?(?: Direct3D.*)?, [^,]+\)$/.exec(raw)?.[1] ?? raw;
  } catch {
    return '';
  }
}

export async function scanPc(profileId: string): Promise<PcScan> {
  const totalMb = Math.floor(os.totalmem() / 1024 / 1024);
  const cpus = os.cpus();
  const gpu = await gpuName();
  const weakGpu = /intel.*(hd|uhd|iris)|radeon(\(tm\))? graphics|vega|basic render/i.test(gpu);
  const tier: PcTier = totalMb <= 8600 || cpus.length <= 4 ? 'low' : totalMb >= 15000 && cpus.length >= 8 && !weakGpu ? 'high' : 'medium';
  const wanted = { low: totalMb <= 6200 ? 2048 : 3072, medium: 4096, high: 6144 }[tier];

  const profile = findProfile(profileId);
  const { loader } = await versionInfo(profile.versionId);
  const mods: PcScan['mods'] = [];
  if (loader === 'fabric') {
    const instance = await openInstance(DATA_DIR, profile.id, profile.versionId, loader);
    const installed = new Set((await instance.list('mod')).map((m) => m.projectId));
    for (const slug of tier === 'high' ? [...BASE, 'dynamic-fps', 'c2me-fabric', 'vmp-fabric'] : [...BASE, 'dynamic-fps']) {
      const version = await latestVersion(slug, profile.versionId, [loader]).catch(() => null);
      if (!version) continue;
      const title = (await getProject(version.project_id).catch(() => null))?.title ?? slug;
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

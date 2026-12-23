import AdmZip from 'adm-zip';
import { existsSync } from 'node:fs';
import { cp, mkdir, mkdtemp, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import type { GameProfile } from '../shared/types';
import { profileFolder, findProfile, updateProfile } from './profiles';

const FORMAT = 'lowclient-profile-backup';
const FORMAT_VERSION = 1;
const MAX_BACKUP_BYTES = 800 * 1024 * 1024;
const BACKUP_ITEMS = new Set(['mods', 'config', 'resourcepacks', 'shaderpacks', 'saves', 'screenshots', 'options.txt', 'servers.dat', 'servers.dat_old', 'defaultconfigs', 'datapacks', 'schematics', '.lowclient-fps-original.json']);

async function measure(path: string): Promise<number> {
  const info = await stat(path);
  if (info.isFile()) return info.size;
  if (!info.isDirectory()) return 0;
  let total = 0;
  for (const name of await readdir(path)) total += await measure(join(path, name));
  return total;
}

export async function createProfileBackup(profileId: string, destination: string): Promise<void> {
  const profile = findProfile(profileId);
  const source = profileFolder(profileId);
  const zip = new AdmZip();
  const contents: string[] = [];
  let totalBytes = 0;
  for (const item of await readdir(source).catch(() => [] as string[])) {
    if (!BACKUP_ITEMS.has(item)) continue;
    const full = join(source, item);
    if (!existsSync(full)) continue;
    totalBytes += await measure(full);
    if (totalBytes > MAX_BACKUP_BYTES) throw new Error('Profile backup is larger than 800 MB. Remove large screenshots or worlds, then try again.');
    const info = await stat(full);
    if (info.isDirectory()) zip.addLocalFolder(full, item);
    else zip.addLocalFile(full, '');
    contents.push(item);
  }
  zip.addFile('lowclient-profile.json', Buffer.from(JSON.stringify({
    format: FORMAT,
    formatVersion: FORMAT_VERSION,
    createdAt: Date.now(),
    profile: { name: profile.name, versionId: profile.versionId, memoryMb: profile.memoryMb, icon: profile.icon, color: profile.color, loader: profile.loader ?? null } satisfies Pick<GameProfile, 'name' | 'versionId' | 'memoryMb' | 'icon' | 'color' | 'loader'>,
    contents,
  }, null, 2), 'utf8'));
  await mkdir(dirname(destination), { recursive: true });
  zip.writeZip(destination);
}

export async function restoreProfileBackup(profileId: string, archivePath: string): Promise<void> {
  const profile = findProfile(profileId);
  let zip: AdmZip;
  try {
    zip = new AdmZip(archivePath);
  } catch {
    throw new Error('This file is not a valid LOW CLIENT profile backup.');
  }
  const entries = zip.getEntries();
  const metaEntry = entries.find((entry) => entry.entryName === 'lowclient-profile.json');
  if (!metaEntry) throw new Error('LOW CLIENT backup information is missing.');
  let meta: { format?: string; formatVersion?: number; profile?: { name?: unknown; versionId?: string; memoryMb?: unknown; icon?: unknown; color?: unknown; loader?: unknown }; contents?: string[] };
  try {
    meta = JSON.parse(metaEntry.getData().toString('utf8')) as typeof meta;
  } catch {
    throw new Error('LOW CLIENT backup information is damaged.');
  }
  if (meta.format !== FORMAT || meta.formatVersion !== FORMAT_VERSION || !Array.isArray(meta.contents)) throw new Error('Unsupported LOW CLIENT backup version.');
  if (meta.profile?.versionId !== profile.versionId) throw new Error(`This backup is for Minecraft ${meta.profile?.versionId ?? 'unknown'}, but the selected profile uses ${profile.versionId}.`);

  let expandedBytes = 0;
  for (const entry of entries) {
    const parts = entry.entryName.replace(/\\/g, '/').split('/');
    if (entry.entryName.startsWith('/') || /^[A-Za-z]:/.test(entry.entryName) || parts.some((part) => part === '..')) throw new Error('The backup contains an unsafe file path.');
    if (entry.entryName !== 'lowclient-profile.json' && !BACKUP_ITEMS.has(parts[0])) throw new Error('The backup contains an unsupported file.');
    expandedBytes += entry.header.size;
    if (expandedBytes > MAX_BACKUP_BYTES) throw new Error('This backup is larger than the 800 MB safety limit.');
  }
  const contents = [...new Set(meta.contents)].filter((item): item is string => typeof item === 'string' && BACKUP_ITEMS.has(item));
  const target = profileFolder(profileId);
  const staging = await mkdtemp(join(dirname(target), 'backup-restore-'));
  try {
    for (const entry of entries) {
      if (entry.isDirectory || entry.entryName === 'lowclient-profile.json') continue;
      const normalized = entry.entryName.replace(/\\/g, '/');
      const dest = resolve(staging, normalized);
      if (!dest.startsWith(resolve(staging) + sep) && dest !== resolve(staging)) throw new Error('The backup contains an unsafe file path.');
      await mkdir(dirname(dest), { recursive: true });
      await writeFile(dest, entry.getData());
    }
    await mkdir(target, { recursive: true });
    for (const item of contents) {
      const staged = join(staging, item);
      const live = join(target, item);
      await rm(live, { recursive: true, force: true });
      if (existsSync(staged)) await cp(staged, live, { recursive: true, force: true });
    }
    const saved = meta.profile ?? {};
    const patch: { name?: string; memoryMb?: number | null; icon?: string | null; color?: string | null; loader?: 'fabric' | 'legacy-fabric' | 'quilt' | null } = {};
    if (typeof saved.name === 'string') patch.name = saved.name;
    if (saved.memoryMb === null || (typeof saved.memoryMb === 'number' && Number.isFinite(saved.memoryMb))) patch.memoryMb = saved.memoryMb as number | null;
    if (saved.icon === null || typeof saved.icon === 'string') patch.icon = saved.icon as string | null;
    if (saved.color === null || typeof saved.color === 'string') patch.color = saved.color as string | null;
    if (saved.loader === null || saved.loader === 'fabric' || saved.loader === 'legacy-fabric' || saved.loader === 'quilt') patch.loader = saved.loader as 'fabric' | 'legacy-fabric' | 'quilt' | null;
    if (Object.keys(patch).length) updateProfile(profileId, patch);
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}

export function backupSuggestedName(profile: GameProfile): string {
  const safeName = profile.name.replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'profile';
  return `LOW-CLIENT-${safeName}-${new Date().toISOString().replace(/[:.]/g, '-')}.zip`;
}

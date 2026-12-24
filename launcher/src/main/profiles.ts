// Spielprofile (wie bei Lunar): jedes Profil hat seine Minecraft-Version, eigene Mods, Einstellungen und Welten.
// Die Minecraft-Dateien selbst (Libraries, Assets, Java) teilen sich alle Profile einer Version.
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { cp, mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { LocalizedError } from '../shared/i18n';
import { cleanProfileColor, cleanProfileIcon } from '../shared/profile-style';
import type { GameProfile, ProfileInput, ProfilePatch, ProfilesState } from '../shared/types';
import { instanceDir } from '../core/instances';
import { DATA_DIR, getProfilesFile, saveProfilesFile } from './store';

/** Diese Teile eines Spielordners werden beim Kopieren mitgenommen – keine Welten, Screenshots oder Logs. */
const COPIED_ITEMS = ['mods', 'config', 'resourcepacks', 'shaderpacks', 'options.txt', 'ezclient-index.json'];

export function profilesState(): ProfilesState {
  const file = getProfilesFile();
  return { profiles: file.profiles.map(withStyle), activeId: file.activeId };
}

/** Profile aus älteren Versionen haben noch kein Symbol und keine Farbe. */
function withStyle(p: GameProfile): GameProfile {
  return { ...p, icon: cleanProfileIcon(p.icon), color: cleanProfileColor(p.color) };
}

export function findProfile(id: string): GameProfile {
  const profile = getProfilesFile().profiles.find((p) => p.id === id);
  if (!profile) throw new LocalizedError('profiles.notFound');
  return profile;
}

/** Spielordner eines Profils (eigene Mods, Welten, Einstellungen). */
export function profileFolder(id: string): string {
  return instanceDir(DATA_DIR, id);
}

function cleanName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed || Array.from(trimmed).length > 48 || /[\u0000-\u001f\u007f]/.test(trimmed)) {
    throw new LocalizedError('profiles.nameInvalid');
  }
  return trimmed;
}

/**
 * Legt beim ersten Start die Profile an. Jeder Spielordner aus der Zeit vor den Profilen (einer pro
 * Version) wird als Profil übernommen – nichts geht verloren. Gibt es keinen, entsteht ein Profil
 * für die zuletzt benutzte Version.
 */
export function ensureDefaultProfile(versions: { id: string; ezclient: boolean }[], lastVersion: string | null): void {
  if (getProfilesFile().profiles.length) return;
  const supported = versions.filter((v) => v.ezclient).map((v) => v.id);
  if (!supported.length) return;
  const existing = supported.filter((id) => existsSync(profileFolder(id)));
  const versionIds = existing.length
    ? existing
    : [lastVersion && supported.includes(lastVersion) ? lastVersion : supported[0]];
  const active = lastVersion && versionIds.includes(lastVersion) ? lastVersion : versionIds[0];
  saveProfilesFile((file) => {
    for (const versionId of versionIds) {
      // Alte Ordner behalten ihren Namen als Profil-ID, damit ihre Mods und Welten erhalten bleiben
      const id = existing.includes(versionId) ? versionId : randomUUID();
      file.profiles.push({ id, name: versionId, versionId, memoryMb: null, icon: null, color: null, createdAt: Date.now() });
      if (versionId === active) file.activeId = id;
    }
  });
}

export function createProfile(input: ProfileInput, id: string = randomUUID()): ProfilesState {
  const profile: GameProfile = {
    id,
    name: cleanName(input.name),
    versionId: input.versionId,
    memoryMb: input.memoryMb,
    icon: cleanProfileIcon(input.icon),
    color: cleanProfileColor(input.color),
    loader: input.loader ?? null,
    createdAt: Date.now(),
  };
  saveProfilesFile((file) => {
    file.profiles.push(profile);
    file.activeId ??= id;
  });
  return profilesState();
}

export function updateProfile(id: string, patch: ProfilePatch): ProfilesState {
  findProfile(id);
  saveProfilesFile((file) => {
    const profile = file.profiles.find((p) => p.id === id)!;
    if (patch.name !== undefined) profile.name = cleanName(patch.name);
    if (patch.versionId !== undefined) profile.versionId = patch.versionId;
    if (patch.memoryMb !== undefined) profile.memoryMb = patch.memoryMb;
    if (patch.icon !== undefined) profile.icon = cleanProfileIcon(patch.icon);
    if (patch.color !== undefined) profile.color = cleanProfileColor(patch.color);
    if (patch.loader !== undefined) profile.loader = patch.loader;
  });
  return profilesState();
}

/** Kopiert Mods, Einstellungen und Ressourcenpakete in ein neues Profil; Welten bleiben beim Original. */
export async function duplicateProfile(id: string, name: string): Promise<ProfilesState> {
  const source = findProfile(id);
  const copyId = randomUUID();
  const from = profileFolder(source.id);
  if (existsSync(from)) {
    const to = profileFolder(copyId);
    await mkdir(to, { recursive: true });
    for (const item of COPIED_ITEMS) {
      const path = join(from, item);
      if (existsSync(path)) await cp(path, join(to, item), { recursive: true });
    }
  }
  return createProfile({ name, versionId: source.versionId, memoryMb: source.memoryMb, icon: source.icon, color: source.color, loader: source.loader ?? null }, copyId);
}

/** Löscht das Profil samt Spielordner (Welten und Mods sind dann weg). */
export async function deleteProfile(id: string): Promise<ProfilesState> {
  findProfile(id);
  saveProfilesFile((file) => {
    file.profiles = file.profiles.filter((p) => p.id !== id);
    if (file.activeId === id) file.activeId = file.profiles[0]?.id ?? null;
  });
  await rm(profileFolder(id), { recursive: true, force: true });
  return profilesState();
}

export function setActiveProfile(id: string): ProfilesState {
  findProfile(id);
  saveProfilesFile((file) => {
    file.activeId = id;
  });
  return profilesState();
}

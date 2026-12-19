// Skins: nach Spielername suchen, in der eigenen Bibliothek speichern und auf den aktiven Account hochladen.
// Quellen: Mojang-API (Name -> UUID), Session-Server (Texturen), Minecraft-Services (Upload).
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { LocalizedError } from '../shared/i18n';
import type { SkinEntry, SkinLookup } from '../shared/types';
import { selectedAccount, validMinecraftToken } from './accounts';
import { DATA_DIR } from './store';

const DIR = join(DATA_DIR, 'skins');
const INDEX = join(DIR, 'index.json');
const NAME = /^[A-Za-z0-9_]{3,16}$/;
const TIMEOUT = 15000;

interface StoredSkin {
  uuid: string;
  name: string;
  model: 'classic' | 'slim';
  savedAt: number;
}

async function getJson<T>(url: string): Promise<T | null> {
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT) });
  if (res.status === 204 || res.status === 404) return null;
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return (await res.json()) as T;
}

/** Sucht einen Spieler und liefert seinen Skin (PNG als Base64). */
export async function lookupSkin(name: string): Promise<SkinLookup> {
  if (!NAME.test(name)) throw new LocalizedError('skins.invalidName');
  const profile = await getJson<{ id: string; name: string }>(
    `https://api.mojang.com/users/profiles/minecraft/${encodeURIComponent(name)}`,
  );
  if (!profile) throw new LocalizedError('skins.notFound');
  const session = await getJson<{ properties?: { name: string; value: string }[] }>(
    `https://sessionserver.mojang.com/session/minecraft/profile/${profile.id}`,
  );
  const prop = session?.properties?.find((p) => p.name === 'textures');
  if (!prop) throw new LocalizedError('skins.noSkin');
  const textures = JSON.parse(Buffer.from(prop.value, 'base64').toString('utf8')) as {
    textures?: { SKIN?: { url: string; metadata?: { model?: string } } };
  };
  const skin = textures.textures?.SKIN;
  if (!skin) throw new LocalizedError('skins.noSkin');
  const res = await fetch(skin.url, { signal: AbortSignal.timeout(TIMEOUT) });
  if (!res.ok) throw new LocalizedError('skins.noSkin');
  const png = Buffer.from(await res.arrayBuffer());
  return {
    uuid: profile.id,
    name: profile.name,
    model: skin.metadata?.model === 'slim' ? 'slim' : 'classic',
    png: png.toString('base64'),
  };
}

async function readIndex(): Promise<StoredSkin[]> {
  try {
    return JSON.parse(await readFile(INDEX, 'utf8')) as StoredSkin[];
  } catch {
    return [];
  }
}

async function writeIndex(list: StoredSkin[]): Promise<void> {
  await mkdir(DIR, { recursive: true });
  await writeFile(INDEX, JSON.stringify(list, null, 2));
}

/** Speichert einen gefundenen Skin in der Bibliothek (ersetzt einen vorhandenen mit gleicher UUID). */
export async function saveSkin(name: string): Promise<SkinEntry> {
  const found = await lookupSkin(name);
  await mkdir(DIR, { recursive: true });
  await writeFile(join(DIR, `${found.uuid}.png`), Buffer.from(found.png, 'base64'));
  const entry: StoredSkin = { uuid: found.uuid, name: found.name, model: found.model, savedAt: Date.now() };
  await writeIndex([entry, ...(await readIndex()).filter((s) => s.uuid !== found.uuid)]);
  return { ...entry, png: found.png };
}

/** Alle gespeicherten Skins, neueste zuerst. */
export async function listSkins(): Promise<SkinEntry[]> {
  const list = await readIndex();
  return Promise.all(
    list.map(async (s) => ({
      ...s,
      png: await readFile(join(DIR, `${s.uuid}.png`))
        .then((b) => b.toString('base64'))
        .catch(() => null),
    })),
  );
}

export async function removeSkin(uuid: string): Promise<void> {
  await writeIndex((await readIndex()).filter((s) => s.uuid !== uuid));
  await rm(join(DIR, `${uuid}.png`), { force: true });
}

/** Lädt einen gespeicherten Skin auf den aktiven Microsoft-Account hoch. */
export async function applySkin(uuid: string): Promise<void> {
  const account = selectedAccount();
  if (!account) throw new LocalizedError('cosmetics.loginRequired');
  if (account.type === 'offline') throw new LocalizedError('skins.offline');
  const entry = (await readIndex()).find((s) => s.uuid === uuid);
  if (!entry) throw new LocalizedError('skins.notFound');
  const png = await readFile(join(DIR, `${uuid}.png`));
  const token = await validMinecraftToken(account);
  const form = new FormData();
  form.append('variant', entry.model);
  form.append('file', new Blob([png], { type: 'image/png' }), `${entry.name}.png`);
  const res = await fetch('https://api.minecraftservices.com/minecraft/profile/skins', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
    signal: AbortSignal.timeout(TIMEOUT),
  });
  if (!res.ok) throw new LocalizedError('skins.uploadFailed');
}

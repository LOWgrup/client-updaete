// Verbindung zum ezclient-Cosmetics-Server (siehe Ordner backend/).
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { app } from 'electron';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { LocalizedError, translate } from '../shared/i18n';
import type {
  CapeChoice,
  Cosmetic,
  CosmeticSlot,
  CosmeticsState,
  Equipment,
  NewsItem,
  NameMcCape,
  OfficialCape,
  OfficialCapesState,
  Rarity,
} from '../shared/types';
import { fetchJson, HttpError, postJson } from '../core/http';
import { joinSession } from '../core/microsoft';
import { selectedAccount, validMinecraftToken } from './accounts';
import { apiUrl as api, DEV_MODE, getAccountsFile, getSettings, saveSettings, type StoredAccount } from './store';

const t = (key: Parameters<typeof translate>[1]) => translate(getSettings().language, key);
const NOTHING: Equipment = { cape: null, hat: null, face: null, back: null, wings: null, pet: null };

// 19 LOW CLIENT gift capes are bundled with the launcher so the gallery is never empty.
// Equipping/synchronizing them for other players still requires the configured cosmetics server.
const GIFT_CAPES = [
  ['low_gift_wave', 'Dalga', 'Wave'],
  ['low_gift_tree', 'Yılbaşı Ağacı', 'Holiday Tree'],
  ['low_gift_goose', 'Kaz', 'Goose'],
  ['low_gift_redeyes', 'Kızıl Bakış', 'Red Gaze'],
  ['low_gift_frost', 'Buz Yüzü', 'Frost Face'],
  ['low_gift_ember', 'Kor', 'Ember'],
  ['low_gift_teal', 'Turkuaz Gölge', 'Teal Shadow'],
  ['low_gift_sky', 'Gökyüzü', 'Sky'],
  ['low_gift_bolt', 'Şimşek', 'Bolt'],
  ['low_gift_wings', 'Kızıl Kanat', 'Red Wings'],
  ['low_gift_ghost', 'Hayalet', 'Ghost'],
  ['low_gift_mono', 'Siyah Beyaz', 'Monochrome'],
  ['low_gift_star', 'Yıldız', 'Star'],
  ['low_gift_totem', 'Totem', 'Totem'],
  ['low_gift_voideyes', 'Beyaz Göz', 'White Eyes'],
  ['low_gift_nightfire', 'Gece Ateşi', 'Night Fire'],
  ['low_gift_pink', 'Pembe', 'Pink'],
  ['low_gift_royalfire', 'Kraliyet Alevi', 'Royal Flame'],
  ['low_gift_crimson', 'Kızıl Alev', 'Crimson Flame'],
] as const;
const GIFT_CAPE_DIR = app.isPackaged
  ? join(process.resourcesPath, 'cape-assets')
  : join(__dirname, '..', '..', 'assets', 'capes');
function bundledGiftCapes(): Cosmetic[] {
  return GIFT_CAPES.map(([id, tr, en]) => ({
    id, type: 'cape', rarity: 'common', names: { en, tr },
    textureUrl: pathToFileURL(join(GIFT_CAPE_DIR, `${id}.png`)).href,
    modelUrl: null, thumbnailUrl: null,
  }));
}

/** Antwort des Servers je Spieler: Auswahl + ggf. eigenes Cape */
type PlayerEntry = Equipment & { customCape?: string | null };

interface CatalogEntry {
  id: string;
  type: CosmeticSlot;
  rarity?: Rarity;
  names: Cosmetic['names'];
  texture: string;
  model: string | null;
  thumbnail: string | null;
}

/** ezclient-Sitzungen je Account und Server-Adresse (gelten 30 Tage, hier nur bis zum Beenden des Launchers gemerkt). */
const sessions = new Map<string, { token: string; expiresAt: number }>();

/**
 * Sitzung beim Cosmetics-Server. Der Minecraft-Token geht dabei nur an Mojang: Wir melden uns dort mit einer
 * Kennung vom ezclient-Server an, und der fragt bei Mojang nach, wer das war.
 */
export async function cosmeticsSession(account: StoredAccount): Promise<string> {
  const key = `${account.id}@${api()}`;
  const cached = sessions.get(key);
  if (cached && cached.expiresAt - Date.now() > 24 * 60 * 60 * 1000) return cached.token;
  const accessToken = await validMinecraftToken(account);
  // nach einer Token-Erneuerung stehen Name/UUID frisch in der Account-Datei
  const fresh = getAccountsFile().accounts.find((a) => a.id === account.id) ?? account;
  const { serverId } = await postJson<{ serverId: string }>(`${api()}/api/auth/challenge`, {});
  await joinSession(accessToken, fresh.uuid, serverId);
  const session = await postJson<{ token: string; expiresAt: number }>(`${api()}/api/auth/session`, { name: fresh.name, serverId });
  sessions.set(key, session);
  return session.token;
}

async function authHeaders(): Promise<Record<string, string>> {
  const account = selectedAccount();
  if (!account) throw new LocalizedError('cosmetics.loginRequired');
  if (account.type === 'offline') {
    // Nur zum Testen: der Server akzeptiert das nur, wenn er im Testmodus läuft.
    if (!DEV_MODE) throw new LocalizedError('cosmetics.microsoftOnly');
    return { 'X-Dev-Uuid': account.uuid };
  }
  return { Authorization: `Bearer ${await cosmeticsSession(account)}` };
}

export async function cosmeticsState(): Promise<CosmeticsState> {
  if (!api()) return { online: false, catalog: bundledGiftCapes(), equipped: { ...NOTHING, cape: getSettings().localCape ?? null }, customCape: null, error: null };
  let catalog: Cosmetic[];
  try {
    const list = await fetchJson<CatalogEntry[]>(`${api()}/api/cosmetics`);
    catalog = list.map((c) => ({
      id: c.id,
      type: c.type,
      rarity: c.rarity ?? 'common',
      names: c.names ?? {},
      textureUrl: api() + c.texture,
      modelUrl: c.model ? api() + c.model : null,
      thumbnailUrl: c.thumbnail ? api() + c.thumbnail : null,
    }));
  } catch {
    // The free LOW CLIENT gift capes are independent from the cosmetics service.
    // Keep the gallery and the locally selected cape available if the service is down.
    return { online: false, catalog: bundledGiftCapes(), equipped: { ...NOTHING, cape: getSettings().localCape ?? null }, customCape: null, error: null };
  }

  const account = selectedAccount();
  // Gift capes are always available, including to users without a premium subscription
  // and even before they sign in to a cosmetics account.
  const giftCapes = bundledGiftCapes();
  catalog = [...giftCapes, ...catalog.filter((item) => !giftCapes.some((gift) => gift.id === item.id))];
  if (!account) return { online: true, catalog, equipped: { ...NOTHING, cape: getSettings().localCape ?? null }, customCape: null, error: null };

  const players = await fetchJson<Record<string, PlayerEntry>>(`${api()}/api/players?uuids=${account.uuid}`).catch(
    () => ({}) as Record<string, PlayerEntry>,
  );
  const { customCape = null, ...slots } = players[account.uuid] ?? NOTHING;
  // A locally selected gift cape takes precedence over server/premium cosmetics.
  const localCape = getSettings().localCape;
  if (localCape) slots.cape = localCape;
  if (customCape) {
    // eigenes Cape erscheint als erstes Cape im Katalog (Name übersetzt die Oberfläche)
    catalog.unshift({
      id: customCape,
      type: 'cape',
      rarity: 'legendary',
      names: {},
      textureUrl: `${api()}/textures/capes/${customCape}.png`,
      modelUrl: null,
      thumbnailUrl: null,
      custom: true,
    });
  }
  const error = account.type === 'offline' && !DEV_MODE ? t('cosmetics.microsoftOnly') : null;
  return { online: true, catalog, equipped: { ...NOTHING, ...slots }, customCape, error };
}

/** 3D-Modell eines Cosmetics (JSON) – über den Hauptprozess, weil die Oberfläche keine fremden Server abfragen darf. */
export async function cosmeticModel(id: string): Promise<unknown> {
  if (!/^[a-z0-9_]+$/.test(id)) throw new Error('invalid id');
  return fetchJson(`${api()}/models/${id}.json`);
}

export async function equip(slot: CosmeticSlot, id: string | null): Promise<CosmeticsState> {
  await send('/api/me', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ [slot]: id }) });
  return cosmeticsState();
}

/** Fertiges Cape-PNG (2:1) hochladen – der Server zieht es direkt an. */
export async function uploadCape(png: Buffer): Promise<CosmeticsState> {
  await send('/api/me/cape', { method: 'PUT', headers: { 'Content-Type': 'image/png' }, body: png });
  return cosmeticsState();
}

export async function removeCustomCape(): Promise<CosmeticsState> {
  await send('/api/me/cape', { method: 'DELETE' });
  return cosmeticsState();
}

async function send(path: string, init: RequestInit, retry = true): Promise<void> {
  try {
    await fetchJson(`${api()}${path}`, { ...init, headers: { ...(init.headers as Record<string, string>), ...(await authHeaders()) } });
  } catch (e) {
    // Sitzung abgelaufen (z. B. Server neu aufgesetzt) → einmal neu anmelden
    if (e instanceof HttpError && e.status === 401 && retry && sessions.size) {
      sessions.clear();
      return send(path, init, false);
    }
    if (e instanceof HttpError) throw new LocalizedError('error.server', { details: serverMessage(e) });
    throw e;
  }
}

/** Fehlermeldung aus der Server-Antwort ({"error": "..."}) – sonst Statuscode. */
function serverMessage(e: HttpError): string {
  try {
    return (JSON.parse(e.body) as { error?: string }).error ?? String(e.status);
  } catch {
    return e.body || String(e.status);
  }
}

/** Copy the selected bundled cape into the active Minecraft instance for local rendering. */
export async function syncLocalCape(gameDir: string): Promise<void> {
  const id = getSettings().localCape;
  if (id === undefined) return; // preserve a locally uploaded cape unless the launcher explicitly manages this slot
  const targetDir = join(gameDir, 'config', 'ezclient');
  const targetCape = join(targetDir, 'cape.png');
  await mkdir(targetDir, { recursive: true });
  if (id && GIFT_CAPES.some(([giftId]) => giftId === id)) {
    await copyFile(join(GIFT_CAPE_DIR, `${id}.png`), targetCape);
    const props = join(targetDir, 'look.properties');
    let content = '';
    try { content = await readFile(props, 'utf8'); } catch { /* first run */ }
    const lines = content.split(/\r?\n/).filter((line) => line && !line.startsWith('cape='));
    lines.push('cape=local');
    await writeFile(props, `${lines.join('\n')}\n`, 'utf8');
  } else {
    // Remove only the local cape selection; keep any other local-look properties.
    const props = join(targetDir, 'look.properties');
    let content = '';
    try { content = await readFile(props, 'utf8'); } catch { /* no file yet */ }
    const lines = content.split(/\r?\n/).filter((line) => line && !line.startsWith('cape='));
    if (lines.length) await writeFile(props, `${lines.join('\n')}\n`, 'utf8');
    else await writeFile(props, '', 'utf8');
    try { await rm(targetCape, { force: true }); } catch { /* ignore */ }
  }
}

export async function news(): Promise<NewsItem[]> {
  if (!api()) return bundledNews();
  return fetchJson<NewsItem[]>(`${api()}/api/news`).catch(() => bundledNews());
}

/** Ohne Server: die mitgelieferten News (Stand beim Bauen des Launchers). */
async function bundledNews(): Promise<NewsItem[]> {
  try {
    return JSON.parse(await readFile(join(__dirname, '..', 'renderer', 'assets', 'news', 'news.json'), 'utf8')) as NewsItem[];
  } catch {
    return [];
  }
}

// ---------- Minecraft-Pelerinen und zufällige Pelerin ----------
const MOJANG_PROFILE_URL = 'https://api.minecraftservices.com/minecraft/profile';
const MOJANG_ACTIVE_CAPE_URL = 'https://api.minecraftservices.com/minecraft/profile/capes/active';
/** Pelerinen-Bilder kommen nur von diesem Host – der Launcher lädt keine beliebigen Adressen. */
const TEXTURE_HOST = 'textures.minecraft.net';

interface MojangCape {
  id: string;
  state?: 'ACTIVE' | 'INACTIVE';
  url?: string;
  alias?: string;
}

const textureCache = new Map<string, string>();

/** Bild einer Minecraft-Pelerin als data:-URL (nur von textures.minecraft.net). */
async function textureDataUrl(url: string | undefined): Promise<string | null> {
  if (!url) return null;
  const parsed = new URL(url);
  if (parsed.hostname !== TEXTURE_HOST) return null;
  const cached = textureCache.get(url);
  if (cached) return cached;
  const res = await fetch(parsed);
  if (!res.ok) return null;
  const dataUrl = `data:image/png;base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`;
  textureCache.set(url, dataUrl);
  return dataUrl;
}

/** Alle Pelerinen, die dem gewählten Minecraft-Account gehören (aus dem Mojang-Profil). */
/**
 * Holt die auf NameMC für den ausgewählten Spielernamen gespeicherten Cape-Einträge.
 * NameMC stellt dafür keine stabile öffentliche API bereit; deshalb wird die öffentliche Profilseite
 * gelesen. Die Ergebnisse sind reine Vorschau/Verweise und werden nicht als Mojang-eigene Capes ausgegeben.
 */
export async function nameMcCapesState(): Promise<NameMcCape[]> {
  const account = selectedAccount();
  if (!account?.name) return [];
  const username = account.name.trim();
  if (!/^[A-Za-z0-9_]{1,16}$/.test(username)) return [];
  const headers = { 'User-Agent': 'LOW-Client/1.0 (Minecraft cape preview)', 'Accept': 'text/html' };
  try {
    const profileResponse = await fetch(`https://namemc.com/profile/${encodeURIComponent(username)}`, { headers, signal: AbortSignal.timeout(10000) });
    if (!profileResponse.ok) return [];
    const html = await profileResponse.text();
    const ids = [...new Set([...html.matchAll(/href=["'](?:https?:\/\/namemc\.com)?\/cape\/([a-f0-9]{8,64})["']/gi)].map((m) => m[1]))].slice(0, 24);
    const results = await Promise.all(ids.map(async (id): Promise<NameMcCape | null> => {
      try {
        const pageUrl = `https://namemc.com/cape/${id}`;
        const page = await fetch(pageUrl, { headers, signal: AbortSignal.timeout(8000) });
        if (!page.ok) return null;
        const capeHtml = await page.text();
        const match = capeHtml.match(/https?:\/\/texture\.namemc\.com\/[a-z0-9/._-]+\.png(?:\?[^\"'\s<>]*)?/i);
        if (!match) return null;
        const textureUrl = match[0].replace(/&amp;/g, '&');
        // Only allow NameMC's texture host; never pass arbitrary page URLs to the renderer.
        const parsed = new URL(textureUrl);
        if (parsed.hostname !== 'texture.namemc.com') return null;
        const image = await fetch(parsed, { headers: { 'User-Agent': headers['User-Agent'] }, signal: AbortSignal.timeout(8000) });
        if (!image.ok) return null;
        const data = Buffer.from(await image.arrayBuffer());
        if (data.length > 2_000_000) return null;
        const textureData = `data:image/png;base64,${data.toString('base64')}`;
        const title = capeHtml.match(/<title[^>]*>(.*?)<\/title>/is)?.[1]?.replace(/\s+/g, ' ').trim();
        return { id, name: title?.replace(/\s*[-|].*$/, '') || `NameMC Cape ${id.slice(0, 6)}`, textureUrl: textureData, pageUrl };
      } catch { return null; }
    }));
    return results.filter((cape): cape is NameMcCape => cape !== null);
  } catch {
    return [];
  }
}

export async function officialCapesState(): Promise<OfficialCapesState> {
  const account = selectedAccount();
  if (!account || account.type !== 'microsoft') return { available: false, capes: [], error: null };
  try {
    const token = await validMinecraftToken(account);
    const profile = await fetchJson<{ capes?: MojangCape[] }>(MOJANG_PROFILE_URL, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const capes = await Promise.all(
      (profile.capes ?? []).map(async (c): Promise<OfficialCape> => ({
        id: c.id,
        alias: c.alias || c.id,
        active: c.state === 'ACTIVE',
        textureUrl: await textureDataUrl(c.url).catch(() => null),
      })),
    );
    return { available: true, capes, error: null };
  } catch {
    return { available: false, capes: [], error: t('cosmetics.officialUnavailable') };
  }
}

/** Setzt die aktive Minecraft-Pelerin (mit capeId) oder blendet sie aus (ohne capeId). */
async function setOfficialActive(capeId: string | null): Promise<void> {
  const account = selectedAccount();
  if (!account || account.type !== 'microsoft') throw new LocalizedError('cosmetics.microsoftOnly');
  const token = await validMinecraftToken(account);
  const res = await fetch(MOJANG_ACTIVE_CAPE_URL, {
    method: capeId ? 'PUT' : 'DELETE',
    headers: { Authorization: `Bearer ${token}`, ...(capeId ? { 'Content-Type': 'application/json' } : {}) },
    body: capeId ? JSON.stringify({ capeId }) : undefined,
  });
  if (!res.ok) throw new LocalizedError('cosmetics.officialFailed', { status: res.status });
}

/**
 * Eine Pelerin anziehen. Immer nur eine ist sichtbar: entweder eine LOW-Pelerin oder eine Minecraft-Pelerin.
 * Eine Minecraft-Pelerin wird als aktive Pelerin des Mojang-Profils gesetzt (dann sehen sie alle Spieler).
 */
export async function chooseCape(choice: CapeChoice): Promise<CosmeticsState> {
  // LOW CLIENT gift capes are free local cosmetics. They never require a premium
  // entitlement, a cosmetics-server address, or an authenticated cosmetics session.
  if (choice.kind === 'client' && GIFT_CAPES.some(([id]) => id === choice.id)) {
    // Save locally first: selecting a free gift never depends on Premium, login, or server availability.
    saveSettings({ localCape: choice.id, randomCape: false });
    // If a cosmetics server and account are configured, also publish the free selection so other
    // LOW CLIENT players can see it. A failed sync must never undo the local selection.
    const account = selectedAccount();
    if (api() && account && (account.type === 'microsoft' || DEV_MODE)) {
      try {
        await send('/api/me', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cape: choice.id }),
        });
      } catch (error) {
        console.warn('[LOW CLIENT] Free cape saved locally; multiplayer sync unavailable:', error);
      }
    }
    return cosmeticsState();
  }
  if (choice.kind === 'none' && !api()) {
    saveSettings({ localCape: null, randomCape: false });
    return cosmeticsState();
  }
  if (choice.kind === 'official') saveSettings({ localCape: null, randomCape: false });
  if (choice.kind === 'none') saveSettings({ localCape: null, randomCape: false });
  const official = await officialCapesState();
  const active = official.capes.find((c) => c.active);
  const json = { 'Content-Type': 'application/json' };
  if (choice.kind === 'official') {
    if (!official.capes.some((c) => c.id === choice.id)) throw new LocalizedError('cosmetics.notOwned');
    await setOfficialActive(choice.id);
    if (api()) await send('/api/me', { method: 'PUT', headers: json, body: JSON.stringify({ cape: null }) });
  } else {
    if (api()) {
      await send('/api/me', {
        method: 'PUT',
        headers: json,
        body: JSON.stringify({ cape: choice.kind === 'client' ? choice.id : null }),
      });
    }
    if (active) await setOfficialActive(null);
  }
  return cosmeticsState();
}

/** Zufällig eine Pelerin aus allen eigenen wählen: Minecraft-Pelerinen und LOW-Pelerinen (eigene Uploads zählen nicht). */
export async function randomCapePick(): Promise<CapeChoice | null> {
  const [official, state] = await Promise.all([officialCapesState(), cosmeticsState()]);
  const pool: CapeChoice[] = [
    ...official.capes.map((c): CapeChoice => ({ kind: 'official', id: c.id })),
    ...state.catalog
      .filter((c) => c.type === 'cape' && !c.custom)
      .map((c): CapeChoice => ({ kind: 'client', id: c.id })),
  ];
  return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
}

/** Zieht eine neue Zufalls-Pelerin an (beim Spielstart und beim Einschalten). */
export async function applyRandomCape(): Promise<void> {
  const pick = await randomCapePick();
  if (pick) await chooseCape(pick);
}

/** Zufällige Pelerin einschalten und sofort eine anziehen. */
export async function enableRandomCape(): Promise<CosmeticsState> {
  await applyRandomCape();
  return cosmeticsState();
}

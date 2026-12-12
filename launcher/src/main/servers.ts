// Server-Liste mit Live-Status (Spielerzahl, Symbol, MOTD) – direkt beim Server abgefragt, notfalls über mcstatus.io.
import type { ServerInfo } from '../shared/types';
import { fetchJson } from '../core/http';
import { pingServer, probeLoginMode, type PingResult as ServerStatus } from '../core/serverping';
import { LocalizedError } from '../shared/i18n';
import { selectedAccount } from './accounts';
import { getSettings } from './store';

/** Empfohlene Server – große, bekannte Netzwerke mit PvP. */
const FEATURED: { address: string; name: string }[] = [
  { address: 'mc.hypixel.net', name: 'Hypixel' },
  { address: 'minemen.club', name: 'Minemen Club' },
  { address: 'play.pvplegacy.net', name: 'PvP Legacy' },
  { address: 'gommehd.net', name: 'GommeHD' },
  { address: 'play.cubecraft.net', name: 'CubeCraft' },
  { address: 'play.wynncraft.com', name: 'Wynncraft' },
  { address: 'hub.mc-complex.com', name: 'Complex Gaming' },
  { address: 'play.manacube.com', name: 'ManaCube' },
];

interface StatusResponse {
  online: boolean;
  players?: { online: number; max: number };
  motd?: { clean: string };
  icon?: string | null;
  version?: { name_clean?: string; protocol?: number };
}

const cache = new Map<string, { at: number; info: ServerInfo }>();

/** Protokoll aus der letzten erfolgreichen Status-Abfrage (nötig für den Login-Test). */
const protocols = new Map<string, number>();

/** Ergebnis des Login-Tests, lange gemerkt: der Modus eines Servers ändert sich selten. */
const originalCache = new Map<string, { at: number; value: boolean | null }>();
const KNOWN_TTL = 24 * 60 * 60_000;
const UNKNOWN_TTL = 5 * 60_000;

/** Ersatzweg über mcstatus.io, falls die direkte Abfrage blockiert ist (z. B. Firewall im Schul- oder Firmennetz). */
async function mcstatus(address: string): Promise<ServerStatus | null> {
  const s = await fetchJson<StatusResponse>(`https://api.mcstatus.io/v2/status/java/${encodeURIComponent(address)}`);
  if (!s.online) return null;
  return {
    players: s.players?.online ?? 0,
    maxPlayers: s.players?.max ?? 0,
    motd: (s.motd?.clean ?? '').trim(),
    icon: s.icon ?? null,
    version: s.version?.name_clean ?? null,
    protocol: s.version?.protocol && s.version.protocol > 0 ? s.version.protocol : null,
  };
}

async function status(address: string, name: string, featured: boolean): Promise<ServerInfo> {
  const cached = cache.get(address);
  if (cached && Date.now() - cached.at < 60_000) return { ...cached.info, featured };
  // direkt fragen wie die Serverliste im Spiel – genauer als mcstatus.io, das Server manchmal fälschlich als offline meldet
  const s = await pingServer(address)
    .catch(() => mcstatus(address))
    .catch(() => null);
  if (s?.protocol) protocols.set(address, s.protocol);
  const info: ServerInfo = s
    ? { address, name, featured, online: true, originalRequired: null, players: s.players, maxPlayers: s.maxPlayers, motd: s.motd, icon: s.icon, version: s.version }
    : { address, name, featured, online: false, originalRequired: null, players: 0, maxPlayers: 0, motd: '', icon: null, version: null };
  cache.set(address, { at: Date.now(), info });
  return info;
}

export async function serverList(): Promise<ServerInfo[]> {
  const custom = getSettings().customServers.map((address) => ({ address, name: address, featured: false }));
  const all = [...FEATURED.map((s) => ({ ...s, featured: true })), ...custom];
  const infos = await Promise.all(all.map((s) => status(s.address, s.name, s.featured)));
  // Die Prüfung ist nur für Low Giriş nötig – sonst würde jeder Server unnötig angesprochen
  if (selectedAccount()?.type !== 'offline') return infos;
  return Promise.all(
    infos.map(async (info) => ({ ...info, originalRequired: info.online ? await requiresOriginalAccount(info.address) : null })),
  );
}

/**
 * Verlangt der Server eine Mojang-Anmeldung? true / false, null wenn es nicht festzustellen ist
 * (Server nicht erreichbar oder unbekanntes Verhalten). Nicht erreichbare Server werden nicht gemerkt.
 */
export async function requiresOriginalAccount(address: string): Promise<boolean | null> {
  const known = originalCache.get(address);
  if (known && Date.now() - known.at < (known.value === null ? UNKNOWN_TTL : KNOWN_TTL)) return known.value;
  let protocol = protocols.get(address);
  if (protocol === undefined) {
    protocol = (await pingServer(address).catch(() => null))?.protocol ?? undefined;
    if (protocol === undefined) return null;
  }
  const mode = await probeLoginMode(address, protocol).catch(() => 'unknown' as const);
  const value = mode === 'original' ? true : mode === 'open' ? false : null;
  originalCache.set(address, { at: Date.now(), value });
  return value;
}

/** Low Giriş (Offline-Account) darf keine Server betreten, die eine Mojang-Anmeldung verlangen. */
export async function assertCanJoin(address: string): Promise<void> {
  if (selectedAccount()?.type !== 'offline') return;
  if ((await requiresOriginalAccount(address)) === true) throw new LocalizedError('error.originalRequired');
}

// Server-Liste mit Live-Status (Spielerzahl, Symbol, MOTD) – direkt beim Server abgefragt, notfalls über mcstatus.io.
import type { ServerInfo } from '../shared/types';
import type { Lang } from '../shared/i18n';
import { fetchJson } from '../core/http';
import { pingServer, type PingResult as ServerStatus } from '../core/serverping';
import { getSettings } from './store';

type Text = Partial<Record<Lang, string>>;

/** Empfohlene Server. Logo: entweder eine mitgelieferte Datei (logo) oder das Symbol, das der Server selbst meldet. */
interface Featured {
  address: string;
  name: string;
  description: Text;
  logo?: string;
}

const FEATURED: Featured[] = [
  { address: 'mc.hypixel.net', name: 'Hypixel', description: { tr: 'Dünyanın en bilinen mini oyun ağlarından biri.', en: 'One of the best-known minigame networks.' } },
  { address: 'minemen.club', name: 'Minemen Club', description: { tr: 'Minemen ve PvP dövüşleri.', en: 'Minemen and PvP fights.' } },
  { address: 'play.pvplegacy.net', name: 'PvP Legacy', description: { tr: 'Klasik PvP modları ve arenalar.', en: 'Classic PvP modes and arenas.' } },
  { address: 'gommehd.net', name: 'GommeHD', description: { tr: 'Mini oyunlar ve PvP.', en: 'Minigames and PvP.' } },
  { address: 'play.cubecraft.net', name: 'CubeCraft', description: { tr: 'Mini oyunlar ve SkyWars.', en: 'Minigames and SkyWars.' } },
  { address: 'play.wynncraft.com', name: 'Wynncraft', description: { tr: 'Büyük bir MMORPG sunucusu.', en: 'A large MMORPG server.' } },
  { address: 'hub.mc-complex.com', name: 'Complex Gaming', description: { tr: 'Mini oyunlar ve topluluk sunucusu.', en: 'Minigames and a community server.' } },
  { address: 'play.manacube.com', name: 'ManaCube', description: { tr: 'Survival ve skyblock.', en: 'Survival and skyblock.' } },
  { address: 'play.craftfrostia.net', name: 'Craft Frostia', description: { tr: 'LOW CLIENT ortağı sunucu.', en: 'A LOW CLIENT partner server.' }, logo: 'assets/partners/craftfrostia.png' },
  { address: 'play.bandirmacraft.com', name: 'BandırmaCraft', description: { tr: 'LOW CLIENT ortağı sunucu.', en: 'A LOW CLIENT partner server.' }, logo: 'assets/partners/bandirmacraft.png' },
  { address: '2b2t.org', name: '2b2t', description: { tr: 'Dünyanın en eski anarşi sunucusu.', en: 'The oldest anarchy server in the world.' } },
  { address: 'play.lbsg.net', name: 'Lifeboat', description: { tr: 'Survival oyunları ve mini oyunlar.', en: 'Survival games and minigames.' } },
  { address: 'play.jartex.fun', name: 'Jartex', description: { tr: 'Mini oyunlar ve survival.', en: 'Minigames and survival.' } },
  { address: 'play.mushmc.com', name: 'MushMC', description: { tr: 'Survival ve skyblock.', en: 'Survival and skyblock.' } },
  { address: 'play.blocksmc.com', name: 'BlocksMC', description: { tr: 'Mini oyunlar ve survival.', en: 'Minigames and survival.' } },
  { address: 'mineplex.com', name: 'Mineplex', description: { tr: 'Klasik mini oyun sunucusu.', en: 'A classic minigame server.' } },
];

interface StatusResponse {
  online: boolean;
  players?: { online: number; max: number };
  motd?: { clean: string };
  icon?: string | null;
  version?: { name_clean?: string };
}

const cache = new Map<string, { at: number; info: ServerInfo }>();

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
  };
}

async function status(address: string, name: string, featured: boolean): Promise<ServerInfo> {
  const cached = cache.get(address);
  if (cached && Date.now() - cached.at < 60_000) return { ...cached.info, featured };
  // direkt fragen wie die Serverliste im Spiel – genauer als mcstatus.io, das Server manchmal fälschlich als offline meldet
  const s = await pingServer(address)
    .catch(() => mcstatus(address))
    .catch(() => null);
  const info: ServerInfo = s
    ? { address, name, featured, online: true, ...s, description: {}, logo: null }
    : { address, name, featured, online: false, players: 0, maxPlayers: 0, motd: '', icon: null, version: null, description: {}, logo: null };
  cache.set(address, { at: Date.now(), info });
  return info;
}

export async function serverList(): Promise<ServerInfo[]> {
  const custom: Featured[] = getSettings().customServers.map((address) => ({ address, name: address, description: {} }));
  const all: (Featured & { featured: boolean })[] = [
    ...FEATURED.map((s) => ({ ...s, featured: true })),
    ...custom.map((s) => ({ ...s, featured: false })),
  ];
  return Promise.all(
    all.map(async (s) => ({
      ...(await status(s.address, s.name, s.featured)),
      description: s.description,
      logo: s.logo ?? null,
    })),
  );
}

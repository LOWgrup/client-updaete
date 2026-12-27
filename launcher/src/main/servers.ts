// Server-Liste mit Live-Status (Spielerzahl, Symbol, MOTD) – direkt beim Server abgefragt, notfalls über mcstatus.io.
import type { Lang } from '../shared/i18n';
import type { ServerInfo } from '../shared/types';
import { fetchJson } from '../core/http';
import { pingServer, type PingResult as ServerStatus } from '../core/serverping';
import { getSettings } from './store';
import { selectedAccount } from './accounts';

type Desc = Partial<Record<Lang, string>>;
const d = (tr: string, en: string): Desc => ({ tr, en });

/** Empfohlene Server – große, bekannte Netzwerke mit PvP. Beschreibung wird im Launcher je nach Sprache gewählt (Fallback: en). */
const FEATURED: { address: string; name: string; desc: Desc; offlineCompatible?: boolean }[] = [
  { address: 'mc.hypixel.net', name: 'Hypixel', desc: d('Dünyanın en büyük ağı: Bed Wars, SkyWars, SkyBlock ve onlarca mini oyun.', 'The biggest network in the world: Bed Wars, SkyWars, SkyBlock and dozens of minigames.') },
  { address: 'minemen.club', name: 'Minemen Club', desc: d('Rekabetçi PvP: sıralı maçlar, Practice, Bridges ve turnuvalar.', 'Competitive PvP: ranked matches, Practice, Bridges and tournaments.') },
  { address: 'play.pvplegacy.net', name: 'PvP Legacy', desc: d('Klasik 1.8 PvP hissi: Practice, kit savaşları ve sıralamalar.', 'Classic 1.8 PvP feel: Practice, kit battles and leaderboards.') },
  { address: 'gommehd.net', name: 'GommeHD', desc: d('Almanya’nın en büyük sunucusu: BedWars, SkyWars, Quick Soup ve daha fazlası.', 'Germany’s biggest server: BedWars, SkyWars, QuickSoup and more.') },
  { address: 'play.cubecraft.net', name: 'CubeCraft', desc: d('EggWars, SkyWars ve Lucky Islands gibi kalabalık mini oyunlar.', 'Busy minigames like EggWars, SkyWars and Lucky Islands.') },
  { address: 'play.wynncraft.com', name: 'Wynncraft', desc: d('Sınıflar, zindanlar ve dev bir dünyayla Minecraft içinde MMORPG.', 'An MMORPG inside Minecraft with classes, dungeons and a huge world.') },
  { address: 'hub.mc-complex.com', name: 'Complex Gaming', desc: d('Pixelmon, Survival, Skyblock ve Prison dahil birçok mod.', 'Many modes including Pixelmon, Survival, Skyblock and Prison.') },
  { address: 'play.manacube.com', name: 'ManaCube', desc: d('Prison, Skyblock ve Survival: uzun soluklu sunucu ekonomisi.', 'Prison, Skyblock and Survival with a long-running server economy.') },
  { address: 'play.pika-network.net', name: 'Pika Network', offlineCompatible: true, desc: d('Bed Wars, Practice ve Skyblock: Java ve Bedrock oyuncularına açık.', 'Bed Wars, Practice and Skyblock: open to Java and Bedrock players.') },
  { address: 'play.jartexnetwork.com', name: 'Jartex Network', offlineCompatible: true, desc: d('Skyblock, Survival, Prison ve Factions gibi popüler modlar.', 'Popular modes like Skyblock, Survival, Prison and Factions.') },
  { address: '2b2t.org', name: '2b2t', desc: d('Kuralsız anarşi sunucusu: dünyanın en eski ve en ünlüsü.', 'The no-rules anarchy server: the oldest and most famous in the world.') },
  { address: 'donutsmp.net', name: 'DonutSMP', desc: d('Ekonomi ve PvP odaklı popüler SMP sunucusu.', 'A popular SMP server focused on economy and PvP.') },
  { address: 'mc.lbsg.net', name: 'Lifeboat', desc: d('Survival Games, Skyblock ve mini oyunlar: büyük ve eski bir ağ.', 'Survival Games, Skyblock and minigames on a big, long-standing network.') },
  { address: 'play.extremecraft.net', name: 'ExtremeCraft', offlineCompatible: true, desc: d('Bed Wars, SkyWars ve Practice: hızlı maçlar için kalabalık ağ.', 'Bed Wars, SkyWars and Practice on a busy network for quick matches.') },
  { address: 'mineplex.com', name: 'Mineplex', desc: d('Efsanevi mini oyun ağı: Micro Battle, Bridges ve daha fazlası.', 'The legendary minigame network: Micro Battle, Bridges and more.') },
  { address: 'play.invadedlands.net', name: 'Invaded Lands', desc: d('Factions, Skyblock ve Prison: uzun yıllardır aktif topluluk.', 'Factions, Skyblock and Prison with a community that has been active for years.') },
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

async function status(address: string, name: string, featured: boolean, desc?: Desc): Promise<ServerInfo> {
  const cached = cache.get(address);
  if (cached && Date.now() - cached.at < 60_000) return { ...cached.info, featured, desc };
  // direkt fragen wie die Serverliste im Spiel – genauer als mcstatus.io, das Server manchmal fälschlich als offline meldet
  const s = await pingServer(address)
    .catch(() => mcstatus(address))
    .catch(() => null);
  const info: ServerInfo = s
    ? { address, name, featured, desc, online: true, ...s }
    : { address, name, featured, desc, online: false, players: 0, maxPlayers: 0, motd: '', icon: null, version: null };
  cache.set(address, { at: Date.now(), info });
  return info;
}

export async function serverList(): Promise<ServerInfo[]> {
  const custom = getSettings().customServers.map((address) => ({ address, name: address, featured: false, desc: undefined as Desc | undefined }));
  const account = selectedAccount();
  const recommended = account?.type === 'offline' ? FEATURED.filter((s) => s.offlineCompatible) : FEATURED;
  const all = [...recommended.map((s) => ({ ...s, featured: true })), ...custom];
  return Promise.all(all.map((s) => status(s.address, s.name, s.featured, s.desc)));
}

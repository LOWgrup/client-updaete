import { invoke } from "@tauri-apps/api/core";
import { Loader2, Play, Plus, RefreshCw, Server as ServerIcon, Trash2, Wifi, WifiOff } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { FeaturedServerCard, type ServerStatus } from "../components/FeaturedServerCard";
import { PageHeader } from "../components/PageHeader";
import { FEATURED_SERVERS } from "../config";
import { tr } from "../i18n/tr";
import { isTauri } from "../lib/accounts";
import { useGame } from "../lib/game";
import { useProfiles } from "../lib/profiles";

interface Server {
  id: string;
  name: string;
  address: string;
}
type Status = ServerStatus;

const OFFLINE: Status = { online: false, players: null, max_players: null, version: null, motd: null, ping_ms: null };
/** Favorite popular servers (by address), kept in the webview's local storage. */
const FAV_KEY = "low.favServers";

function errText(e: unknown): string {
  return typeof e === "object" && e && "detail" in e ? String((e as { detail: string }).detail) : String(e);
}

function readFavs(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(FAV_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function saveFavs(list: string[]) {
  try {
    localStorage.setItem(FAV_KEY, JSON.stringify(list));
  } catch {
    /* storage unavailable: favorites last for this session only */
  }
}

export function ServersPage({ onPlay }: { onPlay: () => void }) {
  const { selected } = useProfiles();
  const game = useGame();
  const [servers, setServers] = useState<Server[]>([]);
  const [status, setStatus] = useState<Record<string, Status | "loading">>({});
  const [featuredStatus, setFeaturedStatus] = useState<Record<string, Status | "loading">>({});
  const [favs, setFavs] = useState<string[]>(readFavs);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [error, setError] = useState<string | null>(null);

  const pingAll = useCallback((list: Server[]) => {
    for (const s of list) {
      setStatus((st) => ({ ...st, [s.id]: "loading" }));
      invoke<Status>("ping_server", { address: s.address }).then((r) => setStatus((st) => ({ ...st, [s.id]: r })));
    }
  }, []);

  const pingFeatured = useCallback(() => {
    for (const s of FEATURED_SERVERS) {
      if (!s.address.trim()) continue;
      setFeaturedStatus((st) => ({ ...st, [s.address]: "loading" }));
      invoke<Status>("ping_server", { address: s.address })
        .then((r) => setFeaturedStatus((st) => ({ ...st, [s.address]: r })))
        .catch(() => setFeaturedStatus((st) => ({ ...st, [s.address]: OFFLINE })));
    }
  }, []);

  useEffect(() => {
    if (!isTauri()) return;
    pingFeatured();
    invoke<Server[]>("list_servers").then((l) => {
      setServers(l);
      pingAll(l);
    });
  }, [pingAll, pingFeatured]);

  const add = async () => {
    setError(null);
    try {
      const l = await invoke<Server[]>("add_server", { name: name.trim() || address.trim(), address: address.trim() });
      setServers(l);
      setName("");
      setAddress("");
      pingAll(l.slice(-1));
    } catch (e) {
      setError(errText(e));
    }
  };

  const remove = async (id: string) => setServers(await invoke<Server[]>("remove_server", { id }));

  const playAddress = (addr: string) => {
    if (!selected) return;
    onPlay();
    game.play(selected.id, addr);
  };

  const toggleFav = (addr: string) => {
    const next = favs.includes(addr) ? favs.filter((a) => a !== addr) : [...favs, addr];
    saveFavs(next);
    setFavs(next);
  };

  // Favorites first. A card without an address stays hidden until one is set in config.ts.
  const featured = FEATURED_SERVERS.filter((s) => s.address.trim() !== "").sort(
    (a, b) => Number(favs.includes(b.address)) - Number(favs.includes(a.address)),
  );
  const canPlay = !!selected && game.phase === "idle";

  return (
    <div className="p-8 max-w-5xl">
      <PageHeader
        title={tr.servers.title}
        subtitle={tr.servers.subtitle}
        action={
          <button
            onClick={() => {
              pingFeatured();
              pingAll(servers);
            }}
            className="h-10 px-3 rounded-xl bg-panel border border-line text-sm text-muted hover:text-text flex items-center gap-2"
          >
            <RefreshCw size={15} /> {tr.servers.refresh}
          </button>
        }
      />

      <section className="mt-6">
        <h2 className="text-lg font-bold">{tr.servers.popularTitle}</h2>
        <p className="text-xs text-muted mt-1">{tr.servers.popularSub}</p>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {featured.map((s) => (
            <FeaturedServerCard
              key={s.address}
              server={s}
              status={featuredStatus[s.address]}
              favorite={favs.includes(s.address)}
              canPlay={canPlay}
              onToggleFavorite={() => toggleFav(s.address)}
              onPlay={() => playAddress(s.address)}
            />
          ))}
        </div>
      </section>

      <h2 className="text-lg font-bold mt-10">{tr.servers.mineTitle}</h2>
      <div className="mt-4 flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={tr.servers.name}
          className="w-44 h-10 px-3 rounded-xl bg-panel border border-line text-sm outline-none focus:border-accent/60"
        />
        <input
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && address.trim() && add()}
          placeholder={tr.servers.address}
          className="flex-1 h-10 px-3 rounded-xl bg-panel border border-line text-sm outline-none focus:border-accent/60 font-mono"
        />
        <button
          disabled={!address.trim()}
          onClick={add}
          className="h-10 px-4 rounded-xl bg-accent text-[#04202a] font-semibold text-sm flex items-center gap-2 disabled:opacity-50"
        >
          <Plus size={16} /> {tr.servers.add}
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-red-300">{error}</p>}

      <div className="mt-5 space-y-2">
        {servers.length === 0 && <p className="text-sm text-muted">{tr.servers.empty}</p>}
        {servers.map((s) => {
          const st = status[s.id];
          return (
            <div key={s.id} className="flex items-center gap-4 p-3 rounded-xl bg-panel border border-line">
              <div className="w-11 h-11 rounded-lg bg-panel-2 border border-line grid place-items-center text-accent">
                <ServerIcon size={18} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm truncate">{s.name}</span>
                  <span className="text-xs text-muted font-mono truncate">{s.address}</span>
                </div>
                <div className="text-xs text-muted mt-0.5 truncate">
                  {st === "loading" || st === undefined ? (
                    <span className="flex items-center gap-1">
                      <Loader2 size={12} className="animate-spin" /> {tr.servers.checking}
                    </span>
                  ) : st.online ? (
                    <span className="flex items-center gap-2">
                      <Wifi size={12} className="text-good" />
                      {st.players ?? "?"}/{st.max_players ?? "?"} · {st.ping_ms} ms · {st.version} {st.motd ? `· ${st.motd}` : ""}
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-red-300">
                      <WifiOff size={12} /> {tr.servers.offline}
                    </span>
                  )}
                </div>
              </div>
              <button
                disabled={!selected || game.phase !== "idle"}
                onClick={() => playAddress(s.address)}
                title={selected ? `${tr.servers.joinWith} ${selected.name}` : ""}
                className="h-9 px-4 rounded-lg bg-accent/15 text-accent text-sm font-semibold flex items-center gap-1.5 hover:bg-accent/25 disabled:opacity-50"
              >
                <Play size={14} fill="currentColor" /> {tr.servers.join}
              </button>
              <button onClick={() => remove(s.id)} className="h-9 w-9 grid place-items-center rounded-lg text-muted hover:text-red-400 hover:bg-panel-2">
                <Trash2 size={15} />
              </button>
            </div>
          );
        })}
      </div>
      {selected && (
        <p className="mt-4 text-xs text-muted">
          {tr.servers.joinWith}: <span className="text-text">{selected.name}</span> ({selected.mc_version})
        </p>
      )}
    </div>
  );
}

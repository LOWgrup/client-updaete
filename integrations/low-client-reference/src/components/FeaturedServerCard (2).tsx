import { Copy, Eye, Loader2, Play, Star, WifiOff } from "lucide-react";
import { useState } from "react";
import type { FeaturedServer } from "../config";
import { tr } from "../i18n/tr";

/** Same shape as the `ping_server` result (Rust `Status`). */
export interface ServerStatus {
  online: boolean;
  players: number | null;
  max_players: number | null;
  version: string | null;
  motd: string | null;
  ping_ms: number | null;
}

/** MOTD without colour codes (§x), first line only. */
function cleanMotd(motd: string | null): string {
  return (motd ?? "").replace(/§./g, "").split("\n")[0].trim();
}

/** Server card: banner, name, live player count, and favorite / details / play actions. */
export function FeaturedServerCard({
  server,
  status,
  favorite,
  canPlay,
  onToggleFavorite,
  onPlay,
}: {
  server: FeaturedServer;
  status: ServerStatus | "loading" | undefined;
  favorite: boolean;
  canPlay: boolean;
  onToggleFavorite: () => void;
  onPlay: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [bannerFailed, setBannerFailed] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const st = status && status !== "loading" ? status : null;
  const checking = status === undefined || status === "loading";
  const online = st?.online === true;
  const [from, to] = server.colors;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(server.address);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard not available */
    }
  };

  return (
    <div className="rounded-2xl overflow-hidden bg-panel border border-line hover:border-muted/40 transition flex flex-col">
      <div className="relative h-28 shrink-0 overflow-hidden" style={{ background: `linear-gradient(125deg, ${from}, ${to})` }}>
        {server.banner && !bannerFailed ? (
          <img
            src={server.banner}
            alt=""
            loading="lazy"
            draggable={false}
            onError={() => setBannerFailed(true)}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <>
            <div
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage: "radial-gradient(rgba(255,255,255,.9) 1.5px, transparent 1.5px)",
                backgroundSize: "14px 14px",
              }}
            />
            <span className="absolute left-4 bottom-2 text-4xl font-black tracking-tight text-white/90 drop-shadow-lg">
              {server.mark}
            </span>
          </>
        )}
        {online && (
          <span className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold text-white">
            <span className="h-2 w-2 rounded-full bg-good" />
            {st?.players ?? "?"}
          </span>
        )}
      </div>

      <div className="p-3 flex items-center gap-3">
        <div
          className="h-8 w-8 shrink-0 rounded-lg overflow-hidden grid place-items-center text-[10px] font-black text-[#0b0b0b]"
          style={{ background: from }}
        >
          {server.logo && !logoFailed ? (
            <img
              src={server.logo}
              alt=""
              draggable={false}
              onError={() => setLogoFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            server.mark
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-sm truncate">{server.name}</div>
          <div className="text-xs text-muted flex items-center gap-1.5 truncate">
            {checking ? (
              <>
                <Loader2 size={12} className="animate-spin" /> {tr.servers.checking}
              </>
            ) : online ? (
              <>
                {st?.players ?? "?"} {tr.servers.online}
              </>
            ) : (
              <>
                <WifiOff size={12} className="text-red-300" /> {tr.servers.offlineShort}
              </>
            )}
          </div>
        </div>
        <button
          onClick={onToggleFavorite}
          title={favorite ? tr.servers.unfavorite : tr.servers.favorite}
          className={`h-8 w-8 grid place-items-center rounded-lg hover:bg-panel-2 ${
            favorite ? "text-accent" : "text-muted hover:text-text"
          }`}
        >
          <Star size={15} fill={favorite ? "currentColor" : "none"} />
        </button>
        <button
          onClick={() => setOpen((o) => !o)}
          title={tr.servers.details}
          className={`h-8 w-8 grid place-items-center rounded-lg hover:bg-panel-2 ${
            open ? "text-accent" : "text-muted hover:text-text"
          }`}
        >
          <Eye size={15} />
        </button>
        <button
          disabled={!canPlay}
          onClick={onPlay}
          title={canPlay ? "" : tr.servers.noProfile}
          className="h-8 w-8 grid place-items-center rounded-lg bg-accent/15 text-accent hover:bg-accent/25 disabled:opacity-50"
        >
          <Play size={14} fill="currentColor" />
        </button>
      </div>

      {open && (
        <div className="px-3 pb-3 pt-3 border-t border-line text-xs text-muted space-y-1.5">
          <p className="text-text/90 line-clamp-2">{cleanMotd(st?.motd ?? null) || tr.servers.noMotd}</p>
          <p>
            {st?.version ?? "—"}
            {st?.ping_ms != null ? ` · ${st.ping_ms} ms` : ""}
          </p>
          <button onClick={copy} className="flex items-center gap-1.5 font-mono text-[11px] hover:text-text">
            <Copy size={12} /> {server.address} · {copied ? tr.servers.copied : tr.servers.copyAddress}
          </button>
        </div>
      )}
    </div>
  );
}

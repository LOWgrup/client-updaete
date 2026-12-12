import { ChevronDown, Download, Loader2, Play, Plus, X, Sparkles, ShieldCheck, Zap, Gamepad2, Package, ArrowUpRight, Clock3, Layers3, Activity } from "lucide-react";
import { useState, type ReactNode } from "react";
import { tr } from "../i18n/tr";
import { useAccounts } from "../lib/accounts";
import { useGame } from "../lib/game";
import { formatDate, loaderLabel, useProfiles } from "../lib/profiles";
import { SkinHead } from "../components/SkinHead";
import { ProfileDialog } from "../components/ProfileDialog";
import { GameLog } from "../components/GameLog";
import { NewsPanel } from "../components/NewsPanel";
import { PlayerPreview } from "../components/PlayerPreview";

export function HomePage({ onAccounts }: { onAccounts: () => void }) {
  const { active } = useAccounts();
  const game = useGame();
  const { profiles, selected, select, create } = useProfiles();
  const busy = game.phase !== "idle";
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const recent = profiles.slice(0, 3);

  return (
    <div className="low-home h-full overflow-y-auto">
      <div className="mx-auto max-w-[1540px] space-y-7 px-5 py-6 sm:px-7 lg:px-10 lg:py-9">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[10px] font-extrabold tracking-[.3em] text-[#e9bd16]">
              <span className="h-px w-7 bg-[#f5c400]" /> LOW CLIENT / CONTROL CENTER
            </div>
            <h1 className="text-3xl font-black tracking-[-.04em] text-white sm:text-4xl">Kontrol Merkezi</h1>
            <p className="mt-2 text-sm text-[#8f8a7b]">Minecraft deneyiminin tüm kontrolü tek yerde.</p>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-[#4b3c0d] bg-[#141108]/90 px-3.5 py-2.5 shadow-[0_0_28px_rgba(245,196,0,.06)]">
            <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#f5c400] opacity-40" /><span className="relative inline-flex h-2 w-2 rounded-full bg-[#f5c400]" /></span>
            <span className="text-[10px] font-extrabold tracking-[.16em] text-[#e5cc65]">LOW SYSTEM ONLINE</span>
          </div>
        </header>

        <section className="low-hero relative isolate overflow-hidden rounded-[28px] border border-[#51400d] bg-[#0c0c0a] shadow-[0_28px_90px_rgba(0,0,0,.42)]">
          <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_78%_42%,rgba(245,196,0,.2),transparent_34%),radial-gradient(ellipse_at_12%_100%,rgba(245,196,0,.08),transparent_36%),linear-gradient(112deg,#15130b_0%,#0b0b09_52%,#171305_100%)]" />
            <div className="low-grid absolute inset-0 opacity-30" />
            <div className="absolute -right-24 -top-52 h-[570px] w-[570px] rounded-full border border-[#f5c400]/10" />
            <div className="absolute -right-5 -top-32 h-[430px] w-[430px] rounded-full border border-[#f5c400]/10" />
            <div className="absolute right-[14%] top-1/2 h-64 w-64 -translate-y-1/2 rounded-full bg-[#f5c400]/[.06] blur-3xl" />
          </div>

          <div className="relative grid min-h-[390px] grid-cols-1 gap-5 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(280px,390px)] lg:items-center lg:gap-8 lg:p-10">
            <div className="flex min-w-0 flex-col justify-center">
              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#8a6b08]/60 bg-[#f5c400]/[.09] px-3 py-1.5 text-[9px] font-extrabold tracking-[.2em] text-[#f2d65a]">
                <Sparkles size={13} /> YOUR WORLD. YOUR RULES.
              </div>
              <p className="mt-6 text-sm font-medium text-[#b8ad8d]">{tr.home.welcome}</p>
              <h2 className="mt-2 max-w-2xl break-words text-4xl font-black leading-[1.02] tracking-[-.045em] text-white sm:text-5xl lg:text-[3.45rem]">
                {selected?.name ?? "LOW CLIENT"}
              </h2>
              {selected ? (
                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#c4b995]">
                  <span className="rounded-md border border-white/10 bg-white/[.04] px-2.5 py-1.5">{selected.mc_version}</span>
                  <span className="rounded-md border border-white/10 bg-white/[.04] px-2.5 py-1.5">{loaderLabel[selected.loader]}</span>
                  <span className="rounded-md border border-white/10 bg-white/[.04] px-2.5 py-1.5">{selected.mod_count} {tr.profiles.mods}</span>
                </div>
              ) : (
                <p className="mt-4 max-w-lg text-sm leading-6 text-[#a59b7e]">Bir profil seç veya yeni bir Minecraft profili oluştur. Hazır olduğunda dünyana tek tıkla gir.</p>
              )}

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button disabled={busy || !selected} onClick={() => selected && game.play(selected.id)} className="group flex h-13 items-center gap-3 rounded-xl bg-[#f5c400] px-7 text-sm font-black tracking-[.13em] text-[#171300] shadow-[0_10px_34px_rgba(245,196,0,.2)] transition hover:-translate-y-0.5 hover:bg-[#ffda24] hover:shadow-[0_14px_38px_rgba(245,196,0,.28)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-45">
                  {busy ? <Loader2 size={19} className="animate-spin" /> : <Play size={18} fill="currentColor" />}
                  {game.phase === "running" ? tr.home.running : game.phase === "launching" ? tr.home.launching : "OYUNU BAŞLAT"}
                  {!busy && <ArrowUpRight size={16} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />}
                </button>

                <div className="relative">
                  <button onClick={() => setOpen((value) => !value)} className="flex h-13 min-w-[190px] items-center gap-3 rounded-xl border border-[#4c401e] bg-[#17150f]/90 px-4 text-left transition hover:border-[#c6a00c] hover:bg-[#211d10]">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full shadow-[0_0_12px_currentColor]" style={{ background: selected?.color ?? "#8b98a8", color: selected?.color ?? "#8b98a8" }} />
                    <span className="min-w-0 flex-1"><span className="block text-[9px] font-bold tracking-[.16em] text-[#988c69]">AKTİF PROFİL</span><span className="mt-0.5 block truncate text-xs font-bold text-[#f5f0df]">{selected?.name ?? "Profil seçilmedi"}</span></span>
                    <ChevronDown size={16} className={`shrink-0 text-[#d4b63d] transition-transform ${open ? "rotate-180" : ""}`} />
                  </button>
                  {open && <>
                    <button aria-label="Profili kapat" className="fixed inset-0 z-20 cursor-default" onClick={() => setOpen(false)} />
                    <div className="absolute bottom-[calc(100%+10px)] left-0 z-30 max-h-80 w-72 overflow-y-auto rounded-xl border border-[#594713] bg-[#15130d] p-1.5 shadow-2xl">
                      {profiles.map((profile) => <button key={profile.id} onClick={() => { select(profile.id); setOpen(false); }} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition hover:bg-[#282211]">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: profile.color }} /><span className="flex-1 truncate text-sm text-white">{profile.name}</span><span className="text-[11px] text-[#a99b70]">{profile.mc_version}</span>
                      </button>)}
                      <button onClick={() => { setOpen(false); setCreating(true); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-[#f5c400] transition hover:bg-[#282211]"><Plus size={14} />{tr.profiles.create}</button>
                    </div>
                  </>}
                </div>

                <button disabled={busy || !selected} onClick={() => selected && game.install(selected.id)} className="flex h-13 items-center gap-2 rounded-xl border border-white/10 bg-white/[.045] px-4 text-xs font-semibold text-[#d5cba9] transition hover:border-[#9e800d] hover:bg-white/[.08] disabled:opacity-40"><Download size={16} />{tr.home.downloadOnly}</button>
              </div>

              {game.progress && <div className="mt-6 max-w-xl"><div className="mb-2 flex justify-between text-xs text-[#b5a77c]"><span>{tr.home.stages[game.progress.stage] ?? game.progress.stage}</span><span>{game.progress.done} / {game.progress.total}</span></div><div className="h-2 overflow-hidden rounded-full bg-[#292315]"><div className="h-full rounded-full bg-[#f5c400] transition-[width] duration-200" style={{ width: `${game.progress.total ? (game.progress.done / game.progress.total) * 100 : 0}%` }} /></div></div>}
              {game.error && <div className={`mt-4 flex max-w-xl gap-2 rounded-xl border p-3 text-xs ${game.error.code === "app_not_approved" ? "border-[#f5c400]/40 bg-[#f5c400]/10 text-[#f5d84e]" : "border-red-500/40 bg-red-500/10 text-red-300"}`}><div className="flex-1"><p>{tr.accounts.errors[game.error.code] ?? tr.accounts.errors.other}</p><p className="mt-1 break-all opacity-60">{game.error.detail}</p></div><button onClick={game.clearError}><X size={14} /></button></div>}
              {game.installedOk && <p className="mt-3 text-xs text-[#b9d985]">{tr.home.installed}</p>}
              {game.lastExit !== null && <p className="mt-3 text-xs text-[#9c947f]">{tr.home.exited.replace("{code}", String(game.lastExit))}</p>}
              <div className="mt-4"><GameLog /></div>
              {active ? <div className="mt-5 flex items-center gap-2 text-xs text-[#b8ad8e]"><SkinHead url={active.skin_url} name={active.name} size={21} /><span>Oturum açık:</span><strong className="text-white">{active.name}</strong><ShieldCheck size={14} className="text-[#f5c400]" /></div> : <button onClick={onAccounts} className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-[#f5c400] transition hover:text-[#ffe36b]"><ShieldCheck size={14} /> Microsoft hesabını bağla <ArrowUpRight size={13} /></button>}
            </div>

            <div className="low-player-stage relative mx-auto flex min-h-[270px] w-full max-w-[390px] items-center justify-center overflow-hidden rounded-[24px] border border-[#f5c400]/15 bg-[radial-gradient(ellipse_at_50%_55%,rgba(245,196,0,.13),transparent_62%),linear-gradient(145deg,rgba(255,255,255,.035),rgba(0,0,0,.12))] lg:min-h-[330px]">
              <div className="pointer-events-none absolute inset-4 rounded-[18px] border border-dashed border-[#f5c400]/10" />
              <div className="pointer-events-none absolute bottom-7 h-8 w-44 rounded-full bg-[#f5c400]/20 blur-2xl" />
              <div className="low-player-float relative z-10 h-full w-full"><PlayerPreview skinUrl={active?.skin_url ?? null} playerName={active?.name ?? "LOW PLAYER"} /></div>
              <div className="absolute left-4 top-4 z-20 flex items-center gap-1.5 rounded-full border border-white/10 bg-black/35 px-2.5 py-1.5 text-[9px] font-bold tracking-[.15em] text-[#cdbb70]"><Activity size={11} className="text-[#f5c400]" /> PLAYER PREVIEW</div>
              <div className="absolute bottom-4 right-4 z-20 rounded-full border border-[#806500]/30 bg-black/40 px-2.5 py-1 text-[9px] font-bold tracking-[.15em] text-[#9b8a50]">LOW / 3D</div>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <QuickCard icon={<Gamepad2 size={18} />} eyebrow="OYUN YÖNETİMİ" title="Profiller" value={`${profiles.length} profil`} description="Oyun kurulumlarını yönet" />
          <QuickCard icon={<Package size={18} />} eyebrow="KİŞİSELLEŞTİR" title="Mod yönetimi" value="MOD LIBRARY" description="Modlarını ve paketlerini düzenle" />
          <QuickCard icon={<Zap size={18} />} eyebrow="DAHA AKICI OYUN" title="Performans" value="OPTIMIZATION" description="Oyun deneyimini yapılandır" />
        </section>

        <NewsPanel />

        {recent.length > 0 && <section className="space-y-4">
          <div className="flex items-end justify-between gap-3"><div><div className="text-[9px] font-extrabold tracking-[.25em] text-[#b89618]">QUICK ACCESS</div><h3 className="mt-1 text-lg font-bold text-white">{tr.home.recent}</h3></div><span className="text-[10px] text-[#8e8467]">{recent.length} / 3</span></div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">{recent.map((profile) => <button key={profile.id} onClick={() => select(profile.id)} className={`group rounded-2xl border p-4 text-left transition-all hover:-translate-y-0.5 ${selected?.id === profile.id ? "border-[#f5c400]/65 bg-[linear-gradient(135deg,rgba(245,196,0,.09),rgba(17,17,13,.95))] shadow-[0_0_28px_rgba(245,196,0,.07)]" : "border-[#302a1a] bg-[#11110d] hover:border-[#806500] hover:bg-[#17150f]"}`}>
            <div className="flex items-center gap-2.5"><span className="h-2.5 w-2.5 rounded-full shadow-[0_0_10px_currentColor]" style={{ background: profile.color, color: profile.color }} /><span className="min-w-0 flex-1 truncate text-sm font-bold text-white">{profile.name}</span><ArrowUpRight size={14} className="text-[#796c3d] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#f5c400]" /></div>
            <div className="mt-3 flex items-center gap-2 text-[11px] text-[#b1a783]"><Layers3 size={12} />{profile.mc_version} · {loaderLabel[profile.loader]}</div>
            <div className="mt-1.5 flex items-center gap-2 text-[10px] text-[#77705e]"><Clock3 size={11} />{tr.home.lastPlayed}: {formatDate(profile.last_played) ?? tr.profiles.never}</div>
          </button>)}</div>
        </section>}
      </div>
      {creating && <ProfileDialog onClose={() => setCreating(false)} onSubmit={create} />}
    </div>
  );
}

function QuickCard({ icon, eyebrow, title, value, description }: { icon: ReactNode; eyebrow: string; title: string; value: string; description: string }) {
  return <div className="group rounded-2xl border border-[#302a1a] bg-[linear-gradient(145deg,#17150e,#0e0e0b)] p-4 transition hover:border-[#6c5710] hover:bg-[#17150f]">
    <div className="flex items-center gap-3"><div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-[#f5c400]/20 bg-[#f5c400]/[.08] text-[#f5c400] transition group-hover:bg-[#f5c400]/[.14]">{icon}</div><div className="min-w-0 flex-1"><div className="text-[9px] font-extrabold tracking-[.18em] text-[#8f8050]">{eyebrow}</div><div className="mt-0.5 text-sm font-bold text-white">{title}</div></div><ArrowUpRight size={15} className="text-[#64582f] transition group-hover:text-[#f5c400]" /></div>
    <div className="mt-4 flex items-end justify-between gap-2"><p className="text-[11px] text-[#8f8876]">{description}</p><span className="whitespace-nowrap text-[9px] font-bold tracking-[.12em] text-[#b69b36]">{value}</span></div>
  </div>;
}

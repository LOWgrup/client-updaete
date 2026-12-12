import { useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { IdleAnimation, SkinViewer } from "skinview3d";

/** Live 3D Minecraft skin preview for the launcher home hero. */
export function PlayerPreview({ skinUrl, playerName }: { skinUrl: string | null; playerName: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewerRef = useRef<SkinViewer | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !skinUrl) return;
    let alive = true;
    const viewer = new SkinViewer({ canvas, width: 340, height: 340 });
    viewerRef.current = viewer;
    viewer.animation = new IdleAnimation();
    viewer.controls.enableZoom = false;
    viewer.controls.enablePan = false;
    viewer.camera.position.set(22, 18, 42);
    viewer.background = null;

    const load = async () => {
      try {
        // Fetch through the Rust bridge to avoid browser CORS restrictions on Mojang textures.
        const dataUrl = await invoke<string>("texture_data_url", { url: skinUrl });
        if (!alive) return;
        await viewer.loadSkin(dataUrl);
        if (alive) setFailed(false);
      } catch {
        if (alive) setFailed(true);
      }
    };
    void load();
    return () => {
      alive = false;
      viewer.dispose();
      if (viewerRef.current === viewer) viewerRef.current = null;
    };
  }, [skinUrl]);

  if (!skinUrl || failed) {
    return <div className="flex h-full min-h-[260px] flex-col items-center justify-center gap-3 text-center">
      <div className="grid h-24 w-24 place-items-center rounded-3xl border border-[#d4aa00]/30 bg-[#f5c400]/10 text-4xl font-black text-[#f5c400]">{playerName?.[0]?.toUpperCase() ?? "L"}</div>
      <div className="text-xs font-semibold tracking-[.18em] text-[#d6b52e]">{playerName || "LOW PLAYER"}</div>
      <div className="text-[10px] text-[#756b4d]">Minecraft karakteri yüklenemedi</div>
    </div>;
  }

  return <div className="relative flex h-full min-h-[260px] items-center justify-center overflow-hidden">
    <div className="pointer-events-none absolute bottom-8 h-10 w-44 rounded-full bg-[#f5c400]/10 blur-xl" />
    <canvas ref={canvasRef} className="relative z-[1] max-h-[340px] max-w-full" aria-label={`${playerName} 3D Minecraft karakteri`} />
    <div className="absolute bottom-3 left-1/2 z-[2] -translate-x-1/2 whitespace-nowrap rounded-full border border-[#66520c]/60 bg-[#0a0906]/80 px-3 py-1 text-[10px] font-bold tracking-[.16em] text-[#d9bd45]">{playerName}</div>
  </div>;
}

// Aktarma: ayarlar, modlar, kaynak paketleri, shader'lar, sunucu listesi ve dünyalar başka bir launcher'dan LOW-CLIENT-Profiline kopyalamak.
import AdmZip from 'adm-zip';
import { existsSync } from 'node:fs';
import { copyFile, cp, mkdir, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import type { ImportResult, ImportWhat, LauncherSource } from '../shared/types';

const MAX_INSTANCES = 40;

async function names(dir: string): Promise<string[]> {
  return readdir(dir).catch(() => [] as string[]);
}

async function dirs(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const n of await names(dir)) {
    if ((await stat(join(dir, n)).catch(() => null))?.isDirectory()) out.push(n);
  }
  return out;
}

/** Prüft einen Minecraft-Spielordner und zählt, was sich übernehmen lässt. null = nichts Brauchbares. */
export async function describeFolder(id: string, name: string, dir: string): Promise<LauncherSource | null> {
  if (!existsSync(dir)) return null;
  const mods = (await names(join(dir, 'mods'))).filter((f) => f.toLowerCase().endsWith('.jar')).length;
  const resourcepacks = (await names(join(dir, 'resourcepacks'))).filter((f) => f.toLowerCase().endsWith('.zip')).length;
  const shaders = (await names(join(dir, 'shaderpacks'))).filter((f) => f.toLowerCase().endsWith('.zip')).length;
  let saves = 0;
  for (const w of await dirs(join(dir, 'saves'))) if (existsSync(join(dir, 'saves', w, 'level.dat'))) saves++;
  const options = existsSync(join(dir, 'options.txt'));
  const servers = existsSync(join(dir, 'servers.dat'));
  if (!options && !servers && !mods && !resourcepacks && !shaders && !saves) return null;
  return { id, name, dir, options, servers, mods, resourcepacks, shaders, saves };
}

/** Sucht installierte Launcher (Windows): Minecraft/TLauncher, Prism, CurseForge, Modrinth App, GDLauncher. */
export async function findSources(): Promise<LauncherSource[]> {
  const appData = process.env.APPDATA ?? '';
  const home = process.env.USERPROFILE ?? '';
  const candidates: { name: string; dir: string }[] = [];
  if (appData) candidates.push({ name: 'Minecraft (.minecraft)', dir: join(appData, '.minecraft') });

  const groups: { label: string; root: string; sub: string[] }[] = [];
  if (appData) {
    groups.push({ label: 'Prism Launcher', root: join(appData, 'PrismLauncher', 'instances'), sub: ['minecraft', '.minecraft'] });
    groups.push({ label: 'PolyMC', root: join(appData, 'PolyMC', 'instances'), sub: ['minecraft', '.minecraft'] });
    groups.push({ label: 'Modrinth App', root: join(appData, 'ModrinthApp', 'profiles'), sub: [''] });
    groups.push({ label: 'GDLauncher', root: join(appData, 'gdlauncher_next', 'instances'), sub: [''] });
  }
  if (home) groups.push({ label: 'CurseForge', root: join(home, 'curseforge', 'minecraft', 'Instances'), sub: [''] });

  for (const g of groups) {
    for (const inst of (await dirs(g.root)).slice(0, MAX_INSTANCES)) {
      const base = join(g.root, inst);
      const sub = g.sub.find((s) => existsSync(join(base, s, 'mods')) || existsSync(join(base, s, 'options.txt'))) ?? g.sub[0];
      candidates.push({ name: `${g.label}: ${inst}`, dir: join(base, sub) });
    }
  }

  const found: LauncherSource[] = [];
  for (const [i, c] of candidates.entries()) {
    const d = await describeFolder(`src${i}`, c.name, c.dir);
    if (d) found.push(d);
  }
  return found;
}

interface ModInstance {
  importFiles(type: 'mod' | 'resourcepack' | 'shader', sources: string[]): Promise<number>;
  present(type: 'mod' | 'resourcepack' | 'shader', file: string): boolean;
}

/** Kopiert die gewählten Teile aus `source` in den Spielordner `gameDir` des Profils. */
export async function importFrom(source: string, gameDir: string, inst: ModInstance, what: ImportWhat[]): Promise<ImportResult> {
  const result: ImportResult = { options: false, servers: false, mods: 0, modsSkipped: 0, resourcepacks: 0, shaders: 0, saves: 0 };
  await mkdir(gameDir, { recursive: true });

  if (what.includes('options') && existsSync(join(source, 'options.txt'))) {
    const target = join(gameDir, 'options.txt');
    if (existsSync(target)) await copyFile(target, `${target}.bak`);
    await copyFile(join(source, 'options.txt'), target);
    result.options = true;
  }
  if (what.includes('servers') && existsSync(join(source, 'servers.dat'))) {
    const target = join(gameDir, 'servers.dat');
    if (existsSync(target)) await copyFile(target, `${target}.bak`);
    await copyFile(join(source, 'servers.dat'), target);
    result.servers = true;
  }

  if (what.includes('mods')) {
    const ok: string[] = [];
    for (const f of (await names(join(source, 'mods'))).filter((n) => n.toLowerCase().endsWith('.jar'))) {
      const full = join(source, 'mods', f);
      let fabric = false;
      try {
        fabric = !!new AdmZip(full).getEntry('fabric.mod.json');
      } catch {
        fabric = false;
      }
      if (fabric && !inst.present('mod', f)) ok.push(full);
      else result.modsSkipped++;
    }
    for (const full of ok) {
      try {
        result.mods += await inst.importFiles('mod', [full]);
      } catch {
        result.modsSkipped++;
      }
    }
  }

  for (const [key, folder, type] of [
    ['resourcepacks', 'resourcepacks', 'resourcepack'],
    ['shaders', 'shaderpacks', 'shader'],
  ] as const) {
    if (!what.includes(key)) continue;
    for (const f of (await names(join(source, folder))).filter((n) => n.toLowerCase().endsWith('.zip'))) {
      if (inst.present(type, f)) continue;
      try {
        result[key] += await inst.importFiles(type, [join(source, folder, f)]);
      } catch {
        // beschädigte Datei überspringen
      }
    }
  }

  if (what.includes('saves')) {
    await mkdir(join(gameDir, 'saves'), { recursive: true });
    for (const w of await dirs(join(source, 'saves'))) {
      if (!existsSync(join(source, 'saves', w, 'level.dat'))) continue;
      const target = join(gameDir, 'saves', w);
      if (existsSync(target)) continue;
      await cp(join(source, 'saves', w), target, { recursive: true });
      result.saves++;
    }
  }
  return result;
}


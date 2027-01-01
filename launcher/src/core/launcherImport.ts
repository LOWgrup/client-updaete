// Safe, real-file importer for common Minecraft launchers.
import AdmZip from 'adm-zip';
import { existsSync } from 'node:fs';
import { copyFile, cp, mkdir, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import type { ImportResult, ImportWhat, LauncherSource } from '../shared/types';

const MAX_INSTANCES = 80;
async function names(dir: string): Promise<string[]> { return readdir(dir).catch(() => [] as string[]); }
async function dirs(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const n of await names(dir)) if ((await stat(join(dir, n)).catch(() => null))?.isDirectory()) out.push(n);
  return out;
}
async function countFiles(dir: string, extensions?: string[]): Promise<number> {
  let count = 0;
  for (const n of await names(dir)) {
    const p = join(dir, n);
    const st = await stat(p).catch(() => null);
    if (st?.isFile() && (!extensions || extensions.some(e => n.toLowerCase().endsWith(e)))) count++;
  }
  return count;
}
export async function describeFolder(id: string, name: string, dir: string): Promise<LauncherSource | null> {
  if (!existsSync(dir)) return null;
  const mods = await countFiles(join(dir, 'mods'), ['.jar']);
  const resourcepacks = await countFiles(join(dir, 'resourcepacks'), ['.zip']);
  const shaders = await countFiles(join(dir, 'shaderpacks'), ['.zip']);
  const saves = (await dirs(join(dir, 'saves'))).filter(w => existsSync(join(dir, 'saves', w, 'level.dat'))).length;
  const screenshots = await countFiles(join(dir, 'screenshots'));
  const options = existsSync(join(dir, 'options.txt'));
  const servers = existsSync(join(dir, 'servers.dat'));
  const config = (await names(join(dir, 'config'))).length + (await names(join(dir, 'defaultconfigs'))).length + ['optionsof.txt', 'optionsshaders.txt'].filter(f => existsSync(join(dir, f))).length;
  const hasConfig = config > 0;
  if (!options && !servers && !mods && !resourcepacks && !shaders && !saves && !screenshots && !hasConfig) return null;
  return { id, name, dir, options, servers, mods, resourcepacks, shaders, saves, configs: config, screenshots };
}

/** Only reports profiles backed by real directories; no synthetic launcher/profile entries. */
export async function findSources(): Promise<LauncherSource[]> {
  const appData = process.env.APPDATA ?? '';
  const local = process.env.LOCALAPPDATA ?? '';
  const home = process.env.USERPROFILE ?? '';
  const candidates: { name: string; dir: string }[] = [];
  const add = (name: string, dir: string) => candidates.push({ name, dir });
  if (appData) add('Minecraft: .minecraft', join(appData, '.minecraft'));
  if (home) {
    add('TLauncher: .minecraft', join(home, 'AppData', 'Roaming', '.minecraft'));
    add('TLauncher: game', join(home, 'AppData', 'Roaming', '.tlauncher', 'legacy', 'Minecraft', 'game'));
    add('Lunar Client: offline', join(home, '.lunarclient', 'offline', 'multiver'));
  }

  const groups: { label: string; root: string; sub: string[] }[] = [];
  if (appData) {
    groups.push(
      { label: 'Prism Launcher', root: join(appData, 'PrismLauncher', 'instances'), sub: ['.minecraft', 'minecraft'] },
      { label: 'MultiMC', root: join(appData, 'MultiMC', 'instances'), sub: ['.minecraft', 'minecraft'] },
      { label: 'MultiMC', root: join(home, 'MultiMC', 'instances'), sub: ['.minecraft', 'minecraft'] },
      { label: 'PolyMC', root: join(appData, 'PolyMC', 'instances'), sub: ['.minecraft', 'minecraft'] },
      { label: 'Modrinth App', root: join(appData, 'ModrinthApp', 'profiles'), sub: [''] },
      { label: 'Modrinth App', root: join(local, 'ModrinthApp', 'profiles'), sub: [''] },
      { label: 'GDLauncher', root: join(appData, 'gdlauncher_next', 'instances'), sub: [''] },
    );
  }
  if (home) groups.push({ label: 'CurseForge', root: join(home, 'curseforge', 'minecraft', 'Instances'), sub: [''] });
  if (local) {
    groups.push(
      { label: 'CurseForge', root: join(local, 'CurseForge', 'Minecraft', 'Instances'), sub: [''] },
      { label: 'Lunar Client', root: join(local, 'LunarClient', 'profiles'), sub: [''] },
      { label: 'Lunar Client', root: join(local, 'LunarClient', 'offline', 'multiver'), sub: [''] },
    );
  }
  for (const g of groups) {
    for (const inst of (await dirs(g.root)).slice(0, MAX_INSTANCES)) {
      const base = join(g.root, inst);
      const sub = g.sub.find(s => existsSync(join(base, s, 'mods')) || existsSync(join(base, s, 'options.txt'))) ?? g.sub[0];
      add(`${g.label}: ${inst}`, join(base, sub));
    }
  }
  const found: LauncherSource[] = [];
  const seen = new Set<string>();
  for (const [i, c] of candidates.entries()) {
    const key = c.dir.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const d = await describeFolder(`src${i}`, c.name, c.dir);
    if (d) found.push(d);
  }
  return found;
}

interface ModInstance {
  importFiles(type: 'mod' | 'resourcepack' | 'shader', sources: string[]): Promise<number>;
  present(type: 'mod' | 'resourcepack' | 'shader', file: string): boolean;
}
async function copyNewFile(source: string, target: string): Promise<boolean> {
  await mkdir(join(target, '..'), { recursive: true });
  if (existsSync(target)) return false;
  await copyFile(source, target, 1); // COPYFILE_EXCL: never overwrite.
  return true;
}
async function copyNewTree(source: string, target: string): Promise<boolean> {
  if (existsSync(target)) return false;
  await mkdir(join(target, '..'), { recursive: true });
  await cp(source, target, { recursive: true, errorOnExist: true, force: false });
  return true;
}
export async function importFrom(source: string, gameDir: string, inst: ModInstance, what: ImportWhat[]): Promise<ImportResult> {
  const result: ImportResult = { options: false, servers: false, mods: 0, modsSkipped: 0, resourcepacks: 0, shaders: 0, saves: 0, configs: 0, screenshots: 0, conflicts: [] };
  await mkdir(gameDir, { recursive: true });
  for (const [key, file] of [['options','options.txt'], ['servers','servers.dat']] as const) {
    if (what.includes(key) && existsSync(join(source, file))) {
      try { result[key] = await copyNewFile(join(source, file), join(gameDir, file)); }
      catch { result.conflicts.push(file); }
    }
  }
  if (what.includes('mods')) {
    for (const f of (await names(join(source, 'mods'))).filter(n => n.toLowerCase().endsWith('.jar'))) {
      const full = join(source, 'mods', f);
      try {
        const fabric = !!new AdmZip(full).getEntry('fabric.mod.json');
        if (!fabric || inst.present('mod', f)) { result.modsSkipped++; if (inst.present('mod', f)) result.conflicts.push(`mods/${f}`); continue; }
        result.mods += await inst.importFiles('mod', [full]);
      } catch { result.modsSkipped++; }
    }
  }
  for (const [key, folder, type] of [['resourcepacks','resourcepacks','resourcepack'],['shaders','shaderpacks','shader']] as const) {
    if (!what.includes(key)) continue;
    for (const f of (await names(join(source, folder))).filter(n => n.toLowerCase().endsWith('.zip'))) {
      if (inst.present(type, f)) { result.conflicts.push(`${folder}/${f}`); continue; }
      try { result[key] += await inst.importFiles(type, [join(source, folder, f)]); } catch { result.conflicts.push(`${folder}/${f}`); }
    }
  }
  if (what.includes('saves')) for (const w of await dirs(join(source, 'saves'))) {
    if (!existsSync(join(source, 'saves', w, 'level.dat'))) continue;
    try { if (await copyNewTree(join(source, 'saves', w), join(gameDir, 'saves', w))) result.saves++; else result.conflicts.push(`saves/${w}`); }
    catch { result.conflicts.push(`saves/${w}`); }
  }
  if (what.includes('configs')) for (const folder of ['config', 'defaultconfigs']) {
    for (const name of await names(join(source, folder))) {
      const from = join(source, folder, name), to = join(gameDir, folder, name);
      try {
        const st = await stat(from).catch(() => null);
        if (!st) continue;
        const copied = st.isDirectory() ? await copyNewTree(from, to) : await copyNewFile(from, to);
        if (copied) result.configs++; else result.conflicts.push(`${folder}/${name}`);
      } catch { result.conflicts.push(`${folder}/${name}`); }
    }
  }
  if (what.includes('screenshots')) for (const f of await names(join(source, 'screenshots'))) {
    const from = join(source, 'screenshots', f);
    const st = await stat(from).catch(() => null);
    if (!st?.isFile()) continue;
    try { if (await copyNewFile(from, join(gameDir, 'screenshots', f))) result.screenshots++; else result.conflicts.push(`screenshots/${f}`); }
    catch { result.conflicts.push(`screenshots/${f}`); }
  }
  return result;
}

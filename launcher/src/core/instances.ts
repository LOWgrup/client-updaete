// Jedes Spielprofil bekommt einen eigenen Spielordner (eigene Mods, Welten, Einstellungen).
import AdmZip from 'adm-zip';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import type { InstalledItem, Loader, ProjectType } from '../shared/types';
import { LocalizedError } from '../shared/i18n';
import { downloadFile } from './http';
import { getProject, latestVersion, loadersFor, primaryFile, resolveWithDependencies, type ModrinthVersion } from './modrinth';

const FOLDERS: Record<ProjectType, string> = { mod: 'mods', resourcepack: 'resourcepacks', shader: 'shaderpacks' };

/** Mods, die ezclient automatisch mitinstalliert (Performance + Grundlagen). */
/** Sık kullanılan kütüphaneler, küçük kolaylık modları ve ek FPS modları (Modrinth slug). */
const LIBRARIES = ['cloth-config', 'yacl', 'architectury-api', 'fabric-language-kotlin'];
const QOL = ['appleskin', 'mouse-tweaks', 'shulkerboxtooltip'];
const PERF_MORE = ['badoptimizations', 'ebe', 'cull-leaves', 'scalablelux'];

const PACK: Record<Loader, string[]> = {
  fabric: ['fabric-api', 'sodium', 'lithium', 'ferrite-core', 'modmenu', 'iris', ...LIBRARIES, ...QOL],
  'legacy-fabric': ['legacy-fabric-api'],
  quilt: ['quilted-fabric-api', 'sodium', 'lithium', 'ferrite-core', 'modmenu', 'iris', ...LIBRARIES, ...QOL],
};

/**
 * Zusätzlich nur mit „FPS Boost“ (Modrinth-Slugs): Entity Culling, ImmediatelyFast, Dynamic FPS,
 * Sodium Extra, More Culling, ModernFix, Noisium (schnelleres Laden) und Krypton (Netzwerk).
 * Gibt es für eine Version keinen Build, wird die Mod übersprungen.
 */
const FPS_BOOST_EXTRA: Record<Loader, string[]> = {
  fabric: ['entityculling', 'immediatelyfast', 'dynamic-fps', 'sodium-extra', 'moreculling', 'modernfix', 'noisium', 'krypton', ...PERF_MORE],
  'legacy-fabric': [],
  quilt: ['entityculling', 'immediatelyfast', 'dynamic-fps', 'sodium-extra', 'moreculling', 'modernfix', 'noisium', 'krypton', ...PERF_MORE],
};

interface IndexEntry {
  projectId: string | null;
  versionId: string | null;
  title: string;
  iconUrl: string | null;
  source: InstalledItem['source'];
  /** True after inspecting a local JAR once, including when it has no embedded icon. */
  metadataRead?: boolean;
}

interface InstanceIndex {
  files: Record<string, IndexEntry>;
  packCheckedAt?: number;
  packFpsBoost?: boolean;
  /** Liste der Pack-Mods, mit der zuletzt vollständig geprüft wurde */
  packKey?: string;
}

export function instanceDir(dataDir: string, profileId: string): string {
  return join(dataDir, 'instances', profileId);
}

/**
 * Neue Spielordner bekommen eine options.txt mit der Sprache des Launchers und ohne
 * Tutorial-/Einführungshinweise. Bestehende Einstellungen werden nie überschrieben.
 */
export async function writeDefaultOptions(dir: string, minecraftLang: string): Promise<void> {
  const file = join(dir, 'options.txt');
  if (existsSync(file)) return;
  await mkdir(dir, { recursive: true });
  await writeFile(file, `lang:${minecraftLang}\ntutorialStep:none\nonboardAccessibility:false\n`);
}

/** FPS Boost: version-aware graphics settings so old clients ignore no modern-only keys. */
const CLASSIC_FPS_BOOST_OPTIONS: Record<string, string> = {
  fancyGraphics: 'false',
  renderDistance: '6',
  particles: '2',
  entityShadows: 'false',
  ao: '0',
  enableVsync: 'false',
  maxFps: '260',
  useVbo: 'true',
  renderClouds: 'false',
};

/** Options shared by 1.13–1.15.2, before graphicsMode was introduced. */
const PRE_16_FPS_BOOST_OPTIONS: Record<string, string> = {
  fancyGraphics: 'false',
  renderDistance: '8',
  particles: '2',
  entityShadows: 'false',
  biomeBlendRadius: '0',
  mipmapLevels: '0',
  ao: 'false',
  enableVsync: 'false',
  maxFps: '260',
};

/** Options shared by 1.16+ before the 1.21.11 graphics-preset change. */
const MODERN_FPS_BOOST_OPTIONS: Record<string, string> = {
  graphicsMode: '0',
  renderDistance: '8',
  particles: '2',
  entityShadows: 'false',
  biomeBlendRadius: '0',
  mipmapLevels: '0',
  ao: 'false',
  enableVsync: 'false',
  maxFps: '260',
  entityDistanceScaling: '0.75',
};

function compareMinecraftVersions(a: string, b: string): number {
  const left = a.split('.').map((part) => Number.parseInt(part, 10) || 0);
  const right = b.split('.').map((part) => Number.parseInt(part, 10) || 0);
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const difference = (left[i] ?? 0) - (right[i] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}

function fpsOptionsForVersion(version: string): Record<string, string> {
  if (compareMinecraftVersions(version, '1.13') < 0) return CLASSIC_FPS_BOOST_OPTIONS;
  if (compareMinecraftVersions(version, '1.16') < 0) return PRE_16_FPS_BOOST_OPTIONS;

  const options: Record<string, string> = { ...MODERN_FPS_BOOST_OPTIONS };
  if (compareMinecraftVersions(version, '1.18') < 0) delete options.simulationDistance;
  else options.simulationDistance = '6';

  // Minecraft 1.21.11 replaced graphicsMode with graphicsPreset; 26.x keeps the new key.
  if (compareMinecraftVersions(version, '1.21.11') >= 0) {
    delete options.graphicsMode;
    options.graphicsPreset = 'fast';
  }
  return options;
}

const FPS_BOOST_BACKUP = '.lowclient-fps-original.json';

/** Applies optimized options once, preserving the user's exact original options for a later rollback. */
export async function applyFpsBoost(dir: string, mcVersion = ''): Promise<void> {
  const options = fpsOptionsForVersion(mcVersion || '1.21.10');
  const file = join(dir, 'options.txt');
  const backup = join(dir, FPS_BOOST_BACKUP);
  await mkdir(dir, { recursive: true });
  if (!existsSync(backup)) {
    const existed = existsSync(file);
    const contents = existed ? await readFile(file, 'utf8') : '';
    await writeFile(backup, JSON.stringify({ version: 1, existed, contents }, null, 2), 'utf8');
  }
  const lines = existsSync(file) ? (await readFile(file, 'utf8')).split(/\r?\n/).filter((line) => line !== '') : [];
  const done = new Set<string>();
  const out = lines.map((line) => {
    const key = line.split(':')[0];
    if (!Object.hasOwn(options, key)) return line;
    done.add(key);
    return `${key}:${options[key]}`;
  });
  for (const [key, value] of Object.entries(options)) {
    if (!done.has(key)) out.push(`${key}:${value}`);
  }
  await writeFile(file, out.join('\n') + '\n');
}

/** Restores the exact pre-boost options.txt; no backup means the user's settings are left untouched. */
export async function restoreFpsBoost(dir: string): Promise<boolean> {
  const backup = join(dir, FPS_BOOST_BACKUP);
  if (!existsSync(backup)) return false;
  let saved: { version?: number; existed?: boolean; contents?: string };
  try {
    saved = JSON.parse(await readFile(backup, 'utf8')) as typeof saved;
  } catch {
    throw new Error('LOW CLIENT FPS backup could not be read; options.txt was left unchanged.');
  }
  if (saved.version !== 1 || typeof saved.existed !== 'boolean' || typeof saved.contents !== 'string') {
    throw new Error('LOW CLIENT FPS backup has an unsupported format; options.txt was left unchanged.');
  }
  const file = join(dir, 'options.txt');
  if (saved.existed) await writeFile(file, saved.contents, 'utf8');
  else await rm(file, { force: true });
  await rm(backup, { force: true });
  return true;
}

const baseName = (file: string) => file.replace(/\.disabled$/, '');

interface LocalModMetadata {
  valid: boolean;
  title: string;
  iconUrl: string | null;
}

/** Reads common Fabric JAR metadata and embeds small icon assets as data URLs. */
function inspectLocalModJar(filePath: string, fallbackTitle: string): LocalModMetadata {
  try {
    const zip = new AdmZip(filePath);
    const entry = zip.getEntry('fabric.mod.json');
    if (!entry) return { valid: false, title: fallbackTitle, iconUrl: null };
    const metadata = JSON.parse(entry.getData().toString('utf8')) as { name?: unknown; icon?: unknown };
    const title = typeof metadata.name === 'string' && metadata.name.trim() ? metadata.name.trim() : fallbackTitle;
    let iconPath: string | null = null;
    if (typeof metadata.icon === 'string') iconPath = metadata.icon;
    else if (metadata.icon && typeof metadata.icon === 'object' && !Array.isArray(metadata.icon)) {
      const choices = Object.entries(metadata.icon as Record<string, unknown>)
        .filter(([, value]) => typeof value === 'string')
        .sort((a, b) => Number(b[0]) - Number(a[0]));
      iconPath = (choices[0]?.[1] as string | undefined) ?? null;
    }

    let iconUrl: string | null = null;
    if (iconPath) {
      const normalized = iconPath.replace(/\\/g, '/').replace(/^\/+/, '');
      const segments = normalized.split('/');
      const extension = normalized.split('.').pop()?.toLowerCase();
      const mime = extension === 'png' ? 'image/png' : extension === 'jpg' || extension === 'jpeg' ? 'image/jpeg' : extension === 'webp' ? 'image/webp' : null;
      if (!segments.includes('..') && mime) {
        const iconEntry = zip.getEntry(normalized);
        if (iconEntry) {
          const bytes = iconEntry.getData();
          // Keep the index small and avoid embedding unexpected large assets.
          if (bytes.length > 0 && bytes.length <= 512 * 1024) iconUrl = `data:${mime};base64,${bytes.toString('base64')}`;
        }
      }
    }
    return { valid: true, title, iconUrl };
  } catch {
    return { valid: false, title: fallbackTitle, iconUrl: null };
  }
}

class Instance {
  private indexFile: string;

  constructor(
    readonly dir: string,
    readonly mcVersion: string,
    readonly loader: Loader | null,
  ) {
    this.indexFile = join(dir, 'ezclient-index.json');
  }

  async readIndex(): Promise<InstanceIndex> {
    try {
      const parsed = JSON.parse(await readFile(this.indexFile, 'utf8')) as Partial<InstanceIndex> | null;
      if (!parsed || typeof parsed !== 'object' || !parsed.files || typeof parsed.files !== 'object' || Array.isArray(parsed.files)) {
        return { files: {} };
      }
      return { ...parsed, files: parsed.files as Record<string, IndexEntry> };
    } catch {
      return { files: {} };
    }
  }

  async writeIndex(index: InstanceIndex): Promise<void> {
    await mkdir(this.dir, { recursive: true });
    await writeFile(this.indexFile, JSON.stringify(index, null, 2));
  }

  folder(type: ProjectType): string {
    return join(this.dir, FOLDERS[type]);
  }

  /** Ist die Datei noch da (aktiv oder deaktiviert)? */
  present(type: ProjectType, file: string): boolean {
    const path = join(this.folder(type), file);
    return existsSync(path) || existsSync(`${path}.disabled`);
  }

  async list(type: ProjectType): Promise<InstalledItem[]> {
    const index = await this.readIndex();
    const files = await readdir(this.folder(type)).catch(() => [] as string[]);
    const result: InstalledItem[] = [];
    let indexChanged = false;
    for (const file of files.filter((f) => /\.(jar|zip)(\.disabled)?$/.test(f))) {
      const key = baseName(file);
      let meta = index.files[key];
      // Mods copied from another launcher or manually placed in this profile are inspected once.
      if (type === 'mod' && meta?.source !== 'ezclient' && meta?.metadataRead !== true) {
        const details = inspectLocalModJar(join(this.folder(type), file), meta?.title ?? key.replace(/\.jar$/i, ''));
        meta = {
          projectId: meta?.projectId ?? null,
          versionId: meta?.versionId ?? null,
          title: meta?.title || details.title,
          iconUrl: meta?.iconUrl ?? details.iconUrl,
          source: meta?.source ?? 'unknown',
          metadataRead: true,
        };
        index.files[key] = meta;
        indexChanged = true;
      }
      result.push({
        file,
        title: meta?.title ?? key,
        enabled: !file.endsWith('.disabled'),
        source: meta?.source ?? 'unknown',
        projectId: meta?.projectId ?? null,
        iconUrl: meta?.iconUrl ?? null,
      });
    }
    if (indexChanged) await this.writeIndex(index);
    return result.sort((a, b) => a.title.localeCompare(b.title));
  }

  /** Entfernt alle Dateien eines Projekts (alte Versionen beim Update). */
  private async removeProject(index: InstanceIndex, type: ProjectType, projectId: string): Promise<boolean> {
    let disabled = false;
    for (const [file, meta] of Object.entries(index.files)) {
      if (meta.projectId !== projectId) continue;
      const path = join(this.folder(type), file);
      if (existsSync(`${path}.disabled`)) disabled = true;
      await rm(path, { force: true });
      await rm(`${path}.disabled`, { force: true });
      delete index.files[file];
    }
    return disabled;
  }

  private async installVersions(type: ProjectType, versions: ModrinthVersion[], source: IndexEntry['source']): Promise<void> {
    const index = await this.readIndex();
    for (const version of versions) {
      const file = primaryFile(version);
      const found = Object.entries(index.files).find(([, m]) => m.projectId === version.project_id);
      const current = found?.[1];
      // Gleiche Version, aber Datei fehlt (z. B. gelöscht)? Dann wird sie neu geladen.
      if (current?.versionId === version.id && found && this.present(type, found[0])) continue;

      const project = await getProject(version.project_id).catch(() => null);
      // Abhängigkeiten, die der Nutzer schon selbst installiert hat, behalten ihre Herkunft.
      const keepSource = current && current.source === 'user' ? 'user' : source;
      const wasDisabled = await this.removeProject(index, type, version.project_id);
      const target = join(this.folder(type), file.filename);
      await downloadFile({ url: file.url, path: target, sha1: file.hashes.sha1, size: file.size });
      if (wasDisabled) await rename(target, `${target}.disabled`);
      index.files[file.filename] = {
        projectId: version.project_id,
        versionId: version.id,
        title: project?.title ?? file.filename,
        iconUrl: project?.icon_url ?? null,
        source: keepSource,
        metadataRead: true,
      };
    }
    await this.writeIndex(index);
  }

  /**
   * Kopiert Dateien von der eigenen Festplatte in den Ordner des Profils (Mods als .jar mit fabric.mod.json,
   * Pakete als .zip). Ungültige oder doppelte Dateien brechen den ganzen Import ab, bevor etwas kopiert wird.
   */
  async importFiles(type: ProjectType, sources: string[]): Promise<number> {
    const ext = type === 'mod' ? '.jar' : '.zip';
    const plan: { src: string; file: string; title: string; iconUrl: string | null }[] = [];
    for (const src of sources) {
      const file = basename(src);
      const bad = () => new LocalizedError('mods.importBadFile', { name: file });
      if (!file.toLowerCase().endsWith(ext)) throw bad();
      try {
        // Validate the archive before modifying the profile.
        new AdmZip(src);
      } catch {
        throw bad();
      }
      let title = file.slice(0, -ext.length);
      let iconUrl: string | null = null;
      if (type === 'mod') {
        const metadata = inspectLocalModJar(src, title);
        if (!metadata.valid) throw bad();
        title = metadata.title;
        iconUrl = metadata.iconUrl;
      }
      if (this.present(type, file) || plan.some((p) => p.file === file)) throw new LocalizedError('mods.importExists', { name: file });
      plan.push({ src, file, title, iconUrl });
    }

    await mkdir(this.folder(type), { recursive: true });
    const index = await this.readIndex();
    for (const { src, file, title, iconUrl } of plan) {
      await copyFile(src, join(this.folder(type), file));
      index.files[file] = { projectId: null, versionId: null, title, iconUrl, source: 'user', metadataRead: type === 'mod' };
    }
    await this.writeIndex(index);
    return plan.length;
  }

  async install(type: ProjectType, projectId: string): Promise<void> {
    const versions = await resolveWithDependencies(projectId, this.mcVersion, loadersFor(type, this.loader));
    // Das gewählte Projekt zählt als "user", mitgezogene Abhängigkeiten ebenfalls.
    await this.installVersions(type, versions, 'user');
  }

  async remove(type: ProjectType, file: string): Promise<void> {
    const index = await this.readIndex();
    await rm(join(this.folder(type), file), { force: true });
    delete index.files[baseName(file)];
    await this.writeIndex(index);
  }

  async toggle(type: ProjectType, file: string): Promise<void> {
    const path = join(this.folder(type), file);
    await rename(path, file.endsWith('.disabled') ? path.replace(/\.disabled$/, '') : `${path}.disabled`);
  }

  /**
   * Hält das ezclient-Paket aktuell: Performance-Mods von Modrinth + unsere eigene Mod.
   * Ohne Internet wird einfach mit dem gestartet, was schon da ist.
   */
  async syncPack(clientModsDir: string, log: (msg: string) => void, fpsBoost = false): Promise<void> {
    if (!this.loader) return;
    await mkdir(this.folder('mod'), { recursive: true });
    await this.syncOwnMod(clientModsDir);

    const index = await this.readIndex();
    const hourAgo = Date.now() - 60 * 60 * 1000;
    const slugs = [...PACK[this.loader], ...(fpsBoost ? FPS_BOOST_EXTRA[this.loader] : [])];
    const key = slugs.join(',');
    // Schneller Weg: Liste unverändert, alle Pack-Mods sind noch da und wurden vor Kurzem geprüft.
    // Fehlt eine Datei oder wurde die Liste geändert, wird sofort vollständig geprüft.
    const allPresent = Object.entries(index.files)
      .filter(([, m]) => m.source === 'pack')
      .every(([file]) => this.present('mod', file));
    if (allPresent && index.packCheckedAt && index.packCheckedAt > hourAgo && index.packFpsBoost === fpsBoost && index.packKey === key) return;

    const loaders = loadersFor('mod', this.loader);
    const versions: ModrinthVersion[] = [];
    let complete = true;
    for (const slug of slugs) {
      try {
        const v = await latestVersion(slug, this.mcVersion, loaders);
        if (v) versions.push(v);
        else log(`[LOW CLIENT] ${slug} has no build for ${this.mcVersion}`);
      } catch (e) {
        complete = false;
        log(`[LOW CLIENT] Could not check ${slug}: ${(e as Error).message}`);
      }
    }
    try {
      await this.installVersions('mod', versions, 'pack');
      const updated = await this.readIndex();
      updated.packCheckedAt = Date.now();
      updated.packFpsBoost = fpsBoost;
      // Nur vollständige Prüfungen merken; sonst wird beim nächsten Start erneut versucht.
      updated.packKey = complete ? key : undefined;
      await this.writeIndex(updated);
    } catch (e) {
      log(`[LOW CLIENT] Pack update failed: ${(e as Error).message}`);
    }
  }

  /** Kopiert die mitgelieferte ezclient-Mod (falls es eine für diese Version gibt) in den mods-Ordner. */
  private async syncOwnMod(clientModsDir: string): Promise<void> {
    const sourceDir = join(clientModsDir, this.mcVersion);
    const jar = (await readdir(sourceDir).catch(() => [] as string[])).find((f) => f.endsWith('.jar'));
    const index = await this.readIndex();
    const old = Object.entries(index.files).filter(([, m]) => m.source === 'ezclient');

    if (!jar) {
      for (const [file] of old) {
        await rm(join(this.folder('mod'), file), { force: true });
        delete index.files[file];
      }
      await this.writeIndex(index);
      return;
    }

    const source = join(sourceDir, jar);
    const target = join(this.folder('mod'), jar);
    const sha1 = async (p: string) => createHash('sha1').update(await readFile(p)).digest('hex');
    if (existsSync(target) && (await sha1(source)) === (await sha1(target))) {
      const entry = index.files[jar];
      if (!entry || entry.source !== 'ezclient' || entry.title !== 'LOW CLIENT') {
        index.files[jar] = { projectId: 'ezclient', versionId: null, title: 'LOW CLIENT', iconUrl: null, source: 'ezclient', metadataRead: true };
        await this.writeIndex(index);
      }
      return;
    }

    for (const [file] of old) {
      await rm(join(this.folder('mod'), file), { force: true });
      delete index.files[file];
    }
    await copyFile(source, target);
    index.files[jar] = { projectId: 'ezclient', versionId: null, title: 'LOW CLIENT', iconUrl: null, source: 'ezclient', metadataRead: true };
    await this.writeIndex(index);
  }
}

export function openInstance(dataDir: string, profileId: string, mcVersion: string, loader: Loader | null): Instance {
  return new Instance(instanceDir(dataDir, profileId), mcVersion, loader);
}

/** Mindest-Java der ezclient-Mod für eine Version (aus ihrer fabric.mod.json, 0 = keine Angabe). */
export async function ezclientJava(clientModsDir: string, mcVersion: string): Promise<number> {
  const dir = join(clientModsDir, mcVersion);
  const jar = (await readdir(dir).catch(() => [] as string[])).find((f) => f.endsWith('.jar'));
  if (!jar) return 0;
  try {
    const entry = new AdmZip(join(dir, jar)).getEntry('fabric.mod.json');
    const java = JSON.parse(entry?.getData().toString('utf8') ?? '{}')?.depends?.java;
    return Number(/(\d+)/.exec(String(java ?? ''))?.[1] ?? 0);
  } catch {
    return 0;
  }
}

/** Ist die mitgelieferte LOW-CLIENT-Mod für diese Version schon aktuell im Spielordner des Profils? */
export async function ownModCurrent(dataDir: string, profileId: string, clientModsDir: string, mcVersion: string): Promise<boolean> {
  const sourceDir = join(clientModsDir, mcVersion);
  const jar = (await readdir(sourceDir).catch(() => [] as string[])).find((f) => f.endsWith('.jar'));
  if (!jar) return false;
  const target = join(instanceDir(dataDir, profileId), 'mods', jar);
  if (!existsSync(target)) return false;
  const sha1 = async (p: string) => createHash('sha1').update(await readFile(p)).digest('hex');
  return (await sha1(join(sourceDir, jar))) === (await sha1(target));
}

/** Versionen, für die der Launcher eine eigene ezclient-Mod mitbringt. */
export async function ezclientVersions(clientModsDir: string): Promise<Set<string>> {
  const dirs = await readdir(clientModsDir, { withFileTypes: true }).catch(() => []);
  const result = new Set<string>();
  for (const d of dirs) {
    if (!d.isDirectory()) continue;
    const files = await readdir(join(clientModsDir, d.name)).catch(() => [] as string[]);
    if (files.some((f) => f.endsWith('.jar'))) result.add(d.name);
  }
  return result;
}

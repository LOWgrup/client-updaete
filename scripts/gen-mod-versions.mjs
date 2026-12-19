#!/usr/bin/env node
// Erzeugt fehlende mod/versions/<mc>.properties für alle Minecraft-Releases, die Fabric unterstützt (ab 1.14).
// Werte: fabric_api_version (neueste passende Fabric-API), java_version und mappings (Regeln unten).
// Vorhandene Dateien werden NICHT überschrieben. Die erzeugten Dateien danach prüfen und dann build-mod.bat laufen lassen.
// Benötigt Internet (Mojang, meta.fabricmc.net, maven.fabricmc.net). Aufruf: node scripts/gen-mod-versions.mjs
// Hinweis: Versionen, deren Quelltext Umbenennungen braucht (versions/<mc>.renames), müssen von Hand ergänzt werden.
import { readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', 'mod', 'versions');
const MANIFEST = 'https://piston-meta.mojang.com/mc/game/version_manifest_v2.json';
const FABRIC_GAME = 'https://meta.fabricmc.net/v2/versions/game';
const FABRIC_API_META = 'https://maven.fabricmc.net/net/fabricmc/fabric-api/fabric-api/maven-metadata.xml';
const MIN_VERSION = [1, 14];

/** "1.14.4" -> [1, 14, 4]; "26.2" -> [26, 2] */
export function parseVersion(v) {
  return v.split('.').map((n) => parseInt(n, 10));
}

/** Vergleicht zwei Versionsnummern: negativ, wenn a älter ist. */
export function cmpVersion(a, b) {
  const pa = parseVersion(a);
  const pb = parseVersion(b);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

/** Java-Version je Minecraft-Version (wie in den bestehenden Dateien). */
export function javaFor(mc) {
  const [major, minor = 0, patch = 0] = parseVersion(mc);
  if (major >= 26) return 25;
  if (major === 1 && minor >= 21) return 21;
  if (major === 1 && minor === 20 && patch >= 5) return 21;
  if (major === 1 && minor === 17) return 16;
  return 17;
}

/** Offizielle Mojang-Mappings bis 1.21.x, ab 26 sind die Namen unverschleiert (kein Eintrag). */
export function mappingsFor(mc) {
  return parseVersion(mc)[0] >= 26 ? null : 'mojang';
}

/**
 * Passende Fabric-API für eine Minecraft-Version: Versionsnummern enden auf "+<mc>",
 * für 1.14–1.16 auch auf "+1.<minor>" (z. B. 0.28.5+1.14 für 1.14.4). Die neueste gewinnt.
 */
export function findFabricApi(apiVersions, mc) {
  const [major, minor] = parseVersion(mc);
  const suffixes = new Set([mc]);
  if (major === 1 && minor >= 14 && minor <= 16) suffixes.add(`1.${minor}`);
  const matches = apiVersions.filter((v) => suffixes.has(v.split('+')[1]));
  if (matches.length === 0) return null;
  matches.sort((a, b) => cmpVersion(b.split('+')[0], a.split('+')[0]));
  return matches[0];
}

/** Inhalt der .properties-Datei für eine Version. */
export function propertiesFor(mc, fabricApi) {
  const lines = [
    `# Minecraft ${mc} (automatisch erzeugt von scripts/gen-mod-versions.mjs – bitte prüfen)`,
    `fabric_api_version=${fabricApi}`,
    `java_version=${javaFor(mc)}`,
  ];
  const mappings = mappingsFor(mc);
  if (mappings) lines.push(`mappings=${mappings}`);
  return lines.join('\n') + '\n';
}

async function getJson(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(60000) });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.json();
}

async function getText(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(60000) });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.text();
}

async function main() {
  const [manifest, fabricGame, apiXml] = await Promise.all([
    getJson(MANIFEST),
    getJson(FABRIC_GAME),
    getText(FABRIC_API_META),
  ]);
  const apiVersions = [...apiXml.matchAll(/<version>([^<]+)<\/version>/g)].map((m) => m[1]);
  const stable = new Set(fabricGame.filter((v) => v.stable).map((v) => v.version));
  const existing = new Set(
    readdirSync(ROOT).filter((f) => f.endsWith('.properties')).map((f) => f.replace(/\.properties$/, '')),
  );

  const created = [];
  const noApi = [];
  for (const v of manifest.versions) {
    if (v.type !== 'release') continue;
    if (cmpVersion(v.id, MIN_VERSION.join('.')) < 0) continue;
    if (!stable.has(v.id)) continue;
    if (existing.has(v.id)) continue;
    const api = findFabricApi(apiVersions, v.id);
    if (!api) {
      noApi.push(v.id);
      continue;
    }
    writeFileSync(join(ROOT, `${v.id}.properties`), propertiesFor(v.id, api));
    created.push(`${v.id} (${api})`);
  }

  console.log(`Neu erzeugt: ${created.length}`);
  for (const c of created) console.log(`  + ${c}`);
  if (noApi.length) {
    console.log(`Keine passende Fabric-API gefunden (manuell prüfen): ${noApi.join(', ')}`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => {
    console.error('Fehler:', e.message);
    process.exit(1);
  });
}

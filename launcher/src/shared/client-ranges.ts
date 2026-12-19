// Istemci-Sekmen (wie bei Lunar): welche Loader-Familie und welcher Versionsbereich zu welchem Client gehört.
// Ändern hier, nicht in der Oberfläche. Ein Client mit enabled: false wird als „Yakında“ angezeigt und ist nicht wählbar.
import type { Loader } from './types';

export type ClientId = 'fabric' | 'pvp' | 'forge' | 'quilt';

export interface ClientDef {
  id: ClientId;
  label: string;
  /** Loader, mit dem Minecraft für diesen Client gestartet wird (null = Motor noch nicht vorhanden). */
  loader: Loader | null;
  /** Kleinste und größte erlaubte Version (einschließlich). */
  min: string;
  max: string;
  enabled: boolean;
  /** Zusätzliche Loader, die dieser Client mit anzeigt (Fabric zeigt auch Legacy-Versionen). */
  also?: Loader[];
}

/** Obergrenze ohne Begrenzung: jede Version, die der Loader und die Mod-Liste hergeben. */
const NO_LIMIT = '99.0';

export const CLIENTS: ClientDef[] = [
  { id: 'fabric', label: 'Fabric', loader: 'fabric', min: '1.8', max: NO_LIMIT, enabled: true, also: ['legacy-fabric'] },
  { id: 'pvp', label: 'PvP', loader: 'legacy-fabric', min: '1.8.9', max: '1.8.9', enabled: true },
  // Kein Motor vorhanden: Sekme bleibt „Yakında“, bis Forge startbar ist.
  { id: 'forge', label: 'Forge', loader: null, min: '1.8', max: NO_LIMIT, enabled: false },
  { id: 'quilt', label: 'Quilt', loader: 'quilt', min: '1.8', max: NO_LIMIT, enabled: true },
];

/** Vergleicht Minecraft-Versionen numerisch: "1.9" < "1.10.2" < "1.16.5". */
export function compareMc(a: string, b: string): number {
  const pa = a.split('.').map((n) => parseInt(n, 10));
  const pb = b.split('.').map((n) => parseInt(n, 10));
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

export function inRange(version: string, min: string, max: string): boolean {
  return compareMc(version, min) >= 0 && compareMc(version, max) <= 0;
}

/** Eine Version, wie sie die Versionsliste liefert. */
export interface VersionSupport {
  id: string;
  loader: Loader | null;
  quilt?: boolean;
}

/** Ist diese Version über diesen Client spielbar? Quilt-Clients prüfen die Quilt-Unterstützung, die anderen den Loader. */
export function clientAllows(client: ClientDef, v: VersionSupport): boolean {
  if (!client.enabled || client.loader === null) return false;
  const supported =
    client.loader === 'quilt'
      ? v.quilt === true
      : v.loader === client.loader || (v.loader !== null && (client.also ?? []).includes(v.loader));
  return supported && inRange(v.id, client.min, client.max);
}

/** Der passende Client für eine Version (oder undefined, wenn keiner passt). */
export function clientFor(v: VersionSupport): ClientDef | undefined {
  // Exakter Loader zuerst (1.8.9 -> PvP), sonst irgendein passender Client (1.10 -> Fabric).
  return CLIENTS.find((c) => c.loader === v.loader && clientAllows(c, v)) ?? CLIENTS.find((c) => clientAllows(c, v));
}

/** Der Loader, mit dem ein Client-Profil gestartet wird. */
export function loaderForClient(id: ClientId): Loader | null {
  return CLIENTS.find((c) => c.id === id)?.loader ?? null;
}

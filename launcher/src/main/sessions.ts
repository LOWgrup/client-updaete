// Oyun-Sitzungen: jede Spielsitzung wird mit Start und Ende gespeichert (sessions.json im ezclient-Ordner).
// Daraus entstehen die Spielstatistiken, „Son oynananlar“ und die Performance-Werte.
import * as os from 'node:os';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { PerfSample, PlayerStats, PlaySession } from '../shared/types';
import { DATA_DIR, getProfilesFile } from './store';

const FILE = join(DATA_DIR, 'sessions.json');
const MAX_SESSIONS = 5000;
let sessions: PlaySession[] | null = null;

function load(): PlaySession[] {
  if (!sessions) {
    try {
      const data = JSON.parse(readFileSync(FILE, 'utf8')) as unknown;
      sessions = Array.isArray(data) ? (data as PlaySession[]) : [];
    } catch {
      sessions = [];
    }
  }
  return sessions;
}

/** Speichert eine Sitzung. Zu kurze Sitzungen (z. B. Java startete nicht) zählen nicht. */
export function recordSession(profileId: string, start: number, end: number): void {
  if (end - start < 2000) return;
  const list = load();
  list.push({ profileId, start, end });
  if (list.length > MAX_SESSIONS) list.splice(0, list.length - MAX_SESSIONS);
  try {
    writeFileSync(FILE, JSON.stringify(list));
  } catch (e) {
    console.warn('[LOW CLIENT] Could not save play session:', e);
  }
}

/** Statistiken für die Oberfläche. Tage und Stunden in Ortszeit. */
export function playerStats(): PlayerStats {
  const list = load();
  const names = new Map(getProfilesFile().profiles.map((p) => [p.id, p.name]));
  const perProfile = new Map<string, { ms: number; sessions: number; lastPlayed: number }>();
  const weekdayMs = Array.from({ length: 7 }, () => 0);
  const hourSessions = Array.from({ length: 24 }, () => 0);
  let totalMs = 0;
  for (const s of list) {
    const ms = Math.max(0, s.end - s.start);
    totalMs += ms;
    const entry = perProfile.get(s.profileId) ?? { ms: 0, sessions: 0, lastPlayed: 0 };
    entry.ms += ms;
    entry.sessions += 1;
    entry.lastPlayed = Math.max(entry.lastPlayed, s.end);
    perProfile.set(s.profileId, entry);
    const start = new Date(s.start);
    weekdayMs[start.getDay()] += ms;
    hourSessions[start.getHours()] += 1;
  }
  return {
    totalMs,
    sessions: list.length,
    profiles: [...perProfile.entries()]
      .map(([profileId, e]) => ({ profileId, name: names.get(profileId) ?? '–', ...e }))
      .sort((a, b) => b.lastPlayed - a.lastPlayed),
    weekdayMs,
    hourSessions,
  };
}

// CPU-Auslastung wird aus der Differenz zweier Messungen berechnet.
let lastCpu: { idle: number; total: number } | null = null;

function cpuTotals(): { idle: number; total: number } {
  let idle = 0;
  let total = 0;
  for (const c of os.cpus()) {
    const t = c.times;
    idle += t.idle;
    total += t.user + t.nice + t.sys + t.idle + t.irq;
  }
  return { idle, total };
}

export function systemSample(): Pick<PerfSample, 'cpu' | 'ramUsed' | 'ramTotal'> {
  const cur = cpuTotals();
  let cpu = 0;
  if (lastCpu) {
    const dt = cur.total - lastCpu.total;
    const di = cur.idle - lastCpu.idle;
    cpu = dt > 0 ? Math.round((1 - di / dt) * 100) : 0;
  }
  lastCpu = cur;
  const ramTotal = os.totalmem();
  return { cpu, ramUsed: ramTotal - os.freemem(), ramTotal };
}

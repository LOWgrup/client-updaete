// Aussehen eines Spielprofils: Symbol und Akzentfarbe. Launcher-Oberfläche und Hauptprozess nutzen dieselben Werte.

/** Auswahl der Symbole im Profil-Editor. Gespeichert wird nur, was in dieser Liste steht. */
export const PROFILE_ICONS = ['⚔️', '🛡️', '🏹', '🔥', '⚡', '💎', '🌙', '☠️', '🎯', '🧪', '🐺', '👑'];

/** Auswahl der Akzentfarben (Standard ist die erste: LOW-Gold). */
export const PROFILE_COLORS = ['#f5c400', '#ef4444', '#f97316', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7', '#ec4899'];

export const DEFAULT_PROFILE_COLOR = PROFILE_COLORS[0];

/** Unbekannte oder fehlende Symbole werden zu „kein Symbol“ (null). */
export function cleanProfileIcon(value: unknown): string | null {
  return typeof value === 'string' && PROFILE_ICONS.includes(value) ? value : null;
}

/** Farben nur als #rrggbb; alles andere wird zu „Standard“ (null). */
export function cleanProfileColor(value: unknown): string | null {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : null;
}

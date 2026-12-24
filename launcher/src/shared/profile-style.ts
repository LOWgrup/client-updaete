// Aussehen eines Spielprofils: Symbol und Akzentfarbe. Launcher-Oberfläche und Hauptprozess nutzen dieselben Werte.

/** Emoji-Vorlagen; zusätzlich sind frei eingegebene kurze Symbole erlaubt. */
export const PROFILE_ICONS = ['⚔️', '🛡️', '🏹', '🔥', '⚡', '💎', '🌙', '☠️', '🎯', '🧪', '🐺', '👑', '❄️', '🌨️', '🦊', '🐉', '🪄', '🧊', '🌌', '🦅', '🧿', '🪓', '🏆', '🎮', '🌀', '☄️', '🪐', '🦇'];

/** Auswahl der Akzentfarben (Standard ist die erste: LOW-Gold). */
export const PROFILE_COLORS = ['#f5c400', '#ef4444', '#f97316', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7', '#ec4899', '#f8fafc', '#94a3b8', '#64748b', '#0ea5e9', '#38bdf8', '#0284c7', '#14b8a6', '#84cc16', '#a3e635', '#eab308', '#d946ef', '#c084fc', '#fb7185', '#fda4af', '#f59e0b', '#8b5cf6'];

export const DEFAULT_PROFILE_COLOR = PROFILE_COLORS[0];

/** Eigene Emojis und kurze Symbole sind erlaubt; Steuerzeichen und überlange Werte werden verworfen. */
export function cleanProfileIcon(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const icon = value.trim();
  if (!icon || Array.from(icon).length > 12 || /[\u0000-\u001f\u007f]/.test(icon)) return null;
  return icon;
}

/** Farben nur als #rrggbb; alles andere wird zu „Standard“ (null). */
export function cleanProfileColor(value: unknown): string | null {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : null;
}

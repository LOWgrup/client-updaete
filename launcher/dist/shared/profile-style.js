"use strict";
// Aussehen eines Spielprofils: Symbol und Akzentfarbe. Launcher-Oberfläche und Hauptprozess nutzen dieselben Werte.
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_PROFILE_COLOR = exports.PROFILE_COLORS = exports.PROFILE_ICONS = void 0;
exports.cleanProfileIcon = cleanProfileIcon;
exports.cleanProfileColor = cleanProfileColor;
/** Auswahl der Symbole im Profil-Editor. Gespeichert wird nur, was in dieser Liste steht. */
exports.PROFILE_ICONS = ['⚔️', '🛡️', '🏹', '🔥', '⚡', '💎', '🌙', '☠️', '🎯', '🧪', '🐺', '👑'];
/** Auswahl der Akzentfarben (Standard ist die erste: LOW-Gold). */
exports.PROFILE_COLORS = ['#f5c400', '#ef4444', '#f97316', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7', '#ec4899'];
exports.DEFAULT_PROFILE_COLOR = exports.PROFILE_COLORS[0];
/** Unbekannte oder fehlende Symbole werden zu „kein Symbol“ (null). */
function cleanProfileIcon(value) {
    return typeof value === 'string' && exports.PROFILE_ICONS.includes(value) ? value : null;
}
/** Farben nur als #rrggbb; alles andere wird zu „Standard“ (null). */
function cleanProfileColor(value) {
    return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : null;
}
//# sourceMappingURL=profile-style.js.map
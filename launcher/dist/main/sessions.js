"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.recordSession = recordSession;
exports.playerStats = playerStats;
exports.systemSample = systemSample;
// Oyun-Sitzungen: jede Spielsitzung wird mit Start und Ende gespeichert (sessions.json im ezclient-Ordner).
// Daraus entstehen die Spielstatistiken, „Son oynananlar“ und die Performance-Werte.
const os = __importStar(require("node:os"));
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const store_1 = require("./store");
const FILE = (0, node_path_1.join)(store_1.DATA_DIR, 'sessions.json');
const MAX_SESSIONS = 5000;
let sessions = null;
function load() {
    if (!sessions) {
        try {
            const data = JSON.parse((0, node_fs_1.readFileSync)(FILE, 'utf8'));
            sessions = Array.isArray(data) ? data : [];
        }
        catch {
            sessions = [];
        }
    }
    return sessions;
}
/** Speichert eine Sitzung. Zu kurze Sitzungen (z. B. Java startete nicht) zählen nicht. */
function recordSession(profileId, start, end) {
    if (end - start < 2000)
        return;
    const list = load();
    list.push({ profileId, start, end });
    if (list.length > MAX_SESSIONS)
        list.splice(0, list.length - MAX_SESSIONS);
    try {
        (0, node_fs_1.writeFileSync)(FILE, JSON.stringify(list));
    }
    catch (e) {
        console.warn('[LOW CLIENT] Could not save play session:', e);
    }
}
/** Statistiken für die Oberfläche. Tage und Stunden in Ortszeit. */
function playerStats() {
    const list = load();
    const names = new Map((0, store_1.getProfilesFile)().profiles.map((p) => [p.id, p.name]));
    const perProfile = new Map();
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
let lastCpu = null;
function cpuTotals() {
    let idle = 0;
    let total = 0;
    for (const c of os.cpus()) {
        const t = c.times;
        idle += t.idle;
        total += t.user + t.nice + t.sys + t.idle + t.irq;
    }
    return { idle, total };
}
function systemSample() {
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
//# sourceMappingURL=sessions.js.map
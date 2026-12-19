// Discord-Rich-Presence: zeigt in Discord „Launcher’da“ bzw. „Minecraft oynuyor“.
// Verbindet sich direkt mit dem lokal laufenden Discord-Client über dessen IPC-Pipe (keine zusätzliche Bibliothek).
import { randomUUID } from 'node:crypto';
import { createConnection, type Socket } from 'node:net';
import { translate } from '../shared/i18n';
import { getSettings } from './store';

/**
 * Discord-Application-ID: developers.discord.com → New Application → „Client ID“ hier eintragen.
 * Solange leer, wird nichts an Discord gesendet.
 * Optional: unter Rich Presence → Art Assets ein Bild mit dem Namen „logo“ hochladen.
 */
export const DISCORD_CLIENT_ID = '1577357743743045673';

const OP_HANDSHAKE = 0;
const OP_FRAME = 1;

let socket: Socket | null = null;
let connecting = false;
/** Die zuletzt gewünschte Aktivität (wird nach dem Verbinden gesendet). */
let current: object | null = null;
let lastJson = '';

function frame(op: number, payload: unknown): Buffer {
  const body = Buffer.from(JSON.stringify(payload), 'utf8');
  const head = Buffer.alloc(8);
  head.writeInt32LE(op, 0);
  head.writeInt32LE(body.length, 4);
  return Buffer.concat([head, body]);
}

function tryPipe(index: number): void {
  if (index > 9) {
    connecting = false;
    return;
  }
  const s = createConnection(`\\\\.\\pipe\\discord-ipc-${index}`);
  let opened = false;
  s.once('connect', () => {
    opened = true;
    connecting = false;
    socket = s;
    s.write(frame(OP_HANDSHAKE, { v: 1, client_id: DISCORD_CLIENT_ID }));
    if (current) s.write(frame(OP_FRAME, current));
  });
  // Antworten von Discord (z. B. READY) werden nicht ausgewertet.
  s.on('data', () => undefined);
  s.on('error', () => {
    if (!opened) tryPipe(index + 1);
    else if (socket === s) socket = null;
  });
  s.on('close', () => {
    if (socket === s) socket = null;
  });
}

function send(activity: object): void {
  if (!DISCORD_CLIENT_ID) return;
  const json = JSON.stringify(activity);
  if (json === lastJson) return;
  lastJson = json;
  current = {
    cmd: 'SET_ACTIVITY',
    args: { pid: process.pid, activity },
    nonce: randomUUID(),
  };
  if (socket) {
    socket.write(frame(OP_FRAME, current));
  } else if (!connecting) {
    connecting = true;
    tryPipe(0);
  }
}

const tr = (key: 'discord.inLauncher' | 'discord.playing' | 'discord.playingState', params?: Record<string, string>) =>
  translate(getSettings().language, key, params);

const LOGO = { large_image: 'logo', large_text: 'LOW CLIENT' };

/** Im Launcher (kein Spiel läuft). */
export function presenceLauncher(): void {
  send({ type: 0, details: 'LOW CLIENT', state: tr('discord.inLauncher'), assets: LOGO, instance: false });
}

/** Während ein Spiel läuft: Profilname, Version und Spielzeit seit dem Start. */
export function presencePlaying(profile: string, version: string, startedAt: number): void {
  send({
    type: 0,
    details: tr('discord.playing'),
    state: tr('discord.playingState', { profile, version }),
    timestamps: { start: Math.floor(startedAt / 1000) },
    assets: LOGO,
    instance: false,
  });
}

"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pingServer = pingServer;
// Fragt einen Minecraft-Server direkt nach seinem Status – genau wie die Serverliste im Spiel ("Server List Ping").
// https://minecraft.wiki/w/Java_Edition_protocol/Server_List_Ping
const promises_1 = require("node:dns/promises");
const node_net_1 = require("node:net");
/** Protokoll 1.8 – darauf antworten praktisch alle Server, auch PvP-Netzwerke mit ViaVersion */
const PROTOCOL = 47;
function varInt(value) {
    const bytes = [];
    let v = value >>> 0;
    do {
        let b = v & 0x7f;
        v >>>= 7;
        if (v !== 0)
            b |= 0x80;
        bytes.push(b);
    } while (v !== 0);
    return Buffer.from(bytes);
}
/** Liest eine VarInt ab "offset" – null, wenn noch nicht genug Daten da sind. */
function readVarInt(buf, offset) {
    let value = 0;
    for (let i = 0; i < 5; i++) {
        if (offset + i >= buf.length)
            return null;
        const b = buf[offset + i];
        value |= (b & 0x7f) << (7 * i);
        if (!(b & 0x80))
            return { value, size: i + 1 };
    }
    throw new Error('VarInt too long');
}
function packet(id, ...fields) {
    const body = Buffer.concat([varInt(id), ...fields]);
    return Buffer.concat([varInt(body.length), body]);
}
function mcString(s) {
    const bytes = Buffer.from(s, 'utf8');
    return Buffer.concat([varInt(bytes.length), bytes]);
}
function plainText(c) {
    if (c === undefined || c === null)
        return '';
    if (typeof c === 'string')
        return c;
    if (Array.isArray(c))
        return c.map(plainText).join('');
    return (c.text ?? '') + (c.extra ?? []).map(plainText).join('');
}
/** Echte Adresse: Server wie "minemen.club" verweisen per SRV-Eintrag auf einen anderen Host/Port. */
async function target(address) {
    const [host, port] = address.split(':');
    if (port)
        return { host, port: Number(port) };
    try {
        const [srv] = await (0, promises_1.resolveSrv)(`_minecraft._tcp.${host}`);
        if (srv)
            return { host: srv.name, port: srv.port };
    }
    catch {
        // kein SRV-Eintrag
    }
    return { host, port: 25565 };
}
async function pingServer(address, timeoutMs = 5000) {
    const { host, port } = await target(address);
    const json = await new Promise((resolve, reject) => {
        const socket = (0, node_net_1.connect)({ host, port });
        let data = Buffer.alloc(0);
        const fail = (e) => {
            socket.destroy();
            reject(e);
        };
        socket.setTimeout(timeoutMs, () => fail(new Error('timeout')));
        socket.on('error', fail);
        socket.on('connect', () => {
            const portBuf = Buffer.alloc(2);
            portBuf.writeUInt16BE(port);
            // Handshake (nächster Zustand 1 = Status), dann Statusanfrage
            socket.write(packet(0x00, varInt(PROTOCOL), mcString(host), portBuf, varInt(1)));
            socket.write(packet(0x00));
        });
        socket.on('data', (chunk) => {
            data = Buffer.concat([data, chunk]);
            try {
                const length = readVarInt(data, 0);
                if (!length || data.length < length.size + length.value)
                    return;
                let offset = length.size;
                const id = readVarInt(data, offset);
                offset += id.size;
                if (id.value !== 0x00)
                    return fail(new Error('unexpected packet'));
                const strLen = readVarInt(data, offset);
                offset += strLen.size;
                socket.destroy();
                resolve(data.subarray(offset, offset + strLen.value).toString('utf8'));
            }
            catch (e) {
                fail(e);
            }
        });
        socket.on('close', () => reject(new Error('connection closed')));
    });
    const status = JSON.parse(json);
    return {
        players: status.players?.online ?? 0,
        maxPlayers: status.players?.max ?? 0,
        // Zeilen sind oft mit Leerzeichen zentriert – in der Liste wirkt das nur verrutscht
        motd: plainText(status.description)
            .replace(/§./g, '')
            .split('\n')
            .map((line) => line.trim())
            .join('\n')
            .trim(),
        icon: status.favicon?.startsWith('data:image/') ? status.favicon : null,
        version: status.version?.name?.replace(/§./g, '') ?? null,
    };
}
//# sourceMappingURL=serverping.js.map
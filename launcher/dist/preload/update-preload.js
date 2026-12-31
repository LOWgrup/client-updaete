"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// Brücke für das kleine Update-Fenster vor dem Start des Launchers.
const electron_1 = require("electron");
electron_1.contextBridge.exposeInMainWorld('updater', {
    onState: (cb) => void electron_1.ipcRenderer.on('upd:state', (_e, state) => cb(state)),
    answer: (choice) => electron_1.ipcRenderer.send('upd:answer', choice),
});
//# sourceMappingURL=update-preload.js.map
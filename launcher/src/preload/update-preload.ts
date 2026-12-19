// Brücke für das kleine Update-Fenster vor dem Start des Launchers.
import { contextBridge, ipcRenderer } from 'electron';

export interface UpdateWindowState {
  phase: 'available' | 'downloading' | 'installing' | 'error';
  version: string;
  badge: string;
  title: string;
  text: string;
  notes: string;
  percent: number;
  primary: string;
  notesLabel: string;
  later: string;
}

contextBridge.exposeInMainWorld('updater', {
  onState: (cb: (state: UpdateWindowState) => void) => void ipcRenderer.on('upd:state', (_e, state: UpdateWindowState) => cb(state)),
  answer: (choice: 'update' | 'notes' | 'later') => ipcRenderer.send('upd:answer', choice),
});

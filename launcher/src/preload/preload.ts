// Brücke zwischen Oberfläche und Hauptprozess: nur diese Funktionen sind für die Webseite erreichbar.
import { contextBridge, ipcRenderer } from 'electron';
import type { DeviceCodeInfo, EzApi } from '../shared/types';

const invoke = (channel: string, ...args: unknown[]) => ipcRenderer.invoke(channel, ...args);

const api: EzApi = {
  appInfo: () => invoke('app-info'),
  getVersions: () => invoke('versions'),
  getSettings: () => invoke('settings:get'),
  saveSettings: (patch) => invoke('settings:save', patch),
  systemMemoryMb: () => invoke('system-memory'),
  scanPc: (profileId) => invoke('pc-scan', profileId),
  importSources: () => invoke('import:sources'),
  importPickFolder: () => invoke('import:pick-folder'),
  importRun: (profileId, dir, what) => invoke('import:run', profileId, dir, what),

  accounts: () => invoke('accounts'),
  loginMicrosoft: () => invoke('accounts:microsoft'),
  cancelLogin: () => invoke('accounts:cancel-login'),
  onDeviceCode: (cb) => void ipcRenderer.on('device-code', (_e, info: DeviceCodeInfo | null) => cb(info)),
  addOffline: (name) => invoke('accounts:offline', name),
  selectAccount: (id) => invoke('accounts:select', id),
  removeAccount: (id) => invoke('accounts:remove', id),
  skin: () => invoke('skin'),

  profiles: () => invoke('profiles'),
  createProfile: (input) => invoke('profiles:create', input),
  updateProfile: (id, patch) => invoke('profiles:update', id, patch),
  duplicateProfile: (id, name) => invoke('profiles:duplicate', id, name),
  deleteProfile: (id) => invoke('profiles:delete', id),
  activateProfile: (id) => invoke('profiles:activate', id),

  play: (profileId, server) => invoke('play', profileId, server),
  servers: () => invoke('servers'),
  news: () => invoke('news'),
  stats: () => invoke('stats'),
  diagnoseMods: (profileId) => invoke('mods:diagnose', profileId),
  backupProfile: (profileId) => invoke('profiles:backup', profileId),
  restoreProfile: (profileId) => invoke('profiles:restore', profileId),
  startBenchmark: (profileId) => invoke('benchmark:start', profileId),
  benchmarkResult: () => invoke('benchmark:result'),
  openCrashReport: () => invoke('crash:open-report'),
  releases: () => invoke('releases'),
  skinLookup: (name) => invoke('skins:lookup', name),
  skinList: () => invoke('skins:list'),
  skinSave: (name) => invoke('skins:save', name),
  skinRemove: (uuid) => invoke('skins:remove', uuid),
  skinApply: (uuid) => invoke('skins:apply', uuid),
  perf: () => invoke('perf'),
  panorama: () => invoke('panorama'),
  gameState: () => invoke('game:state'),
  killGame: () => invoke('game:kill'),

  search: (params) => invoke('mods:search', params),
  installed: (profileId, type) => invoke('mods:installed', profileId, type),
  install: (profileId, projectId, type) => invoke('mods:install', profileId, projectId, type),
  removeInstalled: (profileId, type, file) => invoke('mods:remove', profileId, type, file),
  toggleInstalled: (profileId, type, file) => invoke('mods:toggle', profileId, type, file),
  importMods: (profileId, type) => invoke('mods:import', profileId, type),
  shadersSupported: (version) => invoke('mods:shaders-supported', version),

  cosmetics: () => invoke('cosmetics'),
  cosmeticModel: (id) => invoke('cosmetics:model', id),
  equip: (slot, id) => invoke('cosmetics:equip', slot, id),
  pickImage: () => invoke('cosmetics:pick-image'),
  uploadCape: (png) => invoke('cosmetics:upload-cape', png),
  removeCustomCape: () => invoke('cosmetics:remove-cape'),
  officialCapes: () => invoke('cosmetics:official'),
  chooseCape: (choice) => invoke('cosmetics:choose-cape', choice),
  randomCape: () => invoke('cosmetics:random'),
  cosmeticModStatus: (profileId) => invoke('cosmetics:mod-status', profileId),
  prepareCosmeticMod: (profileId) => invoke('cosmetics:prepare-mod', profileId),

  openFolder: (kind, profileId) => invoke('open-folder', kind, profileId),
  copyText: (text) => invoke('clipboard:write', text),
  openExternal: (url) => invoke('open-external', url),
  windowControl: (action) => ipcRenderer.send('window', action),

  onProgress: (cb) => void ipcRenderer.on('progress', (_e, p) => cb(p)),
  onGameState: (cb) => void ipcRenderer.on('game-state', (_e, s) => cb(s)),
  onGameLog: (cb) => void ipcRenderer.on('game-log', (_e, line) => cb(line)),
  onUpdatePrompt: (cb) => void ipcRenderer.on('update-prompt', (_e, prompt) => cb(prompt)),
  answerUpdatePrompt: (choice) => invoke('update-answer', choice),
};

contextBridge.exposeInMainWorld('ez', api);

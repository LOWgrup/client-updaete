// Typen, die Hauptprozess (Node) und Oberfläche (Renderer) gemeinsam nutzen.
import type { Lang } from './i18n';

export type Loader = 'fabric' | 'legacy-fabric';

export interface GameVersion {
  id: string;
  releaseTime: string;
  /** Mod-Loader, mit dem diese Version gestartet wird (null = Vanilla). */
  loader: Loader | null;
  /** true, wenn es für diese Version eine eigene ezclient-Mod gibt (HUD, Zoom, Cosmetics …). */
  ezclient: boolean;
}

/** hide = Launcher während des Spielens ausblenden, keep = offen lassen */
export type LauncherBehavior = 'hide' | 'keep';

export interface Settings {
  language: Lang;
  /** eigene Server (Adresse) zusätzlich zu den empfohlenen */
  customServers: string[];
  memoryMb: number;
  lastVersion: string | null;
  launcherBehavior: LauncherBehavior;
  /** Adresse des Cosmetics-Servers. */
  apiUrl: string;
  gameWidth: number | null;
  gameHeight: number | null;
  /** Bei jedem Spielstart eine zufällige Pelerin anziehen */
  randomCape: boolean;
}

export interface AccountInfo {
  id: string;
  type: 'microsoft' | 'offline';
  name: string;
  uuid: string;
}

export interface AccountsState {
  accounts: AccountInfo[];
  selectedId: string | null;
  /** Low Giriş (Offline-Account, nur Name) ist für alle erlaubt. */
  offlineAllowed: boolean;
}

/** Ein Spielprofil: eigene Minecraft-Version, Mods, Einstellungen und Welten (wie bei Lunar). */
export interface GameProfile {
  id: string;
  name: string;
  /** Minecraft-Version, z. B. "1.8.9" */
  versionId: string;
  /** Arbeitsspeicher in MB; null = Standard aus den Einstellungen */
  memoryMb: number | null;
  createdAt: number;
}

export interface ProfileInput {
  name: string;
  versionId: string;
  memoryMb: number | null;
}

export type ProfilePatch = Partial<ProfileInput>;

export interface ProfilesState {
  profiles: GameProfile[];
  /** Das Profil, das auf der Startseite ausgewählt ist. */
  activeId: string | null;
}

/** Code für die Microsoft-Anmeldung per Gerätecode; wird im Launcher angezeigt. */
export interface DeviceCodeInfo {
  userCode: string;
  verificationUri: string;
  expiresInMinutes: number;
}

export interface Progress {
  /** Übersetzungsschlüssel, z. B. "stage.assets" */
  stage: string;
  done: number;
  total: number;
}

export type GameState =
  | { running: false; exitCode?: number | null; crashed?: boolean; lastLines?: string[] }
  | { running: true; version: string };

export type ProjectType = 'mod' | 'resourcepack' | 'shader';

export interface SearchHit {
  projectId: string;
  slug: string;
  title: string;
  description: string;
  author: string;
  downloads: number;
  iconUrl: string | null;
}

export type SearchSort = 'relevance' | 'downloads' | 'follows' | 'newest' | 'updated';

export interface SearchParams {
  query: string;
  type: ProjectType;
  gameVersion: string;
  offset: number;
  /** Modrinth-Kategorie (z. B. "optimization") oder null = alle */
  category?: string | null;
  /** Sortierung (Standard: Relevanz bei Suchtext, sonst Downloads) */
  sort?: SearchSort | null;
}

export interface SearchResult {
  hits: SearchHit[];
  total: number;
}

export interface InstalledItem {
  file: string;
  title: string;
  enabled: boolean;
  /** pack = automatisch von ezclient, ezclient = eigene Mod, user = selbst installiert */
  source: 'pack' | 'ezclient' | 'user' | 'unknown';
  projectId: string | null;
  iconUrl: string | null;
}

export type CosmeticSlot = 'cape' | 'hat' | 'face' | 'back' | 'wings' | 'pet';
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface Cosmetic {
  id: string;
  type: CosmeticSlot;
  rarity: Rarity;
  /** fertig gerendertes Vorschaubild vom Server (oder null) */
  thumbnailUrl: string | null;
  /** Name je Sprache (en, de, …) */
  names: Partial<Record<Lang, string>>;
  textureUrl: string;
  /** Hut/Flügel: Adresse des 3D-Modells (JSON); Capes haben keins */
  modelUrl: string | null;
  /** selbst hochgeladenes Cape des Spielers */
  custom?: boolean;
}

/** Eine Pelerin, die dem Minecraft-Account gehört (aus dem Mojang-Profil). */
export interface OfficialCape {
  id: string;
  alias: string;
  /** gerade als aktive Pelerin angezeigt */
  active: boolean;
  /** Bild als data:-URL (oder null) */
  textureUrl: string | null;
}

export interface OfficialCapesState {
  /** false, wenn kein Microsoft-Account gewählt ist oder Mojang gerade nicht antwortet */
  available: boolean;
  capes: OfficialCape[];
  error: string | null;
}

/** Wahl der Pelerin: keine, eine LOW-Pelerin oder eine Minecraft-Pelerin */
export type CapeChoice = { kind: 'none' } | { kind: 'client'; id: string } | { kind: 'official'; id: string };

export type Equipment = Record<CosmeticSlot, string | null>;

export interface CosmeticsState {
  online: boolean;
  catalog: Cosmetic[];
  equipped: Equipment;
  /** ID des eigenen hochgeladenen Capes (steht dann auch im Katalog) */
  customCape: string | null;
  /** Grund (schon übersetzt), warum man gerade nichts auswählen kann. */
  error: string | null;
  /** Low Giriş: Kozmetik ist für diesen Account gesperrt (keine Auswahl). */
  locked: boolean;
}

export interface SkinInfo {
  /** PNG als data:-URL (oder null → Standard-Skin) */
  dataUrl: string | null;
  slim: boolean;
}

export interface ServerInfo {
  address: string;
  name: string;
  featured: boolean;
  online: boolean;
  players: number;
  maxPlayers: number;
  motd: string;
  /** Server-Symbol als data:-URL */
  icon: string | null;
  version: string | null;
  /** Low Giriş: true = verlangt Mojang-Anmeldung, false = offen, null = nicht geprüft oder unbekannt */
  originalRequired: boolean | null;
}

export interface NewsItem {
  id: string;
  date: string;
  tag: string;
  image: string;
  title: Partial<Record<Lang, string>>;
  text: Partial<Record<Lang, string>>;
}

export interface AppInfo {
  version: string;
  dataDir: string;
  dev: boolean;
  /** Cosmetics-Server, wenn in den Einstellungen nichts eingetragen ist ('' = keiner) */
  defaultApiUrl: string;
}

/** State of the update check, sent from the main process to the UI. */
export type UpdateStatus =
  | { state: 'idle' } // no check yet
  | { state: 'dev' } // npm start: updates are not checked
  | { state: 'checking' }
  | { state: 'none' } // already the newest version
  | { state: 'available'; version: string }
  | { state: 'downloading'; version: string; percent: number }
  | { state: 'downloaded'; version: string } // installed when the launcher is closed
  | { state: 'error'; detail: string };

export interface EzApi {
  appInfo(): Promise<AppInfo>;
  getVersions(): Promise<GameVersion[]>;
  getSettings(): Promise<Settings>;
  saveSettings(patch: Partial<Settings>): Promise<Settings>;
  systemMemoryMb(): Promise<number>;

  accounts(): Promise<AccountsState>;
  loginMicrosoft(): Promise<AccountsState>;
  /** Bricht die laufende Microsoft-Anmeldung ab. */
  cancelLogin(): Promise<void>;
  /** Zeigt den Gerätecode, solange die Anmeldung läuft (null = ausblenden). */
  onDeviceCode(cb: (info: DeviceCodeInfo | null) => void): void;
  addOffline(name: string): Promise<AccountsState>;
  selectAccount(id: string): Promise<AccountsState>;
  removeAccount(id: string): Promise<AccountsState>;
  skin(): Promise<SkinInfo>;

  profiles(): Promise<ProfilesState>;
  createProfile(input: ProfileInput): Promise<ProfilesState>;
  updateProfile(id: string, patch: ProfilePatch): Promise<ProfilesState>;
  duplicateProfile(id: string, name: string): Promise<ProfilesState>;
  deleteProfile(id: string): Promise<ProfilesState>;
  activateProfile(id: string): Promise<ProfilesState>;

  play(profileId: string, server?: string): Promise<void>;
  servers(): Promise<ServerInfo[]>;
  news(): Promise<NewsItem[]>;
  /** Minecraft-Panorama (4 Seitenbilder) als data:-URLs für den Hintergrund */
  panorama(): Promise<string[]>;
  gameState(): Promise<GameState>;
  killGame(): Promise<void>;

  search(params: SearchParams): Promise<SearchResult>;
  installed(profileId: string, type: ProjectType): Promise<InstalledItem[]>;
  install(profileId: string, projectId: string, type: ProjectType): Promise<void>;
  removeInstalled(profileId: string, type: ProjectType, file: string): Promise<void>;
  toggleInstalled(profileId: string, type: ProjectType, file: string): Promise<void>;
  /** Gibt es Iris (und damit Shader) für diese Version? */
  shadersSupported(version: string): Promise<boolean>;

  cosmetics(): Promise<CosmeticsState>;
  cosmeticModel(id: string): Promise<unknown>;
  equip(slot: CosmeticSlot, id: string | null): Promise<CosmeticsState>;
  /** Bild auswählen (Dateidialog) → data:-URL oder null bei Abbruch */
  pickImage(): Promise<string | null>;
  /** fertiges Cape-PNG hochladen und anziehen */
  uploadCape(png: Uint8Array): Promise<CosmeticsState>;
  removeCustomCape(): Promise<CosmeticsState>;
  /** Minecraft-Pelerinen des Accounts (aus dem Mojang-Profil) */
  officialCapes(): Promise<OfficialCapesState>;
  /** Eine Pelerin anziehen: LOW-Pelerin, Minecraft-Pelerin oder keine */
  chooseCape(choice: CapeChoice): Promise<CosmeticsState>;
  /** Zufällige Pelerin einschalten und sofort eine anziehen */
  randomCape(): Promise<CosmeticsState>;

  openFolder(kind: 'data' | 'instance' | 'logs', profileId?: string): Promise<void>;
  copyText(text: string): Promise<void>;
  openExternal(url: string): Promise<void>;
  windowControl(action: 'minimize' | 'close'): void;

  onProgress(cb: (p: Progress | null) => void): void;
  onGameState(cb: (s: GameState) => void): void;
  onGameLog(cb: (line: string) => void): void;
  /** Checks for a new version now (button on the settings page). */
  checkUpdates(): Promise<UpdateStatus>;
  /** Current state of the update check. */
  updaterStatus(): Promise<UpdateStatus>;
  /** Called on every change of the update state. */
  onUpdaterStatus(cb: (s: UpdateStatus) => void): void;
}

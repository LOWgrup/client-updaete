// Typen, die Hauptprozess (Node) und Oberfläche (Renderer) gemeinsam nutzen.
import type { Lang } from './i18n';

export type Loader = 'fabric' | 'legacy-fabric' | 'quilt';

export interface GameVersion {
  id: string;
  releaseTime: string;
  /** Mod-Loader, mit dem diese Version gestartet wird (null = Vanilla). */
  loader: Loader | null;
  /** true, wenn es für diese Version eine eigene ezclient-Mod gibt (HUD, Zoom, Cosmetics …). */
  ezclient: boolean;
  /** true, wenn Quilt diese Version starten kann. */
  quilt: boolean;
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
  /** Locally selected bundled LOW CLIENT cape (works without a cosmetics server). */
  localCape?: string | null;
  /** Beim Spielstart niedrigere Grafikwerte für mehr FPS (nur options.txt des Spielordners) */
  fpsBoost: boolean;
  /** LOW CLIENT FPS-Profil für die Grafikoptionen des Spielordners. */
  fpsPreset: 'competitive' | 'balanced' | 'low-end';
  /** Spielzeit im Konto-Fenster anzeigen */
  showPlaytime: boolean;
  /** Performance-Widget auf der Startseite */
  perfWidget: boolean;
  /** Launcher-Updates ohne Nachfrage beim Start installieren */
  autoUpdate: boolean;
  plan?: string;
  /** Mağazadan tek tek alınanlar */
  owned?: string[];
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
  /** Offline-Accounts sind nur im Entwicklermodus erlaubt. */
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
  /** Symbol aus PROFILE_ICONS, null = keins */
  icon: string | null;
  /** Akzentfarbe als #rrggbb, null = Standard */
  color: string | null;
  /** Mod-Loader dieses Profils; null = aus der Version abgeleitet (ältere Profile). */
  loader?: Loader | null;
  createdAt: number;
}

export interface ProfileInput {
  name: string;
  versionId: string;
  memoryMb: number | null;
  icon?: string | null;
  color?: string | null;
  loader?: Loader | null;
}

export type ProfilePatch = Partial<ProfileInput>;

export interface ProfilesState {
  profiles: GameProfile[];
  /** Das Profil, das auf der Startseite ausgewählt ist. */
  activeId: string | null;
}

/** Kozmetik-Hinweis: Ist die LOW-CLIENT-Mod für ein Profil vorhanden und läuft das Spiel gerade? */
export interface CosmeticModStatus {
  profileName: string;
  versionId: string;
  /** Diese Minecraft-Version hat eine eigene LOW-CLIENT-Mod. */
  supported: boolean;
  /** Die Mod liegt im Spielordner des Profils und ist aktuell. */
  installed: boolean;
  /** Dieses Profil startet oder läuft gerade. */
  running: boolean;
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

/** Von NameMC erkannte Pelerinen des ausgewählten Spielernamens (nur Anzeige/Quelle). */
export interface NameMcCape {
  id: string;
  name: string;
  textureUrl: string;
  pageUrl: string;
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
  /** feste Beschreibung der empfohlenen Server (je Sprache) */
  desc?: Partial<Record<Lang, string>>;
}

export interface NewsItem {
  id: string;
  /** Sürüm, zu der die Neuigkeit gehört (z. B. „0.3.26“). Ohne Sürume wird sie nicht angezeigt. */
  version?: string;
  date: string;
  tag: string;
  image: string;
  title: Partial<Record<Lang, string>>;
  text: Partial<Record<Lang, string>>;
  /** „Eklenenler“: Liste der neu hinzugefügten Dinge (je Sprache) */
  added?: Partial<Record<Lang, string[]>>;
}

/** Eine gespeicherte Spielsitzung (Zeiten in Millisekunden seit 1970). */
/** Eine veröffentlichte LOW-CLIENT-Version von GitHub. */
export interface ReleaseInfo {
  version: string;
  date: string;
  url: string;
}

export interface PlaySession {
  profileId: string;
  start: number;
  end: number;
}

export interface PlayerStats {
  totalMs: number;
  sessions: number;
  /** nach letzter Spielzeit sortiert */
  profiles: { profileId: string; name: string; ms: number; sessions: number; lastPlayed: number }[];
  /** Spielzeit je Wochentag, Index 0 = Sonntag */
  weekdayMs: number[];
  /** Anzahl Sitzungen je Startstunde (0–23) */
  hourSessions: number[];
}

export interface PerfSample {
  cpu: number;
  ramUsed: number;
  ramTotal: number;
  gameRunning: boolean;
  gameStartedAt: number | null;
}

/** Ein Skin aus der Bibliothek (png als Base64, falls die Datei fehlt: null). */
export interface SkinEntry {
  uuid: string;
  name: string;
  model: 'classic' | 'slim';
  savedAt: number;
  png: string | null;
}

/** Ergebnis einer Suche nach einem Spielernamen. */
export interface SkinLookup {
  uuid: string;
  name: string;
  model: 'classic' | 'slim';
  png: string;
}

export interface AppInfo {
  version: string;
  dataDir: string;
  dev: boolean;
  /** Cosmetics-Server, wenn in den Einstellungen nichts eingetragen ist ('' = keiner) */
  defaultApiUrl: string;
}

export interface UpdatePrompt {
  kind: 'available' | 'ready';
  version: string;
  notes: string;
}

export type UpdateChoice = 'update' | 'notes' | 'later';

export interface EzApi {
  appInfo(): Promise<AppInfo>;
  getVersions(): Promise<GameVersion[]>;
  getSettings(): Promise<Settings>;
  saveSettings(patch: Partial<Settings>): Promise<Settings>;
  systemMemoryMb(): Promise<number>;
  scanPc(profileId: string): Promise<PcScan>;
  /** Sucht installierte Launcher, aus denen man übernehmen kann. */
  importSources(): Promise<LauncherSource[]>;
  /** Fenster zum Wählen eines beliebigen Minecraft-Ordners (null = abgebrochen / nichts Brauchbares). */
  importPickFolder(): Promise<LauncherSource | null>;
  importRun(profileId: string, dir: string, what: ImportWhat[]): Promise<ImportResult>;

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
  stats(): Promise<PlayerStats>;
  releases(): Promise<ReleaseInfo[]>;
  skinLookup(name: string): Promise<SkinLookup>;
  skinList(): Promise<SkinEntry[]>;
  skinSave(name: string): Promise<SkinEntry>;
  skinRemove(uuid: string): Promise<void>;
  skinApply(uuid: string): Promise<void>;
  perf(): Promise<PerfSample>;
  /** Minecraft-Panorama (4 Seitenbilder) als data:-URLs für den Hintergrund */
  panorama(): Promise<string[]>;
  gameState(): Promise<GameState>;
  killGame(): Promise<void>;

  search(params: SearchParams): Promise<SearchResult>;
  installed(profileId: string, type: ProjectType): Promise<InstalledItem[]>;
  install(profileId: string, projectId: string, type: ProjectType): Promise<void>;
  removeInstalled(profileId: string, type: ProjectType, file: string): Promise<void>;
  toggleInstalled(profileId: string, type: ProjectType, file: string): Promise<void>;
  /** Öffnet einen Dateidialog und kopiert die gewählten Dateien in das Profil. Gibt die Anzahl zurück. */
  importMods(profileId: string, type: ProjectType): Promise<number>;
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
  /** Von NameMC gecachte Pelerinen des ausgewählten Spielers. */
  nameMcCapes(): Promise<NameMcCape[]>;
  /** Eine Pelerin anziehen: LOW-Pelerin, Minecraft-Pelerin oder keine */
  chooseCape(choice: CapeChoice): Promise<CosmeticsState>;
  /** Zufällige Pelerin einschalten und sofort eine anziehen */
  randomCape(): Promise<CosmeticsState>;
  cosmeticModStatus(profileId: string): Promise<CosmeticModStatus>;
  prepareCosmeticMod(profileId: string): Promise<void>;

  openFolder(kind: 'data' | 'instance' | 'logs', profileId?: string): Promise<void>;
  copyText(text: string): Promise<void>;
  openExternal(url: string): Promise<void>;
  windowControl(action: 'minimize' | 'close'): void;

  onProgress(cb: (p: Progress | null) => void): void;
  onGameState(cb: (s: GameState) => void): void;
  onGameLog(cb: (line: string) => void): void;
  onUpdatePrompt(cb: (prompt: UpdatePrompt) => void): void;
  answerUpdatePrompt(choice: UpdateChoice): Promise<void>;
}


/** Result of a launcher-side mod compatibility/installation diagnostic. */
export interface ModDiagnostic {
  [key: string]: any;
}

/** Result returned by the FPS benchmark service. */
export interface FpsBenchmarkResult {
  [key: string]: any;
}

export type PcTier = 'low' | 'medium' | 'high';

export type ImportWhat = 'saves' | 'mods' | 'configs' | 'options' | 'servers' | 'resourcepacks' | 'shaders' | 'screenshots';

/** Ein gefundener Spielordner eines anderen Launchers, mit dem, was sich übernehmen lässt. */
export interface LauncherSource {
  id: string;
  name: string;
  dir: string;
  options: boolean;
  servers: boolean;
  mods: number;
  resourcepacks: number;
  shaders: number;
  saves: number;
  configs: number;
  screenshots: number;
}

export interface ImportResult {
  options: boolean;
  servers: boolean;
  mods: number;
  modsSkipped: number;
  resourcepacks: number;
  shaders: number;
  saves: number;
  configs: number;
  screenshots: number;
  conflicts: string[];
}

export interface PcScan {
  cpu: string;
  threads: number;
  memoryMb: number;
  gpu: string;
  tier: PcTier;
  recommendedMemoryMb: number;
  /** Mod önerisi yalnızca Fabric sürümlerinde */
  supported: boolean;
  mods: { projectId: string; title: string; installed: boolean }[];
}

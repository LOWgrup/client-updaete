// Oberfläche des Launchers. Spricht über window.ez (siehe preload.ts) mit dem Hauptprozess.
import { LANGUAGES, isLang, translate, type I18nKey, type I18nParams, type Lang } from '../shared/i18n';
import type {
  AccountsState,
  Cosmetic,
  CosmeticSlot,
  CosmeticsState,
  EzApi,
  GameState,
  GameVersion,
  InstalledItem,
  ProjectType,
  SearchHit,
  SearchSort,
  ServerInfo,
  Settings,
} from '../shared/types';
import { averageColor, buildCapeTexture, canUseAsTemplate, canvasToPng, hasTransparency, looksLikeTemplate, type CapeOptions } from './capeart.js';
import { Dropdown, type DropdownOption } from './dropdown.js';
import { LogParser } from './log.js';
import type { ModelJson } from './mcmodel.js';
import { BACK_SLOTS, PlayerPreview, renderThumbnail, renderSkin, SLOTS } from './preview3d.js';
import type { CapeChoice, NameMcCape, DeviceCodeInfo, GameProfile, NewsItem, OfficialCape, OfficialCapesState, ImportWhat, LauncherSource, ProfilesState, ReleaseInfo, SkinEntry, SkinInfo, SkinLookup } from '../shared/types';
import { DEFAULT_PROFILE_COLOR, PROFILE_COLORS, PROFILE_ICONS } from '../shared/profile-style';
import { CLIENTS, clientAllows, clientFor, loaderForClient, type ClientId } from '../shared/client-ranges';
import { COSMETICS_MAINTENANCE } from '../shared/flags';
import { FREE_UNTIL, PLANS, localPrice, subsText } from './subs.js';
import { PLAN_DISCOUNT, PLAN_PERKS, SHOP_ITEMS } from '../shared/shop.js';

declare global {
  interface Window {
    ez: EzApi;
  }
}

const ez = window.ez;

// ---------- Hilfsfunktionen ----------
function $<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} fehlt`);
  return el as T;
}

function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> & { className?: string } = {},
  ...children: (Node | string | null)[]
): HTMLElementTagNameMap[K] {
  const el = Object.assign(document.createElement(tag), props);
  for (const child of children) if (child !== null) el.append(child);
  return el;
}

/** SVG-Symbol aus Pfaden (24×24-Raster, mehrere Pfade mit | getrennt). */
function icon(paths: string): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  for (const d of paths.split('|')) {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d);
    svg.append(p);
  }
  return svg;
}
const ICON = {
  power: 'M12 3v8|M6.3 7.3a8 8 0 1 0 11.4 0',
  trash: 'M4 7h16|M9 7V4h6v3|M6 7l1 13h10l1-13',
  globe: 'M3 12h18|M12 3a14 14 0 0 1 0 18|M12 3a14 14 0 0 0 0 18|M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18',
  cube: 'M12 3l8 4.5v9L12 21l-8-4.5v-9z|M12 12l8-4.5|M12 12v9|M12 12L4 7.5',
  cape: 'M8 3h8l2 4-2 14H8L6 7z|M8 3l4 3 4-3',
  hat: 'M4 17h16|M7 17V9a5 5 0 0 1 10 0v8|M3 20h18',
  face: 'M3 10h18|M3 10a4 4 0 0 0 8 0|M13 10a4 4 0 0 0 8 0|M11 11h2',
  back: 'M7 7h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z|M9 7V5a3 3 0 0 1 6 0v2|M8 13h8',
  wings: 'M12 9c-2-4-7-6-10-5 1 6 4 10 10 11|M12 9c2-4 7-6 10-5-1 6-4 10-10 11|M12 9v10',
  pet: 'M6 10a2 2 0 1 0 0-4a2 2 0 0 0 0 4|M18 10a2 2 0 1 0 0-4a2 2 0 0 0 0 4|M9 6a2 2 0 1 0 0-4a2 2 0 0 0 0 4|M15 6a2 2 0 1 0 0-4a2 2 0 0 0 0 4|M12 11c-4 0-6 4-6 7 0 2 2 3 6 3s6-1 6-3c0-3-2-7-6-7z',
  plus: 'M12 5v14|M5 12h14',
  edit: 'M4 20h4L19 9l-4-4L4 16z|M13 7l4 4',
  copy: 'M9 9h11v11H9z|M5 15V5h10',
  play: 'M7 4l13 8-13 8z',
  shuffle: 'M16 3h5v5|M4 20L21 3|M21 16v5h-5|M15 15l6 6|M4 4l5 5',
};

let lang: Lang = 'en';
const t = (key: I18nKey, params?: I18nParams) => translate(lang, key, params);

function errorText(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  return msg.replace(/^Error invoking remote method '[^']+': (Error: )?/, '');
}

function showError(el: HTMLElement, e: unknown | null): void {
  el.hidden = e === null;
  el.textContent = e === null ? '' : errorText(e);
}

let toastTimer = 0;
function toast(text: string): void {
  const el = $('toast');
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (el.hidden = true), 2800);
}

const avatarUrl = (uuid: string) => `https://mc-heads.net/avatar/${uuid}/64`;
const formatNumber = (n: number) => new Intl.NumberFormat(lang, { notation: 'compact', maximumFractionDigits: 1 }).format(n);

// ---------- Zustand ----------
let versions: GameVersion[] = [];
let settings: Settings;
let official: OfficialCapesState | null = null;
let accounts: AccountsState;
let game: GameState = { running: false };
let starting = false;
let servers: ServerInfo[] = [];

// ---------- Hintergrund: bewegtes Panorama ----------
async function loadPanorama(): Promise<void> {
  try {
    const sources = await ez.panorama();
    const images = await Promise.all(
      sources.map(async (src) => {
        const img = new Image();
        img.src = src;
        await img.decode();
        return img;
      }),
    );
    const size = 720;
    const canvas = h('canvas', { width: size * images.length, height: size });
    const ctx = canvas.getContext('2d')!;
    images.forEach((img, i) => ctx.drawImage(img, i * size, 0, size, size));
    const el = $('panorama');
    el.style.backgroundImage = `url(${canvas.toDataURL('image/jpeg', 0.85)})`;
    el.classList.add('ready');
    let offset = 0;
    let last = performance.now();
    const step = (now: number) => {
      const strip = el.clientHeight * images.length;
      offset = (offset + (now - last) * 0.012) % strip;
      last = now;
      el.style.backgroundPositionX = `${-offset}px`;
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  } catch {
    // ohne Panorama bleibt der Farbverlauf-Hintergrund
  }
}

// ---------- Navigation ----------
let currentPage = 'home';
function moveIndicator(): void {
  const active = document.querySelector<HTMLElement>('.nav-item.active');
  const indicator = $('nav-indicator');
  if (!active) return;
  indicator.style.left = `${active.offsetLeft}px`;
  indicator.style.width = `${active.offsetWidth}px`;
}

function showPage(page: string): void {
  currentPage = page;
  document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('active', (b as HTMLElement).dataset.page === page));
  document.querySelectorAll('.page').forEach((p) => p.classList.toggle('active', p.id === `page-${page}`));
  $('main').scrollTop = 0;
  moveIndicator();
  if (page === 'mods') void refreshMods();
  if (page === 'cosmetics' && !COSMETICS_MAINTENANCE) void openCosmetics();
  if (page === 'servers') void loadServers();
  if (page === 'subs') renderSubs();
  if (page === 'cosmetics') void renderSkinLibrary();
  if (page === 'profiles') renderProfilesPage();
}

document.querySelectorAll<HTMLElement>('.nav-item').forEach((b) => b.addEventListener('click', () => showPage(b.dataset.page!)));
document.querySelectorAll<HTMLElement>('[data-goto]').forEach((b) => b.addEventListener('click', () => showPage(b.dataset.goto!)));
document.querySelectorAll<HTMLElement>('[data-window]').forEach((b) =>
  b.addEventListener('click', () => ez.windowControl(b.dataset.window as 'minimize' | 'close')),
);
window.addEventListener('resize', moveIndicator);

// ---------- Sprache ----------
const languagePicker = new Dropdown($('language-picker'), { icon: icon(ICON.globe).outerHTML, className: 'lang-dropdown', align: 'right' });
const settingsLanguage = new Dropdown($('settings-language'), { align: 'right' });

async function setLanguage(value: string): Promise<void> {
  if (!isLang(value) || value === lang) return;
  settings = await ez.saveSettings({ language: value });
  lang = settings.language;
  applyI18n();
  if (currentPage === 'mods') void runSearch();
  if (currentPage === 'news') void renderNewsPage();
}
languagePicker.change(setLanguage);
settingsLanguage.change(setLanguage);

function applyI18n(): void {
  renderSubs();
  document.documentElement.lang = lang;
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => (el.textContent = t(el.dataset.i18n as I18nKey)));
  document.querySelectorAll<HTMLInputElement>('[data-i18n-placeholder]').forEach((el) => (el.placeholder = t(el.dataset.i18nPlaceholder as I18nKey)));
  document.querySelectorAll<HTMLElement>('[data-i18n-title]').forEach((el) => (el.title = t(el.dataset.i18nTitle as I18nKey)));
  const langOptions = LANGUAGES.map((l) => ({ value: l.id, label: l.id.toUpperCase(), hint: l.name }));
  languagePicker.setOptions(langOptions, lang);
  settingsLanguage.setOptions(LANGUAGES.map((l) => ({ value: l.id, label: l.name })), lang);
  behaviorPicker.setOptions(
    [
      { value: 'hide', label: t('settings.behaviorHide') },
      { value: 'keep', label: t('settings.behaviorKeep') },
    ],
    settings?.launcherBehavior,
  );
  renderProfilePicker();
  renderPlayButton();
  renderAccounts();
  renderInstalled();
  renderModFilters();
  renderShaderHint();
  renderPartners();
  renderServers();
  renderCosmetics();
  requestAnimationFrame(moveIndicator);
}

// ---------- Versionen ----------
const profilePicker = new Dropdown($('profile-picker'), { icon: icon(ICON.cube).outerHTML, up: true });
const profilePickerFooter = h('button', { type: 'button', className: 'dropdown-footer-action', textContent: 'Tüm sürümler / Profil oluştur' });
profilePickerFooter.addEventListener('click', () => {
  profilePicker.toggle();
  showPage('profiles');
  openProfileEditor();
});
profilePicker.setFooter(profilePickerFooter);

/** Nur Versionen, für die es die ezclient-Mod gibt – dort funktioniert alles (HUD, Menü, Cosmetics …). */
function supportedVersions(): GameVersion[] {
  return versions.filter((v) => v.ezclient);
}

/** Alle Versionen, die sich mit einem Loader starten lassen – mit oder ohne LOW-CLIENT-Mod. */
function playableVersions(): GameVersion[] {
  return versions.filter((v) => v.loader !== null || v.quilt);
}

/** Der Loader für das gespeicherte Profil: Quilt-Sekme -> Quilt, sonst der Loader der gewählten Version. */
function loaderForSelection(): GameProfile['loader'] {
  if (profileClient === 'quilt') return 'quilt';
  return versions.find((v) => v.id === profileVersionPicker.value)?.loader ?? loaderForClient(profileClient);
}

function versionOption(v: GameVersion): DropdownOption {
  const newest = v.id === supportedVersions()[0]?.id;
  return {
    value: v.id,
    label: v.id,
    badge: newest ? '★' : undefined,
    // 1.8.9 ist die klassische PvP-Version, die übrigen alten laufen über Legacy Fabric
    hint: v.id === '1.8.9' ? 'PvP' : v.loader === 'legacy-fabric' ? 'Legacy' : 'Fabric',
  };
}

// ---------- Spielprofile (wie bei Lunar: jedes Profil mit eigener Version, Mods und Einstellungen) ----------
let profilesCache: ProfilesState = { profiles: [], activeId: null };
let editingProfileId: string | null = null;
let currentDevice: DeviceCodeInfo | null = null;
let confirmResolve: ((ok: boolean) => void) | null = null;
const MEMORY_CHOICES_MB = [2048, 3072, 4096, 6144, 8192];
const activeProfile = (): GameProfile | undefined =>
  profilesCache.profiles.find((p) => p.id === profilesCache.activeId) ?? profilesCache.profiles[0];
const profileVersionPicker = new Dropdown($('profile-version'), { up: true });
const profileMemoryPicker = new Dropdown($('profile-memory'), { up: true }).change(() => updateMemoryHint());

/** Ab 8 GB Hinweis: mehr RAM bedeutet nicht automatisch mehr FPS, die Speicherbereinigung kann dann ruckeln. */
function updateMemoryHint(): void {
  const mb = profileMemoryPicker.value ? Number(profileMemoryPicker.value) : settings.memoryMb;
  const hint = $('profile-memory-hint');
  hint.hidden = mb <= 8192;
  if (!hint.hidden) hint.textContent = t('profiles.memoryWarning');
}

function renderProfilePicker(): void {
  const active = activeProfile();
  profilePicker.setOptions(
    profilesCache.profiles.map((p) => ({ value: p.id, label: profileLabel(p), hint: p.versionId })),
    active?.id ?? '',
  );
  $('mods-profile-label').textContent = active ? t('profiles.modsFor', { name: active.name, version: active.versionId }) : '';
  renderProfilesPage();
}

async function loadProfiles(): Promise<void> {
  profilesCache = await ez.profiles();
  renderProfilePicker();
}

async function activateProfile(id: string): Promise<void> {
  profilesCache = await ez.activateProfile(id);
  renderProfilePicker();
  if (currentPage === 'mods') void refreshMods();
}

profilePicker.change((id) => {
  void activateProfile(id).catch((e) => toast(errorText(e)));
});

/** Oyna: Profil aktivieren und direkt starten. */
async function playProfile(id: string): Promise<void> {
  if (profilesCache.activeId !== id) await activateProfile(id);
  showPage('home');
  void launch();
}

function renderProfilesPage(): void {
  const grid = $('profiles-grid');
  if (!profilesCache.profiles.length) {
    grid.replaceChildren(h('p', { className: 'muted', textContent: t('profiles.empty') }));
    return;
  }
  grid.replaceChildren(...profilesCache.profiles.map((p) => profileCard(p)));
  void renderRecent();
}

/** Name in der Profilauswahl, mit dem Symbol davor. */
function profileLabel(p: GameProfile): string {
  return p.icon ? `${p.icon} ${p.name}` : p.name;
}

/** Symbol und Farbe, die im Profil-Editor gerade gewählt sind. */
let pickedIcon: string | null = null;
let pickedColor: string = DEFAULT_PROFILE_COLOR;

function renderStyleChoices(): void {
  const icons = [null, ...PROFILE_ICONS].map((value) => {
    const el = h('button', {
      type: 'button',
      className: `icon-choice${pickedIcon === value ? ' selected' : ''}`,
      title: value ?? t('profiles.iconNone'),
      textContent: value ?? '—',
    });
    el.addEventListener('click', () => {
      pickedIcon = value;
      renderStyleChoices();
    });
    return el;
  });
  const colors = PROFILE_COLORS.map((color) => {
    const el = h('button', { type: 'button', className: `color-choice${pickedColor === color ? ' selected' : ''}`, title: color });
    el.style.background = color;
    el.addEventListener('click', () => {
      pickedColor = color;
      renderStyleChoices();
    });
    return el;
  });
  $('profile-icons').replaceChildren(...icons);
  $('profile-colors').replaceChildren(...colors);
}

/** Profil, dessen Mods gerade im eigenen Fenster angezeigt werden. */
let modsDialogProfile: GameProfile | null = null;

/** Öffnet das eigene Fenster mit allen Mods des Profils (Symbol + Name). */
function openProfileMods(p: GameProfile): void {
  modsDialogProfile = p;
  $('profile-mods-title').textContent = t('profiles.viewMods');
  $('profile-mods-sub').textContent = t('profiles.modsFor', { name: p.name, version: p.versionId });
  $('profile-mods-modal').hidden = false;
  void loadProfileMods(p);
}

function closeProfileMods(): void {
  $('profile-mods-modal').hidden = true;
  modsDialogProfile = null;
}

async function loadProfileMods(p: GameProfile): Promise<void> {
  const grid = $('profile-mods-grid');
  grid.replaceChildren(h('p', { className: 'muted', textContent: t('profiles.loadingMods') }));
  try {
    const mods = await ez.installed(p.id, 'mod');
    if (modsDialogProfile?.id !== p.id) return;
    if (!mods.length) {
      grid.replaceChildren(h('p', { className: 'muted', textContent: t('profiles.noMods') }));
      return;
    }
    $('profile-mods-sub').textContent = `${t('profiles.modsFor', { name: p.name, version: p.versionId })} · ${t('profiles.modCount', { count: mods.length })}`;
    grid.replaceChildren(
      ...mods.map((m) => {
        const iconEl: HTMLElement =
          m.source === 'ezclient'
            ? h('img', { className: 'pm-icon', src: 'assets/icon-64.png', alt: '' })
            : m.iconUrl
              ? h('img', { className: 'pm-icon', src: m.iconUrl, alt: '', loading: 'lazy' })
              : h('div', { className: 'pm-icon pm-fallback', textContent: m.title.charAt(0).toUpperCase() });
        // LOW-CLIENT-eigene Mod lässt sich nicht aus-/abschalten
        const actions = h('div', { className: 'pm-actions' });
        if (m.source !== 'ezclient') {
          const toggle = h('button', { className: 'icon-button', type: 'button', title: t(m.enabled ? 'mods.disable' : 'mods.enable') }, icon(ICON.power));
          toggle.addEventListener('click', async () => {
            toggle.disabled = true;
            try {
              await ez.toggleInstalled(p.id, 'mod', m.file);
              await loadProfileMods(p);
              if (modsVersion() === p.id) await refreshInstalled();
            } catch (e) {
              toast(errorText(e));
              toggle.disabled = false;
            }
          });
          const remove = h('button', { className: 'icon-button danger', type: 'button', title: t('mods.delete') }, icon(ICON.trash));
          remove.addEventListener('click', async () => {
            remove.disabled = true;
            try {
              await ez.removeInstalled(p.id, 'mod', m.file);
              await loadProfileMods(p);
              if (modsVersion() === p.id) await refreshInstalled();
            } catch (e) {
              toast(errorText(e));
              remove.disabled = false;
            }
          });
          actions.append(toggle, remove);
        }
        return h(
          'div',
          { className: `pm-tile${m.enabled ? '' : ' disabled'}`, title: m.file },
          iconEl,
          h('div', { className: 'pm-name', textContent: m.title }),
          !m.enabled ? h('span', { className: 'tag', textContent: t('profiles.modOff') }) : m.source === 'pack' ? h('span', { className: 'tag', textContent: t('mods.tagPack') }) : null,
          actions,
        );
      }),
    );
  } catch (e) {
    grid.replaceChildren(h('p', { className: 'error', textContent: errorText(e) }));
  }
}

$('profile-mods-close').addEventListener('click', closeProfileMods);
$('profile-mods-modal').addEventListener('click', (e) => {
  if (e.target === $('profile-mods-modal')) closeProfileMods();
});
$('profile-mods-folder').addEventListener('click', () => {
  if (modsDialogProfile) ez.openFolder('instance', modsDialogProfile.id).catch((e) => toast(errorText(e)));
});

function profileCard(p: GameProfile): HTMLElement {
  const isActive = p.id === profilesCache.activeId;
  const memory = p.memoryMb ? ` · ${(p.memoryMb / 1024).toFixed(1).replace(/\\.0$/, '')} GB` : '';
  const title: HTMLElement[] = [h('h3', { className: 'profile-card-name', textContent: p.name })];
  if (isActive) title.push(h('span', { className: 'profile-badge', textContent: t('profiles.active') }));

  const play = h('button', { className: 'primary-small', type: 'button' }, icon(ICON.play), t('nav.play'));
  play.addEventListener('click', () => void playProfile(p.id).catch((e) => toast(errorText(e))));
  const select = h('button', { className: 'secondary', type: 'button' }, t('profiles.select'));
  select.addEventListener('click', () => void activateProfile(p.id).catch((e) => toast(errorText(e))));
  const viewMods = h('button', { className: 'secondary', type: 'button' }, t('profiles.viewMods'));
  viewMods.addEventListener('click', () => openProfileMods(p));
  const addMods = h('button', { className: 'secondary', type: 'button', title: t('profiles.addMods') }, t('profiles.addMods'));
  addMods.addEventListener('click', async () => {
    try {
      const count = await ez.importMods(p.id, 'mod');
      if (count > 0) {
        toast(t('mods.importedToast', { count }));
        renderProfilesPage();
      }
    } catch (e) {
      toast(errorText(e));
    }
  });
  const edit = h('button', { className: 'icon-button', type: 'button', title: t('profiles.edit') }, icon(ICON.edit));
  edit.addEventListener('click', () => openProfileEditor(p));
  const copy = h('button', { className: 'icon-button', type: 'button', title: t('profiles.duplicate') }, icon(ICON.copy));
  copy.addEventListener('click', () => void duplicateProfileNow(p));
  const remove = h('button', { className: 'icon-button danger', type: 'button', title: t('profiles.delete') }, icon(ICON.trash));
  remove.addEventListener('click', () => void deleteProfileNow(p));

  const avatar = h('span', { className: 'profile-avatar', textContent: p.icon ?? p.name.charAt(0).toUpperCase() });
  avatar.style.background = p.color ?? DEFAULT_PROFILE_COLOR;
  const card = h(
    'div',
    { className: `glass profile-card${isActive ? ' active' : ''}` },
    h('div', { className: 'profile-card-head', title: t('profiles.clickHint') }, avatar, h('div', { className: 'profile-card-title' }, ...title)),
    h('p', { className: 'profile-card-meta muted', textContent: `Minecraft ${p.versionId}${memory}` }),
    h('div', { className: 'profile-card-actions' }, play, ...(isActive ? [] : [select]), viewMods, addMods, edit, copy, remove),
  );
  // Klick auf die Karte (nicht auf einen Knopf) öffnet das Mod-Fenster.
  card.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('button, input, select, a')) return;
    openProfileMods(p);
  });
  card.style.setProperty('--profile-color', p.color ?? DEFAULT_PROFILE_COLOR);
  return card;
}

async function duplicateProfileNow(p: GameProfile): Promise<void> {
  try {
    profilesCache = await ez.duplicateProfile(p.id, t('profiles.copyName', { name: p.name }));
    renderProfilePicker();
  } catch (e) {
    toast(errorText(e));
  }
}

async function deleteProfileNow(p: GameProfile): Promise<void> {
  const ok = await askConfirm(t('profiles.deleteTitle'), t('profiles.deleteText', { name: p.name }), t('profiles.delete'));
  if (!ok) return;
  try {
    profilesCache = await ez.deleteProfile(p.id);
    renderProfilePicker();
  } catch (e) {
    toast(errorText(e));
  }
}

/** Eigene Bestätigung statt window.confirm, damit sie zum Design passt. */
function askConfirm(title: string, text: string, okLabel: string): Promise<boolean> {
  $('confirm-title').textContent = title;
  $('confirm-text').textContent = text;
  $('confirm-ok').textContent = okLabel;
  $('confirm-modal').hidden = false;
  return new Promise((resolve) => {
    confirmResolve = resolve;
  });
}

function closeConfirm(ok: boolean): void {
  $('confirm-modal').hidden = true;
  confirmResolve?.(ok);
  confirmResolve = null;
}
// ---------- Update-Fenster ----------
ez.onUpdatePrompt((prompt) => {
  const available = prompt.kind === 'available';
  $('update-title').textContent = t(available ? 'update.availableTitle' : 'update.readyTitle');
  $('update-text').textContent = available ? t('update.availableText', { version: prompt.version }) : t('update.readyText');
  $('update-notes').textContent = prompt.notes;
  $('update-notes').hidden = !prompt.notes;
  $('update-notes-btn').hidden = !available;
  $('update-notes-btn').textContent = t('update.notes');
  $('update-primary').textContent = t(available ? 'update.updateNow' : 'update.installNow');
  $('update-later').textContent = t(available ? 'update.later' : 'update.installLater');
  $('update-modal').hidden = false;
});

function answerUpdate(choice: 'update' | 'notes' | 'later'): void {
  $('update-modal').hidden = true;
  void ez.answerUpdatePrompt(choice);
}
$('update-primary').addEventListener('click', () => answerUpdate('update'));
$('update-notes-btn').addEventListener('click', () => answerUpdate('notes'));
$('update-later').addEventListener('click', () => answerUpdate('later'));

$('confirm-ok').addEventListener('click', () => closeConfirm(true));
$('confirm-cancel').addEventListener('click', () => closeConfirm(false));


// ---------- Client-Sekmen (wie bei Lunar): Fabric, PvP, Forge, Quilt – jeweils mit erlaubtem Versionsbereich ----------
let profileClient: ClientId = 'fabric';

/** Die spielbaren Versionen eines Clients (Mod-Versionen, Loader und Bereich passen). */
function versionsForClient(client: ClientId): GameVersion[] {
  const def = CLIENTS.find((c) => c.id === client);
  return def ? playableVersions().filter((v) => clientAllows(def, v)) : [];
}

function renderClientTabs(): void {
  $('profile-clients').replaceChildren(
    ...CLIENTS.map((c) => {
      const tab = h('button', {
        className: `client-tab${c.id === profileClient ? ' active' : ''}`,
        type: 'button',
        textContent: c.enabled ? c.label : `${c.label} · ${t('profiles.comingSoon')}`,
      });
      tab.disabled = !c.enabled;
      tab.addEventListener('click', () => {
        profileClient = c.id;
        renderClientTabs();
        fillProfileVersions();
      });
      return tab;
    }),
  );
}

/** Füllt die Versionsliste für den gewählten Client. Eine vorhandene Version außerhalb des Bereichs bleibt sichtbar, damit sie beim Speichern nicht still wechselt. */
function fillProfileVersions(preferred?: string): void {
  const list = versionsForClient(profileClient);
  const extra = preferred && !list.some((v) => v.id === preferred) ? playableVersions().find((v) => v.id === preferred) : undefined;
  const shown = extra ? [...list, extra] : list;
  const value = preferred && shown.some((v) => v.id === preferred) ? preferred : shown[0]?.id ?? '';
  profileVersionPicker.setOptions(shown.map(versionOption), value);
}

function openProfileEditor(p?: GameProfile): void {
  editingProfileId = p?.id ?? null;
  $('profile-modal-title').textContent = t(p ? 'profiles.editTitle' : 'profiles.createTitle');
  $<HTMLInputElement>('profile-name-input').value = p?.name ?? '';
  pickedIcon = p?.icon ?? null;
  pickedColor = p?.color ?? DEFAULT_PROFILE_COLOR;
  renderStyleChoices();
  const current = p?.versionId ?? activeProfile()?.versionId;
  const known = current ? playableVersions().find((v) => v.id === current) : undefined;
  profileClient = p?.loader === 'quilt' ? 'quilt' : ((known && clientFor(known)?.id) ?? 'fabric');
  renderClientTabs();
  fillProfileVersions(current);
  const defaultGb = Math.round((settings.memoryMb / 1024) * 10) / 10;
  profileMemoryPicker.setOptions(
    [
      { value: '', label: t('profiles.memoryDefault', { gb: defaultGb }) },
      ...MEMORY_CHOICES_MB.map((mb) => ({ value: String(mb), label: `${mb / 1024} GB` })),
    ],
    p?.memoryMb ? String(p.memoryMb) : '',
  );
  updateMemoryHint();
  showError($('profile-error'), null);
  $('profile-modal').hidden = false;
  $<HTMLInputElement>('profile-name-input').focus();
}

$('profile-new').addEventListener('click', () => openProfileEditor());
$('profile-close').addEventListener('click', () => ($('profile-modal').hidden = true));
$('profile-cancel').addEventListener('click', () => ($('profile-modal').hidden = true));
$('profile-modal').addEventListener('click', (e) => {
  if (e.target === $('profile-modal')) $('profile-modal').hidden = true;
});
$('profile-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const input = {
    name: $<HTMLInputElement>('profile-name-input').value.trim(),
    versionId: profileVersionPicker.value,
    loader: loaderForSelection(),
    memoryMb: profileMemoryPicker.value ? Number(profileMemoryPicker.value) : null,
    icon: pickedIcon,
    color: pickedColor,
  };
  try {
    profilesCache = editingProfileId ? await ez.updateProfile(editingProfileId, input) : await ez.createProfile(input);
    $('profile-modal').hidden = true;
    renderProfilePicker();
  } catch (err) {
    showError($('profile-error'), err);
  }
});

// ---------- Microsoft-Anmeldung per Gerätecode ----------
ez.onDeviceCode((info) => {
  currentDevice = info;
  $('device-modal').hidden = !info;
  if (!info) return;
  $('device-code').textContent = info.userCode;
  $('device-expires').textContent = t('device.expires', { minutes: info.expiresInMinutes });
});
$('device-copy').addEventListener('click', () => {
  if (currentDevice) void ez.copyText(currentDevice.userCode).then(() => toast(t('device.copied')), (e) => toast(errorText(e)));
});
$('device-open').addEventListener('click', () => {
  if (currentDevice) void ez.openExternal(currentDevice.verificationUri).catch((e) => toast(errorText(e)));
});
$('device-cancel').addEventListener('click', () => void ez.cancelLogin());

// ---------- Spielen ----------
function renderPlayButton(): void {
  const button = $<HTMLButtonElement>('play-button');
  button.disabled = starting || game.running;
  button.classList.toggle('running', game.running);
  $('play-label').textContent = t(game.running ? 'home.playing' : starting ? 'home.launching' : 'home.launch');
  for (const card of document.querySelectorAll<HTMLButtonElement>('.partner-card')) card.disabled = starting || game.running;
  if (!starting) $('play-fill').style.width = '0';
}

async function launch(server?: string): Promise<void> {
  const profileId = profilePicker.value;
  if (!profileId) {
    // Noch kein Profil da: direkt zum Anlegen springen
    showPage('profiles');
    openProfileEditor();
    return;
  }
  if (!accounts.selectedId) {
    openAccountModal();
    return;
  }
  if (server) showPage('home');
  starting = true;
  renderPlayButton();
  showError($('play-error'), null);
  $('crash-box').hidden = true;
  try {
    await ez.play(profileId, server);
  } catch (e) {
    showError($('play-error'), e);
  } finally {
    starting = false;
    renderPlayButton();
  }
}

$('play-button').addEventListener('click', () => void launch());
$('welcome-profiles-button').addEventListener('click', () => showPage('profiles')); 

ez.onProgress((p) => {
  $('progress').hidden = p === null;
  if (!p) return;
  $('progress-stage').textContent = t(p.stage as I18nKey);
  $('progress-count').textContent = p.total > 1 ? `${p.done} / ${p.total}` : '';
  $('play-fill').style.width = `${p.total ? Math.round((p.done / p.total) * 100) : 0}%`;
});

ez.onGameState((s) => {
  game = s;
  renderPlayButton();
  if (!s.running && s.crashed) {
    const parser = new LogParser();
    $('crash-log').textContent = (s.lastLines ?? []).flatMap((l) => parser.push(l)).join('\n');
    $('crash-box').hidden = false;
    showPage('home');
  }
});
$('crash-close').addEventListener('click', () => ($('crash-box').hidden = true));

// ---------- Startseite: Ortaklar + Server ----------
/** Unsere Partner: Karte anklicken → Minecraft startet und verbindet direkt mit dem Server (wie bei den Servern). */
const PARTNERS: { name: string; address: string; logo: string }[] = [
  { name: 'BandırmaCraft', address: 'play.bandirmacraft.com', logo: 'assets/partners/bandirmacraft.png' },
];

function renderPartners(): void {
  $('partner-grid').replaceChildren(
    ...PARTNERS.map((p) => {
      const card = h(
        'button',
        { type: 'button', className: 'partner-card glass' },
        h('img', { className: 'partner-logo', src: p.logo, alt: '' }),
        h(
          'div',
          { className: 'partner-info' },
          h('div', { className: 'partner-name', textContent: p.name }),
          h('div', { className: 'partner-address', textContent: p.address }),
        ),
        h('span', { className: 'partner-action', textContent: t('home.partnerJoin') }),
      );
      card.disabled = starting || game.running;
      card.addEventListener('click', () => void launch(p.address));
      return card;
    }),
  );
}

/** Logo: Live-Symbol vom Server → assets/servers/<adres>.png → Buchstabe auf farbigem Grund. */
function serverIcon(s: ServerInfo): HTMLElement {
  const letter = () => {
    const el = h('div', { className: 'server-icon server-letter', textContent: s.name.charAt(0).toUpperCase() });
    let hash = 0;
    for (const c of s.address) hash = (hash * 31 + c.charCodeAt(0)) % 360;
    el.style.background = `linear-gradient(135deg, hsl(${hash} 55% 38%), hsl(${(hash + 40) % 360} 60% 22%))`;
    return el;
  };
  if (s.icon) return h('img', { className: 'server-icon', src: s.icon, alt: '' });
  if (!s.featured) return letter();
  const img = h('img', { className: 'server-icon', src: `assets/servers/${s.address.replace(/[^a-z0-9.-]/gi, '_')}.png`, alt: '' });
  img.addEventListener('error', () => img.replaceWith(letter()), { once: true });
  return img;
}

function playersLine(s: ServerInfo): HTMLElement {
  return h(
    'div',
    { className: 'server-players' },
    h('span', { className: `status-dot${s.online ? '' : ' off'}` }),
    s.online ? t('servers.online', { count: s.players.toLocaleString(lang) }) : t('servers.offline'),
  );
}

function joinButton(s: ServerInfo): HTMLButtonElement {
  const b = h('button', { type: 'button', className: 'join-button', textContent: t('servers.join'), disabled: !s.online || game.running });
  b.addEventListener('click', () => void launch(s.address));
  return b;
}

function renderServers(): void {
  const featured = [...servers].filter((s) => s.featured).sort((a, b) => b.players - a.players);
  $('server-mini-list').replaceChildren(
    ...featured.slice(0, 4).map((s) =>
      h('div', { className: 'server-mini glass' }, serverIcon(s), h('div', { className: 'server-info' }, h('div', { className: 'server-name', textContent: s.name }), playersLine(s)), joinButton(s)),
    ),
  );
  $('server-grid').replaceChildren(
    ...[...servers]
      .sort((a, b) => Number(b.featured) - Number(a.featured) || b.players - a.players)
      .map((s) => {
        const actions = h('div', { className: 'result-actions' });
        if (!s.featured) {
          const remove = h('button', { type: 'button', className: 'icon-button danger', title: t('servers.remove') }, icon(ICON.trash));
          remove.addEventListener('click', async () => {
            settings = await ez.saveSettings({ customServers: settings.customServers.filter((a) => a !== s.address) });
            await loadServers(true);
          });
          actions.append(remove);
        }
        actions.append(joinButton(s));
        return h(
          'div',
          { className: 'server-card glass' },
          h(
            'div',
            { className: 'server-card-head' },
            serverIcon(s),
            h(
              'div',
              { className: 'server-info' },
              h('div', { className: 'server-name', textContent: s.name }),
              h('div', { className: 'server-address', textContent: s.address }),
            ),
            s.featured ? h('span', { className: 'featured-badge', textContent: t('servers.featured') }) : null,
          ),
          h('p', { className: 'server-desc', textContent: pickText(s.desc) }),
          s.motd ? h('p', { className: 'motd', textContent: s.motd }) : null,
          h('div', { className: 'server-card-foot' }, playersLine(s), actions),
        );
      }),
  );
}

let serversLoaded = 0;
async function loadServers(force = false): Promise<void> {
  if (!force && Date.now() - serversLoaded < 60_000 && servers.length) return;
  serversLoaded = Date.now();
  servers = await ez.servers().catch(() => []);
  renderServers();
}

$('add-server').addEventListener('submit', async (e) => {
  e.preventDefault();
  const input = $<HTMLInputElement>('server-address');
  const address = input.value.trim().toLowerCase();
  if (!/^[a-z0-9.-]+(:\d{1,5})?$/.test(address) || settings.customServers.includes(address)) return;
  settings = await ez.saveSettings({ customServers: [...settings.customServers, address] });
  input.value = '';
  await loadServers(true);
});

// ---------- Konsole ----------
const consoleParser = new LogParser();
const consoleLines: string[] = [];
let consoleScheduled = false;
ez.onGameLog((line) => {
  consoleLines.push(...consoleParser.push(line));
  if (consoleLines.length > 1000) consoleLines.splice(0, consoleLines.length - 1000);
  if (consoleScheduled) return;
  consoleScheduled = true;
  requestAnimationFrame(() => {
    consoleScheduled = false;
    const pre = $('console');
    const atBottom = pre.scrollTop + pre.clientHeight >= pre.scrollHeight - 20;
    pre.textContent = consoleLines.join('\n');
    if (atBottom) pre.scrollTop = pre.scrollHeight;
  });
});
$('console-clear').addEventListener('click', () => {
  consoleLines.length = 0;
  $('console').textContent = '';
});

// ---------- Accounts ----------
function currentAccount() {
  return accounts?.accounts.find((a) => a.id === accounts.selectedId);
}

function lowSpecialRole(name: string): 'founder' | 'youtuber' | null {
  if (name.localeCompare('FNC_EXCUIZI', undefined, { sensitivity: 'accent' }) === 0 || name.localeCompare('Yokedicibiler', undefined, { sensitivity: 'accent' }) === 0) return 'founder';
  if (name.localeCompare('NotSytex', undefined, { sensitivity: 'accent' }) === 0) return 'youtuber';
  return null;
}

function lowRoleLabel(role: 'founder' | 'youtuber'): string {
  return role === 'founder' ? '♛ KURUCU' : '▶ YOUTUBER';
}

function renderAccounts(): void {
  if (!accounts) return;
  const current = currentAccount();
  const currentRole = current ? lowSpecialRole(current.name) : null;
  $('account-name').textContent = current ? current.name : t('account.login');
  $('account-name').classList.toggle('low-founder-text', currentRole === 'founder');
  $('account-name').classList.toggle('low-youtuber-text', currentRole === 'youtuber');
  const selectedAvatar = $<HTMLImageElement>('account-avatar');
  selectedAvatar.onerror = () => {
    if (current && !selectedAvatar.dataset.fallback) { selectedAvatar.dataset.fallback = '1'; selectedAvatar.src = `https://minotar.net/helm/${encodeURIComponent(current.name)}/64.png`; }
  };
  selectedAvatar.dataset.fallback = '';
  selectedAvatar.src = current ? avatarUrl(current.uuid) : '';
  $('welcome-line').textContent = current ? t('home.welcome', { name: '' }).replace(/[,\s]+$/, '') + ',' : t('home.welcomeGuest');
  $('welcome-name').textContent = current ? current.name : '';
  $('nameplate').replaceChildren(h('span', { className: 'dot' }), current ? current.name : 'LOW CLIENT', ...(currentRole ? [h('span', { className: `low-role-pill low-role-${currentRole}`, textContent: lowRoleLabel(currentRole) })] : []));

  $('account-list').replaceChildren(
    ...accounts.accounts.map((a) => {
      const remove = h('button', { className: 'icon-button danger', type: 'button', title: t('account.remove') }, icon(ICON.trash));
      remove.addEventListener('click', async (ev) => {
        ev.stopPropagation();
        accounts = await ez.removeAccount(a.id);
        renderAccounts();
        accountChanged();
      });
      const role = lowSpecialRole(a.name);
      const avatar = h('img', { className: 'avatar', src: avatarUrl(a.uuid), alt: '' });
      avatar.addEventListener('error', () => {
        // Offline hesap UUID'leri Mojang skin CDN'inde bulunmayabilir; kullanıcı adına göre yedek ikon göster.
        if (!avatar.dataset.fallback) { avatar.dataset.fallback = '1'; avatar.src = `https://minotar.net/helm/${encodeURIComponent(a.name)}/64.png`; }
        else { avatar.style.display = 'none'; }
      });
      const row = h(
        'div',
        { className: `account-row${a.id === accounts.selectedId ? ' selected' : ''}${role ? ` low-account-${role}` : ''}` },
        avatar,
        h('div', { className: 'account-info' }, a.name, ...(role ? [h('small', { className: `low-role-pill low-role-${role}`, textContent: lowRoleLabel(role) })] : []), h('small', { textContent: t(a.type === 'microsoft' ? 'account.typeMicrosoft' : 'account.typeOffline') })),
        remove,
      );
      row.addEventListener('click', async () => {
        accounts = await ez.selectAccount(a.id);
        renderAccounts();
        accountChanged();
      });
      return row;
    }),
  );
  $('offline-form').hidden = !accounts.offlineAllowed;
}

function openAccountModal(): void {
  showError($('account-error'), null);
  $('account-modal').hidden = false;
  void renderStats();
}

$('account-chip').addEventListener('click', openAccountModal);
$('account-close').addEventListener('click', () => ($('account-modal').hidden = true));
$('account-modal').addEventListener('click', (e) => {
  if (e.target === $('account-modal')) $('account-modal').hidden = true;
});

$('ms-login').addEventListener('click', async () => {
  const button = $<HTMLButtonElement>('ms-login');
  button.disabled = true;
  showError($('account-error'), null);
  try {
    accounts = await ez.loginMicrosoft();
    renderAccounts();
    accountChanged();
    $('account-modal').hidden = true;
    toast(t('account.loggedIn'));
  } catch (e) {
    showError($('account-error'), e);
  } finally {
    button.disabled = false;
  }
});

$('offline-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    accounts = await ez.addOffline($<HTMLInputElement>('offline-name').value.trim());
    $<HTMLInputElement>('offline-name').value = '';
    renderAccounts();
    accountChanged();
  } catch (err) {
    showError($('account-error'), err);
  }
});

// ---------- Mods ----------
let modsType: ProjectType = 'mod';
let modsCategory: string | null = null;
/** null = automatisch (Relevanz beim Suchen, sonst Downloads) */
let modsSort: SearchSort | null = null;

// Modrinth-Kategorien je Projekttyp, mit eigenem Symbol (24er-Raster, Pfade mit | getrennt)
const SWORD = 'M20 4l-9 9|M20 4h-5|M20 4v5|M7 13l4 4|M5 15l4 4|M4 20l3-3';
const SPARKLE = 'M12 3v4|M12 17v4|M3 12h4|M17 12h4|M6 6l2.5 2.5|M15.5 15.5L18 18|M6 18l2.5-2.5|M15.5 8.5L18 6';
const WRENCH = 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z';
const SLIDERS = 'M4 6h9|M17 6h3|M4 12h3|M11 12h9|M4 18h11|M19 18h1|M15 4v4|M9 10v4|M17 16v4';
const CAMERA = 'M4 8h4l2-3h4l2 3h4v11H4z|M12 16a3 3 0 1 0 0-6a3 3 0 0 0 0 6';
const ZAP = 'M13 2L4 14h7l-1 8 9-12h-7z';
const CATEGORIES: Record<ProjectType, [string, string][]> = {
  mod: [
    ['optimization', ZAP],
    ['utility', WRENCH],
    ['decoration', SPARKLE],
    ['adventure', 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18|M15.5 8.5l-2 5-5 2 2-5z'],
    ['technology', 'M7 7h10v10H7z|M10 3v4|M14 3v4|M10 17v4|M14 17v4|M3 10h4|M3 14h4|M17 10h4|M17 14h4'],
    ['magic', 'M4 20L15 9|M15 3v2|M15 13v2|M21 9h-2|M11 9H9|M19 5l-1.4 1.4|M12.4 11.6L11 13|M19 13l-1.4-1.4'],
    ['storage', 'M3 8l9-5 9 5v8l-9 5-9-5z|M3 8l9 5 9-5|M12 13v8'],
    ['food', 'M12 7c-2-2-7-1.5-7 4 0 4 3 9 5 9 1 0 1.5-.5 2-.5s1 .5 2 .5c2 0 5-5 5-9 0-5.5-5-6-7-4z|M12 7c0-2 1-3.5 3-4'],
    ['game-mechanics', SLIDERS],
    ['worldgen', 'M3 20l6-10 4 6 3-4 5 8z|M15 7a2 2 0 1 0 0-.1'],
    ['equipment', SWORD],
    ['mobs', 'M6 10a2 2 0 1 0 0-4a2 2 0 0 0 0 4|M18 10a2 2 0 1 0 0-4a2 2 0 0 0 0 4|M9 6a2 2 0 1 0 0-4a2 2 0 0 0 0 4|M15 6a2 2 0 1 0 0-4a2 2 0 0 0 0 4|M12 11c-4 0-6 4-6 7 0 2 2 3 6 3s6-1 6-3c0-3-2-7-6-7z'],
    ['transportation', 'M3 7h18l-2 8H5z|M7 19a1.5 1.5 0 1 0 0-.1|M17 19a1.5 1.5 0 1 0 0-.1'],
    ['social', 'M9 11a3.5 3.5 0 1 0 0-7a3.5 3.5 0 0 0 0 7|M2 20c0-3.5 3-6 7-6s7 2.5 7 6|M16 4a3.5 3.5 0 0 1 0 7|M22 20c0-2.6-1.6-4.7-4-5.6'],
    ['library', 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z|M4 21V5|M8 7h7'],
  ],
  resourcepack: [
    ['combat', SWORD],
    ['simplistic', 'M12 4a8 8 0 1 0 0 16a8 8 0 0 0 0-16'],
    ['vanilla-like', 'M12 3l8 4.5v9L12 21l-8-4.5v-9z|M12 12l8-4.5|M12 12v9|M12 12L4 7.5'],
    ['realistic', CAMERA],
    ['themed', 'M12 3a9 9 0 0 0 0 18c1.5 0 2-1 2-2s-1-2 0-3 2-.5 3-.5a4 4 0 0 0 4-4c0-4.5-4-8.5-9-8.5|M7.5 11h.01|M10.5 7h.01|M15.5 8h.01'],
    ['decoration', SPARKLE],
    ['tweaks', SLIDERS],
    ['utility', WRENCH],
  ],
  shader: [
    ['low', ZAP],
    ['vanilla-like', 'M12 3l8 4.5v9L12 21l-8-4.5v-9z|M12 12l8-4.5|M12 12v9|M12 12L4 7.5'],
    ['semi-realistic', 'M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8|M12 2v2|M12 20v2|M2 12h2|M20 12h2|M5 5l1.5 1.5|M17.5 17.5L19 19|M5 19l1.5-1.5|M17.5 6.5L19 5'],
    ['realistic', CAMERA],
    ['fantasy', 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6-4.5-4.2 6.1-.7z'],
    ['cartoon', 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18|M8 14c1 1.5 2.3 2 4 2s3-.5 4-2|M9 9.5h.01|M15 9.5h.01'],
  ],
};

const sortPicker = new Dropdown($('mods-sort'), { className: 'sort-dropdown', align: 'right' });
const SORTS: SearchSort[] = ['relevance', 'downloads', 'follows', 'newest', 'updated'];

function effectiveSort(): SearchSort {
  return modsSort ?? ($<HTMLInputElement>('mods-search').value.trim() ? 'relevance' : 'downloads');
}

function renderModFilters(): void {
  sortPicker.setOptions(SORTS.map((value) => ({ value, label: t(`mods.sort.${value}` as I18nKey) })), effectiveSort());
  const chip = (id: string | null, path: string) => {
    const b = h(
      'button',
      { type: 'button', className: `cat-chip${modsCategory === id ? ' active' : ''}` },
      icon(path),
      t(`mods.cat.${id ?? 'all'}` as I18nKey),
    );
    b.addEventListener('click', () => {
      modsCategory = id;
      renderModFilters();
      void runSearch();
    });
    return b;
  };
  $('mods-categories').replaceChildren(
    chip(null, 'M4 4h7v7H4z|M13 4h7v7h-7z|M4 13h7v7H4z|M13 13h7v7h-7z'),
    ...CATEGORIES[modsType].map(([id, path]) => chip(id, path)),
  );
}
sortPicker.change((value) => {
  modsSort = value as SearchSort;
  void runSearch();
});
let searchOffset = 0;
let searchToken = 0;
let installed: InstalledItem[] = [];

const modsVersion = () => activeProfile()?.id ?? '';
const modsGameVersion = () => activeProfile()?.versionId ?? '';

function projectIcon(url: string | null, title = ''): HTMLElement {
  return url ? h('img', { src: url, alt: '', loading: 'lazy' }) : h('div', { className: 'icon-fallback', textContent: title.charAt(0).toUpperCase() });
}

function renderInstalled(): void {
  const list = $('mods-installed');
  const summary = $('mods-installed-summary');
  if (installed.length === 0) {
    summary.replaceChildren();
    list.replaceChildren(h('div', { className: 'empty', textContent: t('mods.nothingInstalled') }));
    return;
  }
  summary.replaceChildren(
    h('span', { className: 'count-pill', textContent: String(installed.length) }),
    h('span', { className: 'muted', textContent: t('mods.enabledCount', { enabled: installed.filter((i) => i.enabled).length, total: installed.length }) }),
  );
  const q = $<HTMLInputElement>('mods-installed-filter').value.trim().toLowerCase();
  const shown = q ? installed.filter((i) => i.title.toLowerCase().includes(q)) : installed;
  if (shown.length === 0) {
    list.replaceChildren(h('div', { className: 'empty', textContent: t('mods.noMatch') }));
    return;
  }
  list.replaceChildren(
    ...shown.map((item) => {
      const actions = h('div', { className: 'result-actions' });
      if (item.source !== 'ezclient') {
        const toggle = h('button', { className: 'icon-button', type: 'button', title: t(item.enabled ? 'mods.disable' : 'mods.enable') }, icon(ICON.power));
        toggle.addEventListener('click', async () => {
          await ez.toggleInstalled(modsVersion(), modsType, item.file);
          await refreshInstalled();
        });
        const remove = h('button', { className: 'icon-button danger', type: 'button', title: t('mods.delete') }, icon(ICON.trash));
        remove.addEventListener('click', async () => {
          await ez.removeInstalled(modsVersion(), modsType, item.file);
          await refreshInstalled();
        });
        actions.append(toggle, remove);
      }
      const tag =
        item.source === 'pack'
          ? h('span', { className: 'tag', textContent: t('mods.tagPack') })
          : item.source === 'ezclient'
            ? h('span', { className: 'tag brand', textContent: t('mods.tagEzclient') })
            : null;
      return h(
        'div',
        { className: `result${item.enabled ? '' : ' disabled'}`, title: item.file },
        item.source === 'ezclient' ? h('img', { src: 'assets/icon-64.png', alt: '' }) : projectIcon(item.iconUrl, item.title),
        h('div', { className: 'result-body' }, h('div', { className: 'result-title', textContent: item.title }), tag),
        actions,
      );
    }),
  );
}
$('mods-installed-filter').addEventListener('input', () => renderInstalled());

async function refreshInstalled(): Promise<void> {
  if (!modsVersion()) return;
  installed = await ez.installed(modsVersion(), modsType).catch(() => []);
  renderInstalled();
  document.querySelectorAll<HTMLButtonElement>('#mods-results [data-project]').forEach((b) => {
    const done = installed.some((i) => i.projectId === b.dataset.project);
    b.disabled = done;
    b.textContent = t(done ? 'mods.installed' : 'mods.install');
  });
}

function resultRow(hit: SearchHit): HTMLElement {
  const done = installed.some((i) => i.projectId === hit.projectId);
  const button = h('button', { className: 'primary-small', type: 'button', disabled: done, textContent: t(done ? 'mods.installed' : 'mods.install') });
  button.dataset.project = hit.projectId;
  button.addEventListener('click', async () => {
    button.disabled = true;
    button.textContent = t('mods.installing');
    try {
      await ez.install(modsVersion(), hit.projectId, modsType);
      toast(t('mods.installedToast', { name: hit.title }));
    } catch (e) {
      toast(errorText(e));
    }
    await refreshInstalled();
  });
  return h(
    'div',
    { className: 'result' },
    projectIcon(hit.iconUrl),
    h(
      'div',
      { className: 'result-body' },
      h('a', { href: `https://modrinth.com/project/${hit.slug}`, target: '_blank', textContent: hit.title, className: 'result-title' }),
      h('div', { className: 'result-desc', textContent: hit.description }),
      h('span', { className: 'tag', textContent: `${hit.author} · ${t('mods.downloads', { count: formatNumber(hit.downloads) })}` }),
    ),
    button,
  );
}

async function runSearch(append = false): Promise<void> {
  if (!modsVersion()) return;
  const token = ++searchToken;
  if (!append) searchOffset = 0;
  const results = $('mods-results');
  if (!append) results.replaceChildren(h('div', { className: 'empty', textContent: t('mods.searching') }));
  try {
    const res = await ez.search({
      query: $<HTMLInputElement>('mods-search').value.trim(),
      type: modsType,
      gameVersion: modsGameVersion(),
      offset: searchOffset,
      category: modsCategory,
      sort: effectiveSort(),
    });
    if (token !== searchToken) return;
    if (!append) results.replaceChildren();
    results.append(...res.hits.map(resultRow));
    if (!append && res.hits.length === 0) results.append(h('div', { className: 'empty', textContent: t('mods.noResults') }));
    searchOffset += res.hits.length;
    $('mods-more').hidden = searchOffset >= res.total;
  } catch (e) {
    if (token === searchToken) results.replaceChildren(h('div', { className: 'empty', textContent: errorText(e) }));
  }
}

// Shader laufen nur mit der Mod Iris – die gibt es erst ab 1.16.5
const IRIS_PROJECT_ID = 'YL57xq9U';
/** none = kein Hinweis, iris = Iris fehlt noch (Ein-Klick-Installation), unavailable = gibt es für diese Version nicht */
let shaderState: 'none' | 'iris' | 'unavailable' = 'none';

function renderShaderHint(): void {
  const el = $('shader-hint');
  el.hidden = modsType !== 'shader' || shaderState === 'none';
  // ohne Iris keine Suche – Suchfeld und Kategorien wären nutzlos
  $('page-mods').classList.toggle('no-shaders', modsType === 'shader' && shaderState === 'unavailable');
  if (shaderState === 'unavailable') {
    el.replaceChildren(t('mods.shaderUnavailable'));
    return;
  }
  const button = h('button', { type: 'button', className: 'primary-small', textContent: t('mods.installIris') });
  button.addEventListener('click', async () => {
    const version = modsVersion();
    button.disabled = true;
    button.textContent = t('mods.installing');
    try {
      await ez.install(version, IRIS_PROJECT_ID, 'mod');
      toast(t('mods.installedToast', { name: 'Iris' }));
    } catch (e) {
      toast(errorText(e));
    }
    await checkShaders();
  });
  el.replaceChildren(h('span', { textContent: t('mods.shaderHint') }), button);
}

/** Gehen Shader auf der gewählten Version – und ist Iris schon installiert? */
async function checkShaders(): Promise<boolean> {
  const version = modsVersion();
  const supported = await ez.shadersSupported(modsGameVersion()).catch(() => true);
  const mods = supported ? await ez.installed(version, 'mod').catch(() => []) : [];
  if (version !== modsVersion()) return supported;
  shaderState = !supported ? 'unavailable' : mods.some((m) => m.projectId === IRIS_PROJECT_ID) ? 'none' : 'iris';
  renderShaderHint();
  return supported;
}

let modsRefresh = 0;
async function refreshMods(): Promise<void> {
  const token = ++modsRefresh;
  shaderState = 'none';
  renderShaderHint();
  renderModFilters();
  await refreshInstalled();
  if (modsType === 'shader') {
    const supported = await checkShaders();
    if (token !== modsRefresh) return;
    if (!supported) {
      // ohne Iris keine Shader-Liste – die könnte man ja doch nicht benutzen
      searchToken++;
      $('mods-results').replaceChildren();
      $('mods-more').hidden = true;
      return;
    }
  }
  if (token === modsRefresh) await runSearch();
}

let searchTimer = 0;
$('mods-search').addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = window.setTimeout(() => {
    sortPicker.value = effectiveSort();
    void runSearch();
  }, 350);
});
$('mods-more').addEventListener('click', () => void runSearch(true));
document.querySelectorAll<HTMLElement>('#mods-tabs .tab').forEach((tab) =>
  tab.addEventListener('click', () => {
    modsType = tab.dataset.type as ProjectType;
    modsCategory = null;
    document.querySelectorAll('#mods-tabs .tab').forEach((x) => x.classList.toggle('active', x === tab));
    void refreshMods();
  }),
);
$('open-instance').addEventListener('click', () => ez.openFolder('instance', modsVersion()).catch((e) => toast(errorText(e))));
$('mods-import').addEventListener('click', async () => {
  const profileId = modsVersion();
  if (!profileId) return;
  try {
    const count = await ez.importMods(profileId, modsType);
    if (count > 0) {
      toast(t('mods.importedToast', { count }));
      await refreshInstalled();
    }
  } catch (e) {
    toast(errorText(e));
  }
});

// ---------- Cosmetics ----------
const SLOT_LABEL: Record<CosmeticSlot, I18nKey> = {
  cape: 'cosmetics.tabCape',
  hat: 'cosmetics.tabHat',
  face: 'cosmetics.tabFace',
  back: 'cosmetics.tabBack',
  wings: 'cosmetics.tabWings',
  pet: 'cosmetics.tabPet',
};

let cosmetics: CosmeticsState | null = null;
let nameMcCapes: NameMcCape[] = [];
let slotTab: CosmeticSlot = 'cape';
let preview: PlayerPreview | null = null;
let homePreview: PlayerPreview | null = null;
/** 3D-Vorschau im Skin-Bereich (zeigt gesuchte oder gespeicherte Skins). */
let skinPreview: PlayerPreview | null = null;
/** Skin, der in der Skin-Vorschau gezeigt wird; null = eigener Skin. */
let skinOverride: SkinInfo | null = null;
let skinVersion = 0;
const appliedSkin = new WeakMap<PlayerPreview, number>();
const models = new Map<string, Promise<ModelJson>>();
const thumbnails = new Map<string, string>();
let thumbQueue: Promise<void> = Promise.resolve();
const previewTokens = new WeakMap<PlayerPreview, Record<string, number>>();

function accountChanged(): void {
  skinVersion++;
  void refreshCosmetics();
}

function cosmeticName(c: Cosmetic): string {
  if (c.custom) return t('cosmetics.customCape');
  return c.names[lang] ?? c.names.en ?? c.id;
}

function findCosmetic(id: string | null): Cosmetic | undefined {
  return id ? cosmetics?.catalog.find((c) => c.id === id) : undefined;
}

function model(id: string): Promise<ModelJson> {
  let m = models.get(id);
  if (!m) {
    m = ez.cosmeticModel(id) as Promise<ModelJson>;
    models.set(id, m);
    m.catch(() => models.delete(id));
  }
  return m;
}

/** Zeigt ein Cosmetic auf einer 3D-Figur (oder entfernt es bei id = null). */
async function showOn(target: PlayerPreview | null, slot: CosmeticSlot, id: string | null): Promise<void> {
  if (target === preview && skinPreview) void showOn(skinPreview, slot, id);
  if (!target) return;
  const tokens = previewTokens.get(target) ?? {};
  previewTokens.set(target, tokens);
  const token = (tokens[slot] = (tokens[slot] ?? 0) + 1);
  const item = findCosmetic(id);
  try {
    if (slot === 'cape') {
      if (token === tokens[slot]) await target.setCape(item?.textureUrl ?? null);
    } else {
      const json = item?.modelUrl ? await model(item.id) : null;
      if (token === tokens[slot]) await target.setModel(slot, json, item?.textureUrl ?? null);
    }
  } catch {
    // Vorschau ist nicht kritisch
  }
}

/** Die Minecraft-Pelerine, die gerade aktiv ist (oder undefined). */
const activeOfficial = (): OfficialCape | undefined => official?.capes.find((c) => c.active);

/** Die Pelerin, die man im Spiel trägt: eine LOW-Pelerin oder die aktive Minecraft-Pelerin. */
function currentCapeUrl(): string | null {
  const id = cosmetics?.equipped.cape ?? null;
  if (id) return findCosmetic(id)?.textureUrl ?? null;
  return activeOfficial()?.textureUrl ?? null;
}

async function showCurrentCape(target: PlayerPreview | null): Promise<void> {
  if (target === preview && skinPreview) void showCurrentCape(skinPreview);
  if (!target) return;
  try {
    await target.setCape(currentCapeUrl());
  } catch {
    // Vorschau ist nicht kritisch
  }
}

async function syncPreview(target: PlayerPreview | null): Promise<void> {
  if (!target) return;
  if (appliedSkin.get(target) !== skinVersion) {
    appliedSkin.set(target, skinVersion);
    const skin = target === skinPreview && skinOverride ? skinOverride : await ez.skin().catch(() => ({ dataUrl: null, slim: false }));
    await target.setSkin(skin);
  }
  for (const slot of SLOTS) {
    if (slot === 'cape') void showCurrentCape(target);
    else void showOn(target, slot, cosmetics?.equipped[slot] ?? null);
  }
}

function thumbnail(c: Cosmetic, img: HTMLImageElement): void {
  if (c.thumbnailUrl) {
    img.src = c.thumbnailUrl;
    return;
  }
  const cached = thumbnails.get(c.id);
  if (cached) {
    img.src = cached;
    return;
  }
  // Kein Vorschaubild vom Server → selbst rendern (nacheinander, teilt sich einen WebGL-Kontext)
  thumbQueue = thumbQueue.then(async () => {
    try {
      const json = c.modelUrl ? await model(c.id) : null;
      const url = await renderThumbnail(c.type, c.textureUrl, json);
      thumbnails.set(c.id, url);
      img.src = url;
    } catch {
      // ohne Vorschaubild weiter
    }
  });
}

function renderCategoryTabs(): void {
  const tabs = $('cosmetic-tabs');
  tabs.replaceChildren(
    ...SLOTS.filter((slot) => slot === 'cape').map((slot) => {
      const count = cosmetics?.catalog.filter((c) => c.type === slot).length ?? 0;
      const b = h(
        'button',
        { type: 'button', className: `category${slot === slotTab ? ' active' : ''}` },
        icon(ICON[slot]),
        t(SLOT_LABEL[slot]),
        h('span', { className: 'count', textContent: String(count) }),
      );
      b.dataset.slot = slot;
      b.addEventListener('click', () => {
        slotTab = slot;
        preview?.face(BACK_SLOTS.includes(slot));
        renderCosmetics();
      });
      return b;
    }),
  );
}

function renderWearing(): void {
  const chips: HTMLElement[] = [];
  for (const slot of SLOTS) {
    const item = findCosmetic(cosmetics?.equipped[slot] ?? null);
    if (item) chips.push(h('span', { className: 'chip', textContent: cosmeticName(item) }));
    else if (slot === 'cape' && activeOfficial()) chips.push(h('span', { className: 'chip', textContent: activeOfficial()?.alias ?? '' }));
  }
  $('wearing').replaceChildren(...chips);
}

/** Karte "Rastgele pelerin": bei jedem Spielstart wird eine neue aus allen eigenen Pelerinen gezogen. */
function randomCard(): HTMLElement {
  const el = h(
    'button',
    { type: 'button', className: `cosmetic-card random${settings.randomCape ? ' equipped' : ''}` },
    h('div', { className: 'thumb' }, h('div', { className: 'upload-plus' }, icon(ICON.shuffle))),
    h('span', { className: 'cosmetic-name', textContent: t('cosmetics.random') }),
    h('span', { className: 'rarity', textContent: t('cosmetics.randomHint') }),
  );
  el.addEventListener('click', async () => {
    if (!(await ensureCosmeticMod())) return;
    try {
      cosmetics = await ez.randomCape();
      settings = await ez.getSettings();
      official = await ez.officialCapes().catch(() => null);
      renderCosmetics();
      void showCurrentCape(preview);
      void showCurrentCape(homePreview);
      toast(t('cosmetics.randomOn'));
    } catch (e) {
      showError($('cosmetics-error'), e);
    }
  });
  return el;
}

/** Karte einer Minecraft-Pelerine; das Bild holt der Hauptprozess (der Launcher lädt keine fremden Adressen). */
function officialCard(c: OfficialCape): HTMLElement {
  const thumb = h('div', { className: 'thumb' }, c.textureUrl ? h('img', { alt: '', src: c.textureUrl }) : h('div', { className: 'none' }));
  const selected = c.active && !settings.randomCape && !cosmetics?.equipped.cape;
  const el = h(
    'button',
    { type: 'button', className: `cosmetic-card minecraft${selected ? ' equipped' : ''}` },
    thumb,
    h('span', { className: 'cosmetic-name', textContent: c.alias }),
    h('span', { className: 'rarity', textContent: t('cosmetics.officialTag') }),
  );
  el.addEventListener('click', () => void applyCape({ kind: 'official', id: c.id }, c.alias));
  return el;
}

/** NameMC'de oyuncu profiline kaydedilmiş pelerin: görsel ve kaynak sayfası gösterilir. */
function nameMcCapeCard(c: NameMcCape): HTMLElement {
  const thumb = h('div', { className: 'thumb' }, h('img', { alt: c.name, src: c.textureUrl, loading: 'lazy' }));
  const el = h('button', { type: 'button', className: 'cosmetic-card namemc-cape', title: 'NameMC profilinde görüntüle' },
    thumb,
    h('span', { className: 'cosmetic-name', textContent: c.name }),
    h('span', { className: 'rarity', textContent: 'NameMC' }),
  );
  el.addEventListener('click', () => void ez.openExternal(c.pageUrl));
  return el;
}

/** Eine Pelerin wählen (LOW-Pelerin, Minecraft-Pelerin oder keine) und alle Anzeigen aktualisieren. */
async function applyCape(choice: CapeChoice, name: string): Promise<void> {
  if (choice.kind !== 'none' && !(await ensureCosmeticMod())) return;
  try {
    cosmetics = await ez.chooseCape(choice);
    settings = await ez.getSettings();
    official = await ez.officialCapes().catch(() => null);
    nameMcCapes = await ez.nameMcCapes().catch(() => []);
    renderCosmetics();
    void showCurrentCape(preview);
    void showCurrentCape(homePreview);
    toast(choice.kind === 'none' ? t('cosmetics.removed') : t('cosmetics.equipped', { name }));
  } catch (e) {
    showError($('cosmetics-error'), e);
  }
}

/**
 * Kozmetik zeigt das Spiel nur mit der LOW-CLIENT-Mod im Spielordner des aktiven Profils. Fehlt sie, wird
 * gefragt; bei „Ja“ beendet der Launcher ein laufendes Spiel dieses Profils und installiert die Mod.
 */
async function ensureCosmeticMod(): Promise<boolean> {
  const profile = activeProfile();
  if (!profile) return true;
  try {
    const status = await ez.cosmeticModStatus(profile.id);
    if (!status.supported) {
      showError($('cosmetics-error'), new Error(t('cosmetics.modUnsupported', { version: status.versionId })));
      return false;
    }
    if (status.installed) return true;
    const ok = await askConfirm(
      t('cosmetics.modTitle'),
      t(status.running ? 'cosmetics.modTextRunning' : 'cosmetics.modText', { name: status.profileName }),
      t('cosmetics.modOk'),
    );
    if (!ok) return false;
    await ez.prepareCosmeticMod(profile.id);
    toast(t('cosmetics.modReady'));
    return true;
  } catch (e) {
    showError($('cosmetics-error'), e);
    return false;
  }
}

function renderCosmetics(): void {
  if (!cosmetics) return;
  const state = cosmetics;
  renderCategoryTabs();
  showError($('cosmetics-error'), state.error ?? official?.error ?? null);
  renderWearing();
  const query = $<HTMLInputElement>('cosmetic-search').value.trim().toLowerCase();
  const equippedId = state.equipped[slotTab];
  const card = (item: Cosmetic | null) => {
    const id = item?.id ?? null;
    const thumb = h('div', { className: 'thumb' });
    if (item) {
      const img = h('img', { alt: '', loading: 'lazy' });
      thumb.append(img);
      thumbnail(item, img);
    } else {
      thumb.append(h('div', { className: 'none' }));
    }
    const rarityLabel = item?.custom ? t('cosmetics.custom') : item?.id.startsWith('low_gift_') ? t('cosmetics.giftTag') : item ? t(`rarity.${item.rarity}` as I18nKey) : null;
    const el = h(
      'button',
      {
        type: 'button',
        className: `cosmetic-card ${item?.custom ? 'custom' : (item?.rarity ?? '')}${equippedId === id && !(slotTab === 'cape' && settings.randomCape) ? ' equipped' : ''}`,
      },
      thumb,
      h('span', { className: 'cosmetic-name', textContent: item ? cosmeticName(item) : t('cosmetics.none') }),
      rarityLabel ? h('span', { className: 'rarity', textContent: rarityLabel }) : null,
      item?.custom ? customCapeActions() : null,
    );
    const slot = slotTab;
    el.addEventListener('mouseenter', () => void showOn(preview, slot, id));
    el.addEventListener('mouseleave', () => {
      if (slot === 'cape') void showCurrentCape(preview);
      else void showOn(preview, slot, cosmetics?.equipped[slot] ?? null);
    });
    el.addEventListener('click', async () => {
      if (slot === 'cape') {
        await applyCape(id ? { kind: 'client', id } : { kind: 'none' }, item ? cosmeticName(item) : t('cosmetics.none'));
        return;
      }
      try {
        if (!(await ensureCosmeticMod())) return;
        cosmetics = await ez.equip(slot, id);
        renderCosmetics();
        void showOn(preview, slot, id);
        void showOn(homePreview, slot, id);
        toast(item ? t('cosmetics.equipped', { name: cosmeticName(item) }) : t('cosmetics.removed'));
      } catch (e) {
        showError($('cosmetics-error'), e);
      }
    });
    return el;
  };
  const rarityOrder = { legendary: 0, epic: 1, rare: 2, common: 3 };
  const items = state.catalog
    .filter((c) => c.type === slotTab)
    .filter((c) => !query || cosmeticName(c).toLowerCase().includes(query))
    .sort((a, b) => rarityOrder[a.rarity] - rarityOrder[b.rarity]);
  const upload = slotTab === 'cape' && !query ? [uploadCard()] : [];
  // Pelerinen: Keine, Rastgele, eigener Upload, Minecraft-Pelerinen, dann die LOW-Pelerinen
  const extras = slotTab === 'cape' && !query ? [randomCard(), ...(official?.capes ?? []).map(officialCard), ...nameMcCapes.map(nameMcCapeCard)] : [];
  const visibleCards = state.catalog.length
    ? [card(null), ...(state.online ? extras : []), ...(slotTab === 'cape' && !query ? upload : []), ...items.map(card)]
    : (slotTab === 'cape' && !query ? nameMcCapes.map(nameMcCapeCard) : []);
  $('cosmetic-grid').replaceChildren(...visibleCards);
}

/** Karte "Cape hochladen" – öffnet den Cape-Editor. */
function uploadCard(): HTMLElement {
  const el = h(
    'button',
    { type: 'button', className: 'cosmetic-card upload' },
    h('div', { className: 'thumb' }, h('div', { className: 'upload-plus' }, icon(ICON.plus))),
    h('span', { className: 'cosmetic-name', textContent: t('cosmetics.upload') }),
    h('span', { className: 'rarity', textContent: t('cosmetics.uploadHint') }),
  );
  el.addEventListener('click', () => void pickCapeImage());
  return el;
}

/** Bearbeiten/Löschen-Knöpfe auf der Karte des eigenen Capes (Löschen braucht einen zweiten Klick). */
function customCapeActions(): HTMLElement {
  const edit = h('span', { className: 'icon-button', title: t('cosmetics.editCape'), role: 'button' }, icon(ICON.edit));
  const remove = h('span', { className: 'icon-button danger', title: t('cosmetics.deleteCape'), role: 'button' }, icon(ICON.trash));
  edit.addEventListener('click', (e) => {
    e.stopPropagation();
    void pickCapeImage();
  });
  let armed = 0;
  remove.addEventListener('click', async (e) => {
    e.stopPropagation();
    if (!armed) {
      remove.classList.add('confirm');
      remove.title = t('cosmetics.deleteConfirm');
      toast(t('cosmetics.deleteConfirm'));
      armed = window.setTimeout(() => {
        armed = 0;
        remove.classList.remove('confirm');
        remove.title = t('cosmetics.deleteCape');
      }, 3000);
      return;
    }
    clearTimeout(armed);
    try {
      cosmetics = await ez.removeCustomCape();
      renderCosmetics();
      void showCurrentCape(preview);
      void showCurrentCape(homePreview);
      toast(t('cosmetics.capeDeleted'));
    } catch (err) {
      showError($('cosmetics-error'), err);
    }
  });
  return h('div', { className: 'card-actions' }, edit, remove);
}

// ---------- Eigenes Cape: Editor ----------
const CAPE_COLORS = ['#0b0f19', '#f4f6fb', '#e11d48', '#f97316', '#facc15', '#22c55e', '#2e9bff', '#8b5cf6', '#ec4899'];
let capeImage: HTMLImageElement | null = null;
let capeOptions: CapeOptions = { fit: 'fill', background: null, inside: 'image', template: false };
let capePreview: PlayerPreview | null = null;
let capeRender = 0;

async function pickCapeImage(): Promise<void> {
  // ohne (passenden) Account erst gar nicht den Editor öffnen
  if (cosmetics?.error) {
    toast(cosmetics.error);
    return;
  }
  let dataUrl: string | null;
  try {
    dataUrl = await ez.pickImage();
  } catch (e) {
    toast(errorText(e));
    return;
  }
  if (!dataUrl) return;
  const image = new Image();
  image.src = dataUrl;
  try {
    await image.decode();
  } catch {
    toast(t('cosmetics.imageError'));
    return;
  }
  capeImage = image;
  capeOptions = {
    ...capeOptions,
    background: null,
    template: looksLikeTemplate(image),
    fit: hasTransparency(image) ? 'contain' : 'fill',
  };
  $<HTMLImageElement>('cape-source').src = dataUrl;
  showError($('cape-error'), null);
  $('cape-modal').hidden = false;
  if (!capePreview) {
    capePreview = new PlayerPreview($<HTMLCanvasElement>('cape-canvas'), { distance: 74, lookAt: 15, yaw: Math.PI - 0.5 });
    await capePreview.setSkin(await ez.skin().catch(() => ({ dataUrl: null, slim: false })));
  }
  capePreview.face(true);
  renderCapeEditor();
}

function renderCapeEditor(): void {
  if (!capeImage) return;
  const image = capeImage;
  $('cape-template-row').hidden = !canUseAsTemplate(image);
  $<HTMLInputElement>('cape-template').checked = capeOptions.template;
  $('cape-options').classList.toggle('disabled', capeOptions.template);
  for (const [id, value] of [['cape-fit', capeOptions.fit], ['cape-inside', capeOptions.inside]] as const) {
    $(id).querySelectorAll<HTMLElement>('button').forEach((b) => b.classList.toggle('active', b.dataset.value === value));
  }
  // Farbfelder: Auto (aus dem Bild), feste Farben, eigene Farbe
  const auto = averageColor(image);
  const swatch = (color: string | null, label?: string) => {
    const b = h('button', {
      type: 'button',
      className: `swatch${color === null ? ' auto' : ''}${capeOptions.background === color ? ' active' : ''}`,
      title: label ?? color ?? '',
      textContent: label ?? '',
    });
    b.style.background = color ?? auto;
    b.addEventListener('click', () => {
      capeOptions.background = color;
      renderCapeEditor();
    });
    return b;
  };
  const custom = h('input', { type: 'color', value: capeOptions.background ?? auto });
  custom.addEventListener('input', () => {
    capeOptions.background = custom.value;
    void updateCapePreview();
  });
  custom.addEventListener('change', () => renderCapeEditor());
  const picker = h('label', { className: `swatch swatch-picker${capeOptions.background && !CAPE_COLORS.includes(capeOptions.background) ? ' active' : ''}` }, custom);
  $('cape-colors').replaceChildren(swatch(null, t('cosmetics.auto')), ...CAPE_COLORS.map((c) => swatch(c)), picker);
  void updateCapePreview();
}

async function updateCapePreview(): Promise<void> {
  if (!capeImage || !capePreview) return;
  const token = ++capeRender;
  const url = buildCapeTexture(capeImage, capeOptions).toDataURL('image/png');
  if (token === capeRender) await capePreview.setCape(url);
}

function closeCapeEditor(): void {
  $('cape-modal').hidden = true;
  capeImage = null;
}

for (const [id, key] of [['cape-fit', 'fit'], ['cape-inside', 'inside']] as const) {
  $(id).querySelectorAll<HTMLElement>('button').forEach((b) =>
    b.addEventListener('click', () => {
      capeOptions = { ...capeOptions, [key]: b.dataset.value };
      renderCapeEditor();
    }),
  );
}
$<HTMLInputElement>('cape-template').addEventListener('change', (e) => {
  capeOptions.template = (e.target as HTMLInputElement).checked;
  renderCapeEditor();
});
$('cape-other').addEventListener('click', () => void pickCapeImage());
$('cape-close').addEventListener('click', closeCapeEditor);
$('cape-cancel').addEventListener('click', closeCapeEditor);
$('cape-modal').addEventListener('click', (e) => {
  if (e.target === $('cape-modal')) closeCapeEditor();
});
$('cape-save').addEventListener('click', async () => {
  if (!capeImage) return;
  if (!(await ensureCosmeticMod())) return;
  const button = $<HTMLButtonElement>('cape-save');
  button.disabled = true;
  button.textContent = t('cosmetics.saving');
  try {
    cosmetics = await ez.uploadCape(await canvasToPng(buildCapeTexture(capeImage, capeOptions)));
    closeCapeEditor();
    slotTab = 'cape';
    renderCosmetics();
    void showCurrentCape(preview);
    void showCurrentCape(homePreview);
    homePreview?.face(true);
    toast(t('cosmetics.capeSaved'));
  } catch (e) {
    showError($('cape-error'), e);
  } finally {
    button.disabled = false;
    button.textContent = t('cosmetics.saveCape');
  }
});

$('cosmetic-search').addEventListener('input', () => renderCosmetics());

async function refreshCosmetics(): Promise<void> {
  // Im Wartungsmodus keine Kosmetik-Abfragen – die Skin-Vorschau wird trotzdem aktualisiert.
  if (!COSMETICS_MAINTENANCE) {
    cosmetics = await ez.cosmetics();
    official = await ez.officialCapes().catch(() => null);
    nameMcCapes = await ez.nameMcCapes().catch(() => []);
    renderCosmetics();
  }
  void syncPreview(homePreview);
  if (preview) void syncPreview(preview);
  if (skinPreview) void syncPreview(skinPreview);
}

/** Wartungsmodus: Hinweis statt Kosmetik-Menü, Rozette im Menü, keine Abfragen an den Kosmetik-Server. */
function applyCosmeticsMaintenance(): void {
  $('cosmetics-maintenance').hidden = !COSMETICS_MAINTENANCE;
  document.querySelector<HTMLElement>('#page-cosmetics .cosmetics-layout')!.hidden = COSMETICS_MAINTENANCE;
}
applyCosmeticsMaintenance();

function setAppearanceTab(tab: 'skins' | 'capes'): void {
  const skins = tab === 'skins';
  $('skin-library').hidden = !skins;
  $('page-cosmetics').querySelector<HTMLElement>('.cosmetics-layout')!.hidden = skins;
  $('appearance-skins-tab').classList.toggle('active', skins);
  $('appearance-capes-tab').classList.toggle('active', !skins);
  $('appearance-skins-tab').setAttribute('aria-selected', String(skins));
  $('appearance-capes-tab').setAttribute('aria-selected', String(!skins));
  if (!skins) {
    slotTab = 'cape';
    renderCosmetics();
    void refreshCosmetics();
  }
}
$('appearance-skins-tab').addEventListener('click', () => setAppearanceTab('skins'));
$('appearance-capes-tab').addEventListener('click', () => setAppearanceTab('capes'));

async function openCosmetics(): Promise<void> {
  setAppearanceTab('skins');
  await renderSkinLibrary();
}

// ---------- Einstellungen ----------
const behaviorPicker = new Dropdown($('settings-behavior'), { align: 'right' });
behaviorPicker.change(async (value) => (settings = await ez.saveSettings({ launcherBehavior: value as Settings['launcherBehavior'] })));

async function initSettings(): Promise<void> {
  const totalMb = await ez.systemMemoryMb();
  const memory = $<HTMLInputElement>('memory');
  memory.max = String(Math.max(2048, Math.floor((totalMb - 1024) / 512) * 512));
  // Gespeicherter Wert außerhalb des Reglers (z. B. nach RAM-Wechsel): korrigieren statt still anzuzeigen
  const memMin = Number(memory.min) || 1024;
  const clamped = Math.min(Number(memory.max), Math.max(memMin, settings.memoryMb));
  if (clamped !== settings.memoryMb) settings = await ez.saveSettings({ memoryMb: clamped });
  memory.value = String(settings.memoryMb);
  const showMemory = () => ($('memory-value').textContent = `${(Number(memory.value) / 1024).toFixed(1)} GB`);
  showMemory();
  memory.addEventListener('input', showMemory);
  memory.addEventListener('change', async () => (settings = await ez.saveSettings({ memoryMb: Number(memory.value) })));

  const api = $<HTMLInputElement>('api-url');
  api.value = settings.apiUrl;
  api.placeholder = (await ez.appInfo()).defaultApiUrl || 'https://api.<name>.workers.dev';
  api.addEventListener('change', async () => {
    let value = api.value.trim().replace(/\/+$/, '');
    // Ohne http(s):// fehlte bisher jede Verbindung – Adresse ergänzen und prüfen
    if (value && !/^https?:\/\//i.test(value)) value = `${/^(localhost|127\.|192\.168\.)/i.test(value) ? 'http' : 'https'}://${value}`;
    if (value) {
      try {
        new URL(value);
      } catch {
        api.value = settings.apiUrl;
        return toast(t('settings.apiInvalid'));
      }
    }
    api.value = value;
    settings = await ez.saveSettings({ apiUrl: value });
    thumbnails.clear();
    models.clear();
    void refreshCosmetics();
  });

  const fpsBoost = $<HTMLInputElement>('fps-boost');
  fpsBoost.checked = settings.fpsBoost;
  fpsBoost.addEventListener('change', async () => {
    settings = await ez.saveSettings({ fpsBoost: fpsBoost.checked });
    toast(t(fpsBoost.checked ? 'settings.fpsBoostOn' : 'settings.fpsBoostOff'));
  });
  const fpsPreset = $<HTMLSelectElement>('fps-preset');
  fpsPreset.value = settings.fpsPreset ?? 'competitive';
  fpsPreset.addEventListener('change', async () => {
    settings = await ez.saveSettings({ fpsPreset: fpsPreset.value as Settings['fpsPreset'] });
    toast(t('settings.fpsPresetSaved'));
  });
  const showPlaytime = $<HTMLInputElement>('show-playtime');
  showPlaytime.checked = settings.showPlaytime;
  showPlaytime.addEventListener('change', async () => {
    settings = await ez.saveSettings({ showPlaytime: showPlaytime.checked });
  });
  const autoUpdate = $<HTMLInputElement>('auto-update');
  autoUpdate.checked = settings.autoUpdate;
  autoUpdate.addEventListener('change', async () => (settings = await ez.saveSettings({ autoUpdate: autoUpdate.checked })));
  const perfToggle = $<HTMLInputElement>('perf-widget-toggle');
  perfToggle.checked = settings.perfWidget;
  perfToggle.addEventListener('change', async () => {
    settings = await ez.saveSettings({ perfWidget: perfToggle.checked });
    applyPerfWidget();
  });
  applyPerfWidget();
  $('open-data').addEventListener('click', () => ez.openFolder('data'));
  $('pc-scan').addEventListener('click', () => void runPcScan());
}

// ---------- Başka launcher'dan aktar ----------
let importSource: LauncherSource | null = null;

const IMPORT_PARTS: { key: ImportWhat; label: I18nKey; count: (s: LauncherSource) => number }[] = [
  { key: 'saves', label: 'import.saves', count: (s) => s.saves },
  { key: 'mods', label: 'import.mods', count: (s) => s.mods },
  { key: 'configs', label: 'import.configs', count: (s) => s.configs },
  { key: 'options', label: 'import.options', count: (s) => (s.options ? 1 : 0) },
  { key: 'servers', label: 'import.servers', count: (s) => (s.servers ? 1 : 0) },
  { key: 'resourcepacks', label: 'import.resourcepacks', count: (s) => s.resourcepacks },
  { key: 'shaders', label: 'import.shaders', count: (s) => s.shaders },
  { key: 'screenshots', label: 'import.screenshots', count: (s) => s.screenshots },
];

function selectImportSource(src: LauncherSource): void {
  importSource = src;
  $('import-result').textContent = '';
  const box = $('import-checks');
  box.replaceChildren(
    ...IMPORT_PARTS.filter((part) => part.count(src) > 0).map((part) => {
      const check = h('input', { type: 'checkbox', checked: part.key !== 'saves' });
      check.dataset.what = part.key;
      const n = part.count(src);
      return h('label', { className: 'import-check' }, check, h('span', { textContent: part.key === 'options' || part.key === 'servers' ? t(part.label) : `${t(part.label)} (${n})` }));
    }),
  );
  $('import-what').hidden = false;
  $<HTMLButtonElement>('import-run').disabled = false;
  document.querySelectorAll('#import-sources .import-source').forEach((el) => el.classList.toggle('active', (el as HTMLElement).dataset.dir === src.dir));
}

function renderImportSources(list: LauncherSource[]): void {
  const box = $('import-sources');
  if (!list.length) {
    box.replaceChildren(h('p', { className: 'muted', textContent: t('import.none') }));
    return;
  }
  box.replaceChildren(
    ...list.map((src) => {
      const btn = h(
        'button',
        { type: 'button', className: 'import-source' },
        h('strong', { textContent: src.name }),
        h('span', { className: 'muted', textContent: `${src.mods} mod · ${src.resourcepacks} pack · ${src.saves} dünya · ${src.configs} config · ${src.screenshots} ekran görüntüsü` }),
      );
      btn.dataset.dir = src.dir;
      btn.addEventListener('click', () => selectImportSource(src));
      return btn;
    }),
  );
}

async function openImport(): Promise<void> {
  const profile = activeProfile();
  if (!profile) return toast(t('pc.noProfile'));
  const targetPicker = $<HTMLSelectElement>('import-target-profile');
  targetPicker.replaceChildren(...profilesCache.profiles.map((p) => {
    const option = document.createElement('option');
    option.value = p.id;
    option.textContent = `${p.name} · ${p.versionId}`;
    option.selected = p.id === profile.id;
    return option;
  }));
  $('import-target').textContent = 'Seçilen LOW CLIENT profiline aktarılacak.';
  importSource = null;
  $('import-what').hidden = true;
  $('import-result').textContent = '';
  $<HTMLButtonElement>('import-run').disabled = true;
  $('import-sources').replaceChildren(h('p', { className: 'muted', textContent: t('import.searching') }));
  $('import-modal').hidden = false;
  try {
    renderImportSources(await ez.importSources());
  } catch (e) {
    $('import-sources').replaceChildren(h('p', { className: 'error', textContent: errorText(e) }));
  }
}

$('import-open').addEventListener('click', () => void openImport());
$('import-close').addEventListener('click', () => ($('import-modal').hidden = true));
$('import-modal').addEventListener('click', (e) => {
  if (e.target === $('import-modal')) $('import-modal').hidden = true;
});
$('import-pick').addEventListener('click', async () => {
  try {
    const src = await ez.importPickFolder();
    if (!src) return void ($('import-result').textContent = t('import.nothingFound'));
    const row = h('button', { type: 'button', className: 'import-source' }, h('strong', { textContent: src.dir }));
    row.dataset.dir = src.dir;
    row.addEventListener('click', () => selectImportSource(src));
    $('import-sources').append(row);
    selectImportSource(src);
  } catch (e) {
    toast(errorText(e));
  }
});
$('import-run').addEventListener('click', async () => {
  const profile = profilesCache.profiles.find(p => p.id === $<HTMLSelectElement>('import-target-profile').value);
  if (!profile || !importSource) return;
  const what = [...document.querySelectorAll<HTMLInputElement>('#import-checks input:checked')].map((el) => el.dataset.what as ImportWhat);
  if (!what.length) return toast(t('import.nothingSelected'));
  const button = $<HTMLButtonElement>('import-run');
  button.disabled = true;
  button.textContent = t('import.running');
  try {
    const r = await ez.importRun(profile.id, importSource.dir, what);
    const parts: string[] = [];
    if (r.options) parts.push(t('import.options'));
    if (r.servers) parts.push(t('import.servers'));
    if (r.mods) parts.push(`${t('import.mods')} ${r.mods}`);
    if (r.resourcepacks) parts.push(`${t('import.resourcepacks')} ${r.resourcepacks}`);
    if (r.shaders) parts.push(`${t('import.shaders')} ${r.shaders}`);
    if (r.saves) parts.push(`${t('import.saves')} ${r.saves}`);
    if (r.configs) parts.push(`${t('import.configs')} ${r.configs}`);
    if (r.screenshots) parts.push(`${t('import.screenshots')} ${r.screenshots}`);
    if (r.conflicts.length) parts.push(`Çakışma: ${r.conflicts.length} dosya atlandı (mevcut veriler korundu).`);
    let text = parts.length ? t('import.done', { items: parts.join(', ') }) : t('import.nothingNew');
    if (r.modsSkipped) text += ` ${t('import.skipped', { count: r.modsSkipped })}`;
    $('import-result').textContent = text;
    toast(text);
    await refreshInstalled().catch(() => undefined);
  } catch (e) {
    $('import-result').textContent = errorText(e);
  } finally {
    button.textContent = t('import.run');
    button.disabled = false;
  }
});

// ---------- PC taraması ----------
async function runPcScan(): Promise<void> {
  const button = $<HTMLButtonElement>('pc-scan');
  const result = $('pc-result');
  const profileId = modsVersion();
  if (!profileId) return toast(t('pc.noProfile'));
  button.disabled = true;
  button.textContent = t('pc.scanning');
  try {
    const scan = await ez.scanPc(profileId);
    const gb = (mb: number) => (mb / 1024).toFixed(1);
    const apply = h('button', { type: 'button', className: 'secondary', textContent: t('pc.apply') });
    apply.addEventListener('click', async () => {
      settings = await ez.saveSettings({ memoryMb: scan.recommendedMemoryMb });
      const memory = $<HTMLInputElement>('memory');
      memory.value = String(settings.memoryMb);
      $('memory-value').textContent = `${gb(settings.memoryMb)} GB`;
      apply.disabled = true;
    });
    const rows = scan.mods.map((mod) => {
      const add = h('button', { type: 'button', className: 'primary-small', disabled: mod.installed, textContent: t(mod.installed ? 'mods.installed' : 'mods.install') });
      add.addEventListener('click', async () => {
        add.disabled = true;
        add.textContent = t('mods.installing');
        try {
          await ez.install(profileId, mod.projectId, 'mod');
          add.textContent = t('mods.installed');
          toast(t('mods.installedToast', { name: mod.title }));
        } catch (e) {
          add.disabled = false;
          add.textContent = t('mods.install');
          toast(errorText(e));
        }
      });
      return h('div', { className: 'pc-row' }, h('span', { textContent: mod.title }), add);
    });
    result.replaceChildren(
      h('p', { className: 'muted', textContent: `${scan.cpu} (${scan.threads}) | ${gb(scan.memoryMb)} GB RAM | ${scan.gpu}` }),
      h('p', { textContent: t(`pc.tier.${scan.tier}` as I18nKey) }),
      h('div', { className: 'pc-row' }, h('span', { textContent: t('pc.memory', { gb: gb(scan.recommendedMemoryMb) }) }), apply),
      ...(scan.supported ? rows : [h('p', { className: 'muted', textContent: t('pc.unsupported') })]),
    );
    result.hidden = false;
  } catch (e) {
    toast(errorText(e));
  } finally {
    button.disabled = false;
    button.textContent = t('pc.scan');
  }
}

// ---------- Start ----------
/** Versionsliste laden; ohne Internet (und ohne gemerkte Liste) alle 15 Sekunden neu versuchen. */
async function loadVersions(retry = false): Promise<void> {
  try {
    versions = await ez.getVersions();
    await loadProfiles();
    if (!retry) return;
    showError($('play-error'), null);
    renderProfilePicker();
    if (currentPage === 'mods') void refreshMods();
  } catch (e) {
    showError($('play-error'), t('home.versionsError', { error: errorText(e) }));
    setTimeout(() => void loadVersions(true), 15_000);
  }
}

function hideSplash(): void {
  $('splash').classList.add('done');
  moveIndicator();
}

async function init(): Promise<void> {
  // Sicherheitsnetz: Startbildschirm darf nie hängen bleiben (langsames Netz, Fehler beim Start)
  setTimeout(hideSplash, 4000);
  const started = performance.now();
  const info = await ez.appInfo();
  $('app-version').textContent = `LOW CLIENT ${info.version}${info.dev ? ' · Dev' : ''}`;
  $('data-dir').textContent = info.dataDir;

  [settings, accounts, game] = await Promise.all([ez.getSettings(), ez.accounts(), ez.gameState()]);
  lang = settings.language;
  await initSettings();
  void loadPanorama();

  applyI18n();
  await loadVersions();
  applyI18n();

  homePreview = new PlayerPreview($<HTMLCanvasElement>('home-canvas'), { distance: 92, lookAt: 17, yaw: -0.45 });
  skinPreview = new PlayerPreview($<HTMLCanvasElement>('skin-canvas'), { distance: 92, lookAt: 17, yaw: -0.45 });
  void refreshCosmetics();
  void loadServers();

  // Startbildschirm kurz zeigen, dann sanft ausblenden
  const wait = Math.max(0, 900 - (performance.now() - started));
  setTimeout(hideSplash, wait);
}

init().catch((e) => {
  console.error('[LOW CLIENT] init', e);
  hideSplash();
});

// ---------- Haberler ----------
/** Text in der eingestellten Sprache, sonst Englisch. */
function pickText(m: Partial<Record<Lang, string>> | undefined): string {
  return m?.[settings.language] ?? m?.en ?? '';
}

/** Vergleicht Versionsnummern wie „0.3.26“ (größere Zahl = neuer). */
function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

/** Alle LOW-CLIENT-Versionen, neueste zuerst. Jede Version bekommt ihre Neuigkeit, falls vorhanden. */
async function renderNewsPage(): Promise<void> {
  const list = $('news-list');
  list.replaceChildren(h('p', { className: 'muted', textContent: t('news.loading') }));
  const [items, releaseList] = await Promise.all([
    ez.news().catch((): NewsItem[] => []),
    ez.releases().catch((): ReleaseInfo[] => []),
  ]);
  const notes = new Map(items.filter((i) => i.version).map((i) => [i.version!, i]));
  const dates = new Map(releaseList.map((r) => [r.version, r.date]));
  const versions = [...new Set([...notes.keys(), ...dates.keys()])].sort((a, b) => compareVersions(b, a));
  if (!versions.length) {
    list.replaceChildren(h('p', { className: 'muted', textContent: t('news.empty') }));
    return;
  }
  renderNewsFeatured(notes.get(versions[0]) ?? null, versions[0], dates.get(versions[0]));
  list.replaceChildren(
    ...versions.map((v) => {
      const note = notes.get(v);
      const added = note ? pickList(note.added) : [];
      // Bilder: immer das LOW-CLIENT-Logo
      const body: (HTMLElement | null)[] = [
        h(
          'div',
          { className: 'news-meta' },
          h('span', { className: 'tag brand', textContent: `v${v}` }),
          h('span', { className: 'muted', textContent: note?.date ?? dates.get(v) ?? '' }),
        ),
        h('h3', { textContent: note ? pickText(note.title) : `LOW CLIENT ${v}` }),
      ];
      if (added.length) {
        body.push(addedList(added));
      } else {
        body.push(h('p', { className: 'muted', textContent: note ? pickText(note.text) : t('news.noNotes') }));
      }
      return h(
        'article',
        { className: 'glass news-card' },
        h('img', { className: 'news-image news-logo', src: 'assets/icon.png', alt: 'LOW CLIENT' }),
        h('div', { className: 'news-body' }, ...body),
      );
    }),
  );
}

function pickList(m: Partial<Record<Lang, string[]>> | undefined): string[] {
  return m?.[settings.language] ?? m?.en ?? [];
}

/** „Eklenenler“ – Liste der neu hinzugefügten Dinge. */
function addedList(items: string[]): HTMLElement {
  return h(
    'div',
    { className: 'news-added' },
    h('h4', { textContent: t('news.added') }),
    h('ul', {}, ...items.map((text) => h('li', { textContent: text }))),
  );
}

/** Der freie Platz neben dem LOW-CLIENT-Logo: die neueste Neuigkeit. */
function renderNewsFeatured(note: NewsItem | null, version: string, date: string | undefined): void {
  const box = $('news-featured');
  if (!note) {
    box.hidden = true;
    return;
  }
  const added = pickList(note.added).slice(0, 4);
  box.hidden = false;
  box.replaceChildren(
    h('span', { className: 'tag brand', textContent: t('news.latest') }),
    h('h3', { textContent: pickText(note.title) }),
    h('span', { className: 'muted', textContent: `v${version} · ${note.date ?? date ?? ''}` }),
    added.length ? addedList(added) : h('p', { className: 'muted', textContent: pickText(note.text) }),
  );
}

// ---------- Spielzeit-Statistik (im Konto-Fenster) ----------
const WEEKDAY_KEYS = ['stats.wd0', 'stats.wd1', 'stats.wd2', 'stats.wd3', 'stats.wd4', 'stats.wd5', 'stats.wd6'] as const;
/** Montag zuerst */
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

function hoursText(ms: number): string {
  return `${(ms / 3_600_000).toFixed(1)} ${t('stats.hours')}`;
}

async function renderStats(): Promise<void> {
  const box = $('player-stats');
  box.hidden = !settings.showPlaytime;
  if (box.hidden) return;
  box.replaceChildren(h('p', { className: 'muted', textContent: t('stats.loading') }));
  const s = await ez.stats().catch(() => null);
  if (!s || !s.sessions) {
    box.replaceChildren(h('p', { className: 'muted', textContent: t('stats.none') }));
    return;
  }
  const maxProfile = Math.max(...s.profiles.map((p) => p.ms), 1);
  const maxDay = Math.max(...s.weekdayMs, 1);
  const bestDay = s.weekdayMs.indexOf(Math.max(...s.weekdayMs));
  const maxHour = Math.max(...s.hourSessions, 1);

  const bar = (value: number, max: number, className: string): HTMLElement => {
    const fill = h('span');
    fill.style.height = `${Math.max(2, (value / max) * 100)}%`;
    fill.style.width = `${Math.max(2, (value / max) * 100)}%`;
    return h('div', { className }, fill);
  };

  box.replaceChildren(
    h(
      'div',
      { className: 'stats-summary' },
      h('div', {}, h('strong', { textContent: hoursText(s.totalMs) }), h('div', { className: 'muted', textContent: t('stats.total') })),
      h('div', {}, h('strong', { textContent: String(s.sessions) }), h('div', { className: 'muted', textContent: t('stats.sessions') })),
    ),
    h('h4', { textContent: t('stats.byProfile') }),
    ...s.profiles.map((p) =>
      h(
        'div',
        { className: 'stats-row' },
        h('span', { textContent: p.name }),
        bar(p.ms, maxProfile, 'stats-bar'),
        h('span', { className: 'muted', textContent: `${hoursText(p.ms)} · ${p.sessions}×` }),
      ),
    ),
    h('h4', { textContent: t('stats.byDay') }),
    h(
      'div',
      { className: 'stats-chart' },
      ...WEEK_ORDER.map((day) => {
        const track = h('div', { className: 'stats-track' });
        const fill = h('span');
        fill.style.height = `${Math.max(2, (s.weekdayMs[day] / maxDay) * 100)}%`;
        track.append(fill);
        return h('div', { className: 'stats-col', title: hoursText(s.weekdayMs[day]) }, track, h('small', { className: 'muted', textContent: t(WEEKDAY_KEYS[day]) }));
      }),
    ),
    h('p', { className: 'muted', textContent: `${t('stats.mostDay')}: ${t(WEEKDAY_KEYS[bestDay])}` }),
    h('h4', { textContent: t('stats.byHour') }),
    h(
      'div',
      { className: 'stats-chart stats-hours' },
      ...s.hourSessions.map((count, hour) => {
        const track = h('div', { className: 'stats-track' });
        const fill = h('span');
        fill.style.height = `${Math.max(count ? 4 : 0, (count / maxHour) * 100)}%`;
        track.append(fill);
        return h('div', { className: 'stats-col', title: `${String(hour).padStart(2, '0')}:00 · ${count}×` }, track, h('small', { className: 'muted', textContent: hour % 6 === 0 ? String(hour) : '' }));
      }),
    ),
  );
  void bar; // (Hilfsfunktion für die Profilzeilen oben)
}

// ---------- Son oynananlar (Profilseite) ----------
async function renderRecent(): Promise<void> {
  const box = $('profiles-recent');
  const s = await ez.stats().catch(() => null);
  const recent = (s?.profiles ?? []).filter((p) => profilesCache.profiles.some((q) => q.id === p.profileId)).slice(0, 4);
  box.hidden = recent.length === 0;
  box.replaceChildren(
    h('h3', { className: 'recent-title', textContent: t('profiles.recent') }),
    ...recent.map((p) => {
      const item = h(
        'button',
        { className: 'recent-item glass', type: 'button' },
        h('span', { className: 'recent-name', textContent: p.name }),
        h('span', { className: 'muted', textContent: `${new Date(p.lastPlayed).toLocaleString()} · ${hoursText(p.ms)}` }),
      );
      item.addEventListener('click', () => void playProfile(p.profileId).catch((e) => toast(errorText(e))));
      return item;
    }),
  );
}

// ---------- Performance-Widget (Startseite) ----------
let perfTimer: number | null = null;

function gigabytes(bytes: number): string {
  return (bytes / 1024 ** 3).toFixed(1);
}

async function refreshPerf(): Promise<void> {
  const s = await ez.perf().catch(() => null);
  if (!s) return;
  $('perf-cpu').textContent = `${s.cpu}%`;
  $('perf-ram').textContent = `${gigabytes(s.ramUsed)} / ${gigabytes(s.ramTotal)} GB`;
  $('perf-game').textContent = s.gameRunning ? t('perf.gameOn') : t('perf.gameOff');
}

function applyPerfWidget(): void {
  const on = settings.perfWidget;
  $('perf-widget').hidden = !on;
  if (on && perfTimer === null) {
    void refreshPerf();
    perfTimer = window.setInterval(() => void refreshPerf(), 2000);
  } else if (!on && perfTimer !== null) {
    clearInterval(perfTimer);
    perfTimer = null;
  }
}

// ---------- Skins: suchen, speichern, verwenden ----------
function skinImage(png: string | null, alt: string, slim: boolean): HTMLElement {
  const img = h('img', { className: 'skin-img', alt });
  if (png) void renderSkin({ dataUrl: `data:image/png;base64,${png}`, slim }).then((url) => (img.src = url)).catch(() => undefined);
  return img;
}

async function renderSkinLibrary(): Promise<void> {
  const box = $('skin-saved');
  const list = await ez.skinList().catch((): SkinEntry[] => []);
  box.replaceChildren(
    ...(list.length ? list.map(skinCard) : [h('p', { className: 'muted', textContent: t('skins.emptyLibrary') })]),
  );
}

/** Zeigt einen Skin in der Skin-Vorschau (null = eigener Skin wieder). */
function showSkinOnPreview(s: SkinInfo | null): void {
  skinOverride = s;
  skinVersion++;
  if (skinPreview) void syncPreview(skinPreview);
}

function skinCard(s: SkinEntry): HTMLElement {
  const use = h('button', { className: 'secondary', type: 'button', textContent: t('skins.use') });
  use.addEventListener('click', async () => {
    try {
      await ez.skinApply(s.uuid);
      toast(t('skins.applied'));
    } catch (e) {
      toast(errorText(e));
    }
  });
  const del = h('button', { className: 'icon-button danger', type: 'button', title: t('skins.delete') }, icon(ICON.trash));
  del.addEventListener('click', async () => {
    await ez.skinRemove(s.uuid);
    void renderSkinLibrary();
  });
  return h(
    'div',
    { className: 'skin-card glass' },
    skinImage(s.png, s.name, s.model === 'slim'),
    h('strong', { textContent: s.name }),
    h('span', { className: 'muted', textContent: s.model }),
    h('div', { className: 'skin-actions' }, use, del),
  );
}

async function searchSkin(): Promise<void> {
  const name = $<HTMLInputElement>('skin-name').value.trim();
  const box = $('skin-result');
  box.replaceChildren();
  if (!name) return;
  box.replaceChildren(h('p', { className: 'muted', textContent: t('news.loading') }));
  try {
    const found: SkinLookup = await ez.skinLookup(name);
    const save = h('button', { className: 'primary-small', type: 'button', textContent: t('skins.save') });
    save.addEventListener('click', async () => {
      try {
        await ez.skinSave(found.name);
        toast(t('skins.saved'));
        void renderSkinLibrary();
      } catch (e) {
        toast(errorText(e));
      }
    });
    showSkinOnPreview({ dataUrl: `data:image/png;base64,${found.png}`, slim: found.model === 'slim' });
    box.replaceChildren(
      h(
        'div',
        { className: 'skin-card glass' },
        skinImage(found.png, found.name, found.model === 'slim'),
        h('strong', { textContent: found.name }),
        h('span', { className: 'muted', textContent: found.model }),
        save,
      ),
    );
  } catch (e) {
    box.replaceChildren(h('p', { className: 'error', textContent: errorText(e) }));
  }
}

$('skin-search-btn').addEventListener('click', () => void searchSkin());
$('skin-reset').addEventListener('click', () => showSkinOnPreview(null));
$<HTMLInputElement>('skin-name').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') void searchSkin();
});

// ---------- Abonelikler ----------
function renderSubs(): void {
  const x = subsText(lang);
  $('nav-subs').textContent = x.nav;
  $('subs-title').textContent = x.nav;
  $('welcome-hint').textContent = x.hint;
  $('welcome-profiles-button').textContent = x.profiles;
  const free = Date.now() < FREE_UNTIL;
  $('subs-free').textContent = free ? x.free : '';
  renderShopItems(free);
  $('subs-grid').replaceChildren(
    ...PLANS.map((p) => {
      const active = free && settings.plan === p.id;
      const button = h('button', { type: 'button', className: 'primary-small', textContent: active ? x.active : free ? x.choose : x.soon, disabled: !free });
      button.addEventListener('click', async () => {
        settings = await ez.saveSettings({ plan: p.id });
        renderSubs();
      });
      const artwork = h('img', {
        className: `sub-art sub-art-${p.id}`,
        src: `assets/subscriptions/low-${p.id}.webp`,
        alt: p.name,
        loading: 'lazy',
      });
      const benefits = x.benefits[p.id] ?? [];
      return h('div', { className: `glass sub-card sub-card-${p.id}` },
        artwork,
        h('h3', { textContent: `${p.name}  ${p.badge}` }),
        h('strong', { textContent: `${localPrice(p.price)} / ${x.month}` }),
        h('ul', { className: 'sub-benefits' },
          ...benefits.map((benefit) => h('li', { textContent: benefit })),
        ),
        button,
      );
    }),
  );
}
const KINDS = ['pet', 'emote', 'effect', 'cape', 'color'];
const KIND_NAMES: Record<string, string[]> = { pet: ['Petler', 'Pets'], emote: ['Emoteler', 'Emotes'], effect: ['Efektler ve animasyon', 'Effects and animation'], cape: ['Pelerinler', 'Capes'], color: ['İsim renkleri', 'Name colours'] };
function renderShopItems(free: boolean): void {
  const tr = lang === 'tr';
  const owned = settings.owned ?? [];
  const plan = free ? settings.plan ?? '' : '';
  const off = PLAN_DISCOUNT[plan] ?? 0;
  $('shop-title').textContent = tr ? 'Tek tek al' : 'Buy individually';
  $('shop-note').textContent = off ? (tr ? `Paket indirimin: %${off}` : `Your plan discount: ${off}%`) : '';
  $('shop-grid').replaceChildren(
    ...[...SHOP_ITEMS].sort((p, q) => KINDS.indexOf(p.kind) - KINDS.indexOf(q.kind)).flatMap((item, index, list) => {
      const inPlan = (PLAN_PERKS[plan] ?? []).includes(item.id);
      const has = inPlan || owned.includes(item.id);
      const label = has
        ? inPlan ? (tr ? 'Pakette var' : 'In your plan') : tr ? 'Sende var' : 'Owned'
        : free ? (tr ? 'Ücretsiz al' : 'Get free') : tr ? 'Ödeme henüz bağlı değil' : 'Payments not available yet';
      const button = h('button', { type: 'button', className: 'primary-small', textContent: label, disabled: has || !free });
      button.addEventListener('click', async () => {
        settings = await ez.saveSettings({ owned: [...owned, item.id] });
        renderSubs();
      });
      const image = item.kind === 'cape' || item.kind === 'pet' || item.kind === 'emote' || item.kind === 'effect';
      const art = h('div', { className: item.kind === 'cape' ? 'shop-cape' : `shop-icon shop-icon-${item.kind}`, textContent: image ? '' : item.icon });
      if (image) {
        const iconPath = item.kind === 'cape' ? `assets/subscriptions/${item.id}.png` : `assets/subscriptions/icons/${item.id}.png`;
        art.style.backgroundImage = `url(${iconPath})`;
      }
      const price = localPrice(item.price.map((p) => Math.round(p * (100 - off)) / 100));
      const card = h('div', { className: 'glass shop-card' }, art, h('strong', { textContent: tr ? item.tr : item.en }), h('span', { className: 'muted', textContent: price }), button);
      if (list[index - 1]?.kind === item.kind) return [card];
      const heading = KIND_NAMES[item.kind] ?? [item.kind, item.kind];
      return [h('h3', { className: 'shop-heading', textContent: tr ? heading[0] : heading[1] }), card];
    }),
  );
}

$('discord-join').addEventListener('click', () => void ez.openExternal('https://discord.gg/5MAW4Emfp'));

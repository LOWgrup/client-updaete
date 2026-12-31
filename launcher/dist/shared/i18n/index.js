"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LocalizedError = exports.MINECRAFT_LANG = exports.LANGUAGES = void 0;
exports.minecraftLang = minecraftLang;
exports.isLang = isLang;
exports.translate = translate;
// Übersetzungen des Launchers. Englisch ist Standard; fehlende Schlüssel in anderen Sprachen
// führen zu einem TypeScript-Fehler beim Bauen.
const de_1 = __importDefault(require("./de"));
const en_1 = __importDefault(require("./en"));
const es_1 = __importDefault(require("./es"));
const fr_1 = __importDefault(require("./fr"));
const ru_1 = __importDefault(require("./ru"));
const tr_1 = __importDefault(require("./tr"));
exports.LANGUAGES = [
    { id: 'en', name: 'English' },
    { id: 'de', name: 'Deutsch' },
    { id: 'fr', name: 'Français' },
    { id: 'es', name: 'Español' },
    { id: 'tr', name: 'Türkçe' },
    { id: 'ru', name: 'Русский' },
];
/** Sprachcode für Minecraft (options.txt "lang:"). */
exports.MINECRAFT_LANG = {
    en: 'en_us',
    de: 'de_de',
    fr: 'fr_fr',
    es: 'es_es',
    tr: 'tr_tr',
    ru: 'ru_ru',
};
/**
 * Sprachcode für die options.txt einer bestimmten Version: Vor 1.11 (November 2016) hießen die Codes
 * de_DE statt de_de – mit dem falschen Code fällt Minecraft still auf Englisch zurück.
 */
function minecraftLang(lang, releaseTime) {
    const code = exports.MINECRAFT_LANG[lang];
    return releaseTime < '2016-11-14' ? code.replace(/_([a-z]+)$/, (_m, region) => `_${region.toUpperCase()}`) : code;
}
const DICTIONARIES = { en: en_1.default, de: de_1.default, fr: fr_1.default, es: es_1.default, tr: tr_1.default, ru: ru_1.default };
function isLang(value) {
    return typeof value === 'string' && value in DICTIONARIES;
}
function translate(lang, key, params = {}) {
    const text = DICTIONARIES[lang]?.[key] ?? en_1.default[key] ?? key;
    return text.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match));
}
/**
 * Fehler mit Übersetzungsschlüssel – der Kern wirft diese, der Hauptprozess übersetzt sie
 * in die eingestellte Sprache, bevor sie in der Oberfläche landen.
 */
class LocalizedError extends Error {
    key;
    params;
    constructor(key, params = {}) {
        super(translate('en', key, params));
        this.key = key;
        this.params = params;
    }
}
exports.LocalizedError = LocalizedError;
//# sourceMappingURL=index.js.map
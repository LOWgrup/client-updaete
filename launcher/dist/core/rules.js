"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.osName = osName;
exports.is64Bit = is64Bit;
exports.rulesAllow = rulesAllow;
// Mojangs "rules": bestimmen, ob eine Bibliothek oder ein Argument auf diesem System gilt.
const node_os_1 = __importDefault(require("node:os"));
function osName() {
    if (process.platform === 'win32')
        return 'windows';
    if (process.platform === 'darwin')
        return 'osx';
    return 'linux';
}
function is64Bit() {
    return process.arch === 'x64' || process.arch === 'arm64';
}
function osMatches(rule) {
    if (rule.name && rule.name !== osName())
        return false;
    if (rule.arch === 'x86' && is64Bit())
        return false;
    if (rule.arch && rule.arch !== 'x86' && rule.arch !== process.arch)
        return false;
    if (rule.version && !new RegExp(rule.version).test(node_os_1.default.release()))
        return false;
    return true;
}
function rulesAllow(rules, features = {}) {
    if (!rules || rules.length === 0)
        return true;
    let allowed = false;
    for (const rule of rules) {
        let matches = true;
        if (rule.os && !osMatches(rule.os))
            matches = false;
        if (rule.features) {
            for (const [key, value] of Object.entries(rule.features)) {
                if ((features[key] ?? false) !== value)
                    matches = false;
            }
        }
        if (matches)
            allowed = rule.action === 'allow';
    }
    return allowed;
}
//# sourceMappingURL=rules.js.map
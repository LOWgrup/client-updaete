"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.releases = releases;
const REPO = 'LOWgrup/client-updaete';
const HOUR = 60 * 60 * 1000;
let cache = null;
async function releases() {
    if (cache && Date.now() - cache.at < HOUR)
        return cache.list;
    try {
        const res = await fetch(`https://api.github.com/repos/${REPO}/releases?per_page=50`, {
            headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'LOW-CLIENT-Launcher' },
            signal: AbortSignal.timeout(8000),
        });
        if (!res.ok)
            throw new Error(`HTTP ${res.status}`);
        const data = (await res.json());
        const list = data
            .filter((r) => !r.draft)
            .map((r) => ({ version: r.tag_name.replace(/^v/, ''), date: r.published_at.slice(0, 10), url: r.html_url }));
        cache = { at: Date.now(), list };
        return list;
    }
    catch (e) {
        console.warn('[LOW CLIENT] Could not load releases:', e);
        return cache?.list ?? [];
    }
}
//# sourceMappingURL=releases.js.map
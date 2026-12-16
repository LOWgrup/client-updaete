// Veröffentlichte LOW-CLIENT-Versionen von GitHub. Ergebnis wird eine Stunde zwischengespeichert,
// damit das GitHub-API-Limit nicht erreicht wird. Ohne Internet bleibt die letzte Liste erhalten.
import type { ReleaseInfo } from '../shared/types';

const REPO = 'LOWgrup/client-updaete';
const HOUR = 60 * 60 * 1000;
let cache: { at: number; list: ReleaseInfo[] } | null = null;

export async function releases(): Promise<ReleaseInfo[]> {
  if (cache && Date.now() - cache.at < HOUR) return cache.list;
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/releases?per_page=50`, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'LOW-CLIENT-Launcher' },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { tag_name: string; published_at: string; html_url: string; draft: boolean }[];
    const list = data
      .filter((r) => !r.draft)
      .map((r) => ({ version: r.tag_name.replace(/^v/, ''), date: r.published_at.slice(0, 10), url: r.html_url }));
    cache = { at: Date.now(), list };
    return list;
  } catch (e) {
    console.warn('[LOW CLIENT] Could not load releases:', e);
    return cache?.list ?? [];
  }
}

import { Capacitor, registerPlugin } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';

const REPO = 'aoe1920/salary-tracker';
const SKIPPED_KEY = 'st_skipped_update_version';
const AppUpdater = registerPlugin('AppUpdater');

export const APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '3.4.0';

export function normalizeVersion(tag) {
  return String(tag || '').trim().replace(/^v/i, '').split('-')[0];
}

export function compareVersions(a, b) {
  const pa = normalizeVersion(a).split('.').map((n) => parseInt(n, 10) || 0);
  const pb = normalizeVersion(b).split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const da = pa[i] || 0;
    const db = pb[i] || 0;
    if (da > db) return 1;
    if (da < db) return -1;
  }
  return 0;
}

export function formatBytes(bytes) {
  const num = Number(bytes) || 0;
  if (num <= 0) return '';
  const mb = num / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(mb >= 10 ? 0 : 1)} MB`;
  return `${Math.max(1, Math.round(num / 1024))} KB`;
}

export function parseReleaseNotes(body) {
  const lines = String(body || '').split(/\r?\n/);
  const items = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (/^#{1,6}\s/.test(line)) continue;
    if (/^\*\*full changelog\*\*/i.test(line)) continue;
    const bullet = line.replace(/^[-*•]\s+/, '').replace(/\s+by\s+@\S+\s+in\s+https?:\/\/\S+$/i, '').trim();
    if (!bullet) continue;
    const clean = bullet
      .replace(/^`([^`]+)`/, '$1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .trim();
    if (clean) items.push(clean);
    if (items.length >= 10) break;
  }
  return items;
}

async function getSkippedVersion() {
  try {
    if (Capacitor.isNativePlatform()) {
      const { value } = await Preferences.get({ key: SKIPPED_KEY });
      return value || '';
    }
    return localStorage.getItem(SKIPPED_KEY) || '';
  } catch {
    return '';
  }
}

export async function skipUpdateVersion(version) {
  const clean = normalizeVersion(version);
  try {
    if (Capacitor.isNativePlatform()) {
      await Preferences.set({ key: SKIPPED_KEY, value: clean });
      return;
    }
    localStorage.setItem(SKIPPED_KEY, clean);
  } catch {
    return;
  }
}

async function fetchFallbackUpdate(signal) {
  const pkgRes = await fetch(`https://raw.githubusercontent.com/${REPO}/master/package.json`, {
    signal,
    cache: 'no-store'
  });
  if (!pkgRes.ok) throw new Error(`HTTP ${pkgRes.status}`);
  const pkg = await pkgRes.json();
  const rawVersion = String(pkg?.version || '').trim();
  const latestVersion = normalizeVersion(rawVersion);
  if (!latestVersion || compareVersions(latestVersion, APP_VERSION) <= 0) return null;

  const tag = rawVersion.startsWith('v') ? rawVersion : `v${rawVersion}`;
  let notes = [];
  try {
    const notesRes = await fetch(`https://raw.githubusercontent.com/${REPO}/master/RELEASE_NOTES.md`, {
      signal,
      cache: 'no-store'
    });
    if (notesRes.ok) notes = parseReleaseNotes(await notesRes.text());
  } catch {
    notes = [];
  }

  return {
    version: latestVersion,
    tag,
    notes,
    releaseUrl: `https://github.com/${REPO}/releases/tag/${tag}`,
    apkUrl: `https://github.com/${REPO}/releases/download/${tag}/salary-tracker-${tag}.apk`,
    sizeBytes: 0,
    sizeLabel: ''
  };
}

export async function checkForAppUpdate({ force = false } = {}) {
  if (!navigator.onLine) {
    if (force) throw new Error('offline');
    return null;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    let update = null;
    let usedFallback = false;
    try {
      const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
        signal: controller.signal,
        cache: 'no-store',
        headers: { Accept: 'application/vnd.github+json' }
      });
      if (res.ok) {
        const data = await res.json();
        const latestVersion = normalizeVersion(data.tag_name);
        if (!latestVersion || compareVersions(latestVersion, APP_VERSION) <= 0) return null;
        const apkAsset = Array.isArray(data.assets)
          ? data.assets.find((a) => String(a.name || '').toLowerCase().endsWith('.apk'))
          : null;
        update = {
          version: latestVersion,
          tag: data.tag_name || `v${latestVersion}`,
          notes: parseReleaseNotes(data.body),
          releaseUrl: data.html_url || `https://github.com/${REPO}/releases/latest`,
          apkUrl: apkAsset?.browser_download_url || '',
          sizeBytes: apkAsset?.size || 0,
          sizeLabel: formatBytes(apkAsset?.size || 0)
        };
      } else {
        usedFallback = true;
      }
    } catch {
      usedFallback = true;
    }

    if (usedFallback) {
      update = await fetchFallbackUpdate(controller.signal);
    }

    if (!update) return null;
    if (!force) {
      const skipped = await getSkippedVersion();
      if (skipped && normalizeVersion(skipped) === update.version) return null;
    }
    return update;
  } catch (err) {
    if (force) throw err;
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function getDeviceAbi() {
  if (!Capacitor.isNativePlatform()) {
    return typeof navigator !== 'undefined' && navigator.platform ? navigator.platform : 'Unknown';
  }
  try {
    const res = await AppUpdater.getAbi();
    return res?.abi || 'Unknown';
  } catch {
    return 'Unknown';
  }
}

export async function installAppUpdate(update, onProgress) {
  if (!update?.apkUrl) {
    window.open(update?.releaseUrl || `https://github.com/${REPO}/releases/latest`, '_blank', 'noopener,noreferrer');
    return { openedBrowser: true };
  }
  if (!Capacitor.isNativePlatform()) {
    window.open(update.apkUrl, '_blank', 'noopener,noreferrer');
    return { openedBrowser: true };
  }
  const listener = await AppUpdater.addListener('progress', (ev) => {
    onProgress?.(ev);
  });
  try {
    return await AppUpdater.downloadAndInstall({ url: update.apkUrl });
  } finally {
    await listener.remove();
  }
}

export async function cancelAppUpdate() {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await AppUpdater.cancelDownload();
  } catch {
    return;
  }
}

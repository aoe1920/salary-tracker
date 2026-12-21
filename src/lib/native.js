import { App as CapApp } from '@capacitor/app';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { Share } from '@capacitor/share';
import { StatusBar, Style } from '@capacitor/status-bar';

const ClipboardImage = registerPlugin('ClipboardImage');

export async function hapticTap(style = 'light') {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await Haptics.impact({ style: style === 'medium' ? ImpactStyle.Medium : ImpactStyle.Light });
  } catch {
    return;
  }
}

export async function hapticNotify(type = 'success') {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const map = {
      success: NotificationType.Success,
      warning: NotificationType.Warning,
      error: NotificationType.Error
    };
    await Haptics.notification({ type: map[type] || NotificationType.Success });
  } catch {
    return;
  }
}

export async function syncStatusBar(theme) {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await StatusBar.setStyle({ style: theme === 'dark' ? Style.Dark : Style.Light });
    await StatusBar.setBackgroundColor({ color: theme === 'dark' ? '#131314' : '#F8F9FA' });
  } catch {
    return;
  }
}

let backHandler = null;
let backListenerBound = false;

export function bindBackButton(handler) {
  backHandler = handler;
  if (!Capacitor.isNativePlatform() || backListenerBound) return;
  backListenerBound = true;
  void CapApp.addListener('backButton', () => {
    const consumed = backHandler ? backHandler() : false;
    if (!consumed) void CapApp.exitApp();
  });
}

export function bindAppUrlOpen(handler) {
  if (!Capacitor.isNativePlatform()) return;
  void CapApp.addListener('appUrlOpen', (ev) => {
    if (ev?.url) handler(ev.url);
  });
}

export async function shareTextFile(fileName, content, mimeType) {
  if (Capacitor.isNativePlatform()) {
    const saved = await Filesystem.writeFile({
      path: fileName,
      data: content,
      directory: Directory.Cache,
      encoding: Encoding.UTF8
    });
    await Share.share({ title: fileName, url: saved.uri });
    return;
  }
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

export async function copyPngDataUrl(fileName, dataUrl) {
  if (Capacitor.isNativePlatform()) {
    try {
      const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');
      await ClipboardImage.copyImage({ fileName, base64 });
      return true;
    } catch {
      return false;
    }
  }
  if (!navigator.clipboard || typeof ClipboardItem === 'undefined') return false;
  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    return true;
  } catch {
    return false;
  }
}

export async function downloadPngDataUrl(fileName, dataUrl) {
  if (Capacitor.isNativePlatform()) {
    const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');
    try {
      await Filesystem.writeFile({
        path: `SalaryTracker/${fileName}`,
        data: base64,
        directory: Directory.Documents,
        recursive: true
      });
      return true;
    } catch {
      try {
        const saved = await Filesystem.writeFile({
          path: fileName,
          data: base64,
          directory: Directory.Cache
        });
        await Share.share({ title: fileName, url: saved.uri });
        return true;
      } catch {
        return false;
      }
    }
  }
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = fileName;
  a.click();
  return true;
}

export async function sharePngDataUrl(fileName, dataUrl) {
  if (Capacitor.isNativePlatform()) {
    const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');
    const saved = await Filesystem.writeFile({
      path: fileName,
      data: base64,
      directory: Directory.Cache
    });
    await Share.share({ title: fileName, url: saved.uri });
    return;
  }
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = fileName;
  a.click();
}

export async function clearTempCache() {
  try {
    localStorage.removeItem('st_skipped_update_version');
  } catch {
  }
  try {
    sessionStorage.clear();
  } catch {
  }
  let clearedCaches = 0;
  if (typeof caches !== 'undefined' && caches?.keys) {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
      clearedCaches = keys.length;
    } catch {
    }
  }
  let removedFiles = 0;
  if (Capacitor.isNativePlatform()) {
    try {
      const res = await Filesystem.readdir({ path: '', directory: Directory.Cache });
      const entries = res?.files || [];
      for (const entry of entries) {
        const name = typeof entry === 'string' ? entry : entry.name;
        const type = typeof entry === 'string' ? 'file' : entry.type;
        if (!name) continue;
        try {
          if (type === 'directory') {
            await Filesystem.rmdir({ path: name, directory: Directory.Cache, recursive: true });
          } else {
            await Filesystem.deleteFile({ path: name, directory: Directory.Cache });
          }
          removedFiles += 1;
        } catch {
        }
      }
    } catch {
    }
  }
  return { removedFiles, clearedCaches };
}

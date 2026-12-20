import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { Share } from '@capacitor/share';
import { StatusBar, Style } from '@capacitor/status-bar';
import type { ThemeMode } from './types';

export async function hapticTap(style: 'light' | 'medium' = 'light'): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await Haptics.impact({ style: style === 'medium' ? ImpactStyle.Medium : ImpactStyle.Light });
  } catch {
    return;
  }
}

export async function hapticNotify(type: 'success' | 'warning' | 'error'): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const map = {
      success: NotificationType.Success,
      warning: NotificationType.Warning,
      error: NotificationType.Error
    };
    await Haptics.notification({ type: map[type] });
  } catch {
    return;
  }
}

export async function syncStatusBar(theme: ThemeMode): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await StatusBar.setStyle({ style: theme === 'dark' ? Style.Dark : Style.Light });
    await StatusBar.setBackgroundColor({ color: theme === 'dark' ? '#131314' : '#F8F9FA' });
  } catch {
    return;
  }
}

export async function exportTextFile(fileName: string, content: string, mimeType: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    const saved = await Filesystem.writeFile({
      path: fileName,
      data: content,
      directory: Directory.Cache,
      encoding: Encoding.UTF8
    });
    await Share.share({
      title: fileName,
      url: saved.uri
    });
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

export async function exportDataUrlImage(fileName: string, dataUrl: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');
    const saved = await Filesystem.writeFile({
      path: fileName,
      data: base64,
      directory: Directory.Cache
    });
    await Share.share({
      title: fileName,
      url: saved.uri
    });
    return;
  }

  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = fileName;
  a.click();
}

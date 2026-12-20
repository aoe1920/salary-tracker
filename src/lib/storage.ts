import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { z } from 'zod';
import { normalizeSettings, normalizeWeeks } from './calculator';
import { SettingsSchema, WeekSchema, type AppSettings, type ThemeMode, type Week } from './types';

const THEME_KEY = 'st_v3_theme';
const CURRENT_WEEK_KEY = 'st_v3_current_week';
const PENDING_SYNC_KEY = 'st_v3_pending_sync';

function weeksKey(userId?: string | null): string {
  return userId ? `st_v3_weeks_${userId}` : 'st_v3_weeks_guest';
}

function settingsKey(userId?: string | null): string {
  return userId ? `st_v3_settings_${userId}` : 'st_v3_settings_guest';
}

function timestampKey(userId?: string | null): string {
  return userId ? `st_v3_ts_${userId}` : 'st_v3_ts_guest';
}

async function readRaw(key: string): Promise<string | null> {
  if (Capacitor.isNativePlatform()) {
    const res = await Preferences.get({ key });
    return res.value;
  }
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

async function writeRaw(key: string, value: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await Preferences.set({ key, value });
    return;
  }
  try {
    localStorage.setItem(key, value);
  } catch {
    return;
  }
}

async function removeRaw(key: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await Preferences.remove({ key });
    return;
  }
  try {
    localStorage.removeItem(key);
  } catch {
    return;
  }
}

export async function loadTheme(): Promise<ThemeMode> {
  const saved = await readRaw(THEME_KEY);
  if (saved === 'dark' || saved === 'light') return saved;
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export async function saveTheme(mode: ThemeMode): Promise<void> {
  await writeRaw(THEME_KEY, mode);
}

export async function loadCurrentWeekId(): Promise<string | null> {
  return readRaw(CURRENT_WEEK_KEY);
}

export async function saveCurrentWeekId(weekId: string): Promise<void> {
  await writeRaw(CURRENT_WEEK_KEY, weekId);
}

export async function loadLocalData(userId?: string | null): Promise<{
  weeks: Week[];
  settings: AppSettings;
  timestamp: number;
  hasStoredWeeks: boolean;
}> {
  const [rawWeeks, rawSettings, rawTs] = await Promise.all([
    readRaw(weeksKey(userId)),
    readRaw(settingsKey(userId)),
    readRaw(timestampKey(userId))
  ]);

  let weeks: Week[] = [];
  let hasStoredWeeks = false;
  if (rawWeeks) {
    try {
      const parsed = z.array(WeekSchema).safeParse(JSON.parse(rawWeeks));
      if (parsed.success && parsed.data.length > 0) {
        weeks = parsed.data;
        hasStoredWeeks = true;
      }
    } catch {
      hasStoredWeeks = false;
    }
  }

  let settingsInput: Partial<AppSettings> | null = null;
  if (rawSettings) {
    try {
      const parsed = SettingsSchema.partial().safeParse(JSON.parse(rawSettings));
      if (parsed.success) settingsInput = parsed.data;
    } catch {
      settingsInput = null;
    }
  }

  return {
    weeks: normalizeWeeks(weeks),
    settings: normalizeSettings(settingsInput),
    timestamp: Number(rawTs) || 0,
    hasStoredWeeks
  };
}

export async function saveLocalData(
  weeks: Week[],
  settings: AppSettings,
  userId?: string | null,
  timestamp: number = Date.now()
): Promise<void> {
  await Promise.all([
    writeRaw(weeksKey(userId), JSON.stringify(weeks)),
    writeRaw(settingsKey(userId), JSON.stringify(settings)),
    writeRaw(timestampKey(userId), String(timestamp))
  ]);
}

export async function setPendingSync(userId: string, pending: boolean): Promise<void> {
  const key = `${PENDING_SYNC_KEY}_${userId}`;
  if (pending) {
    await writeRaw(key, '1');
  } else {
    await removeRaw(key);
  }
}

export async function isPendingSync(userId: string): Promise<boolean> {
  const val = await readRaw(`${PENDING_SYNC_KEY}_${userId}`);
  return val === '1';
}

export async function clearUserCache(userId: string): Promise<void> {
  await Promise.all([
    removeRaw(weeksKey(userId)),
    removeRaw(settingsKey(userId)),
    removeRaw(timestampKey(userId)),
    removeRaw(`${PENDING_SYNC_KEY}_${userId}`)
  ]);
}

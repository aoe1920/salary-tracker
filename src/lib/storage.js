import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { createEmptyState, normalizeState } from './core.js';

const KEYS = {
  theme: 'st_v3_theme',
  lang: 'st_v3_lang',
  currentWeek: 'st_v3_current_week',
  sessionUser: 'st_v3_session_user',
  guestData: 'st_v3_guest_data',
  userPrefix: 'st_v3_user_data_',
  pendingPrefix: 'st_v3_pending_sync_'
};

async function getRaw(key) {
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

async function setRaw(key, value) {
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

async function delRaw(key) {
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

export async function loadTheme() {
  const saved = await getRaw(KEYS.theme);
  const resolved = saved === 'dark' || saved === 'light'
    ? saved
    : typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  try {
    localStorage.setItem(KEYS.theme, resolved);
  } catch {
    return resolved;
  }
  return resolved;
}

export async function saveTheme(theme) {
  try {
    localStorage.setItem(KEYS.theme, theme);
  } catch {
    return setRaw(KEYS.theme, theme);
  }
  await setRaw(KEYS.theme, theme);
}

export async function loadLang() {
  const saved = await getRaw(KEYS.lang);
  return saved === 'en' || saved === 'ja' || saved === 'vi' ? saved : 'vi';
}

export async function saveLang(lang) {
  await setRaw(KEYS.lang, lang);
}

export async function loadCurrentWeekId() {
  return getRaw(KEYS.currentWeek);
}

export async function saveCurrentWeekId(weekId) {
  if (weekId) await setRaw(KEYS.currentWeek, weekId);
}

export async function loadSessionUser() {
  const raw = await getRaw(KEYS.sessionUser);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed.id === 'string' ? parsed : null;
  } catch {
    return null;
  }
}

export async function saveSessionUser(user) {
  if (user) await setRaw(KEYS.sessionUser, JSON.stringify(user));
  else await delRaw(KEYS.sessionUser);
}

function dataKey(userId) {
  return userId ? `${KEYS.userPrefix}${userId}` : KEYS.guestData;
}

export async function loadAppState(userId, fallbackLang = 'vi') {
  const raw = await getRaw(dataKey(userId));
  if (!raw) return createEmptyState(fallbackLang);
  try {
    return normalizeState(JSON.parse(raw), fallbackLang);
  } catch {
    return createEmptyState(fallbackLang);
  }
}

export async function saveAppState(state, userId) {
  const normalized = normalizeState({ ...state, updatedAt: Date.now() }, state?.settings?.language || 'vi');
  await setRaw(dataKey(userId), JSON.stringify(normalized));
  return normalized;
}

export async function isPendingSync(userId) {
  if (!userId) return false;
  return (await getRaw(`${KEYS.pendingPrefix}${userId}`)) === '1';
}

export async function setPendingSync(userId, pending) {
  if (!userId) return;
  if (pending) await setRaw(`${KEYS.pendingPrefix}${userId}`, '1');
  else await delRaw(`${KEYS.pendingPrefix}${userId}`);
}

export async function clearUserStorage(userId) {
  if (!userId) return;
  await Promise.all([delRaw(dataKey(userId)), delRaw(`${KEYS.pendingPrefix}${userId}`)]);
}

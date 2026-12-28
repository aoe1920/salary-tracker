import { Capacitor, registerPlugin } from '@capacitor/core';
import { createClient } from '@supabase/supabase-js';
import { normalizeState } from './core.js';
import { clearUserStorage, isPendingSync, loadAppState, saveAppState, saveSessionUser, setPendingSync } from './storage.js';

export const APP_CALLBACK_URL = 'com.aoe1920.salarytracker://login-callback';
const OAUTH_REDIRECT_URL = Capacitor.isNativePlatform() ? APP_CALLBACK_URL : window.location.origin;

const url = String(import.meta.env.VITE_SUPABASE_URL || '').trim();
const key = String(import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();
const googleWebClientId = String(import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID || '').trim();
const GoogleAuth = registerPlugin('GoogleAuth');

export const isSupabaseReady = Boolean(url && key);

export const supabase = isSupabaseReady
  ? createClient(url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    })
  : null;

export function normalizeUsername(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9_.-]/g, '')
    .slice(0, 24);
}

export function mapAuthUser(user) {
  if (!user) return null;
  const email = user.email || '';
  const metaName = user.user_metadata?.username || user.user_metadata?.full_name || email.split('@')[0] || 'user';
  const username = normalizeUsername(metaName) || 'user';
  const isGoogleLinked = user.app_metadata?.provider === 'google' || Boolean(user.identities?.some((i) => i.provider === 'google'));
  const hasPassword = Boolean(user.user_metadata?.has_password)
    || Boolean(user.identities?.some((i) => i.provider === 'email'))
    || user.app_metadata?.provider === 'email';
  return { id: user.id, email, username, isGoogleLinked, hasPassword };
}

export function toLoginEmail(identifier) {
  const clean = String(identifier || '').trim().toLowerCase().replace(/^@+/, '');
  if (clean.includes('@')) return clean;
  return `${clean.replace(/[^a-z0-9_.-]/g, '')}@salarytracker.local`;
}

export async function restoreSession() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  const mapped = mapAuthUser(data.session?.user || null);
  await saveSessionUser(mapped);
  return mapped;
}

export async function pushCloudState(state, user) {
  if (!supabase || !user?.id) return false;
  if (!navigator.onLine) {
    await setPendingSync(user.id, true);
    return false;
  }
  const { error } = await supabase.from('user_salary_data').upsert(
    {
      user_id: user.id,
      username: user.username || '',
      weeks: state.weeks,
      settings: state.settings,
      updated_at: new Date().toISOString()
    },
    { onConflict: 'user_id' }
  );
  await setPendingSync(user.id, Boolean(error));
  return !error;
}

export async function pullCloudState(user, fallbackLang = 'vi', onUsernameSynced = null) {
  if (!supabase || !user?.id || !navigator.onLine) return null;
  const { data, error } = await supabase
    .from('user_salary_data')
    .select('user_id, username, weeks, settings, updated_at')
    .eq('user_id', user.id)
    .maybeSingle();
  if (error || !data) return null;

  const local = await loadAppState(user.id, fallbackLang);
  const cloudTs = data.updated_at ? Date.parse(data.updated_at) || 0 : 0;
  const pending = await isPendingSync(user.id);

  if (pending && local.updatedAt >= cloudTs) {
    await pushCloudState(local, user);
    return local;
  }

  const merged = normalizeState(
    {
      weeks: data.weeks,
      settings: data.settings,
      updatedAt: cloudTs || Date.now()
    },
    fallbackLang
  );
  await saveAppState(merged, user.id);
  await setPendingSync(user.id, false);
  const cloudUsername = normalizeUsername(data.username);
  if (cloudUsername && cloudUsername !== user.username) {
    const nextUser = { ...user, username: cloudUsername };
    await saveSessionUser(nextUser);
    if (onUsernameSynced) onUsernameSynced(nextUser);
  }
  return merged;
}

export async function updateUsername(rawUsername, state, user) {
  const clean = normalizeUsername(rawUsername);
  if (!clean) throw new Error('Tên người dùng không hợp lệ');
  if (!supabase || !user?.id) {
    return user ? { ...user, username: clean } : null;
  }
  const { data, error } = await supabase.auth.updateUser({
    data: { username: clean }
  });
  if (error) throw new Error(error.message);
  const mapped = mapAuthUser(data?.user || null);
  const nextUser = { ...(mapped || user), username: clean };
  await saveSessionUser(nextUser);
  if (state) {
    await pushCloudState(state, nextUser);
  }
  return nextUser;
}

export async function signInCredentials(identifier, password) {
  if (!supabase) throw new Error('Supabase chưa được cấu hình');
  const clean = String(identifier || '').trim().toLowerCase().replace(/^@+/, '');
  let loginEmail = toLoginEmail(clean);
  if (clean && !clean.includes('@')) {
    const { data: resolved, error: rpcErr } = await supabase.rpc('get_email_by_username', {
      p_username: normalizeUsername(clean)
    });
    if (!rpcErr && typeof resolved === 'string' && resolved.includes('@')) {
      loginEmail = resolved.trim().toLowerCase();
    }
  }
  const { data, error } = await supabase.auth.signInWithPassword({
    email: loginEmail,
    password
  });
  if (error) throw new Error(error.message);
  const mapped = mapAuthUser(data.user);
  await saveSessionUser(mapped);
  return mapped;
}

export async function registerCredentials(identifier, password) {
  if (!supabase) throw new Error('Supabase chưa được cấu hình');
  const clean = String(identifier || '').trim().toLowerCase();
  const username = clean.includes('@') ? clean.split('@')[0] : clean;
  const { data, error } = await supabase.auth.signUp({
    email: toLoginEmail(clean),
    password,
    options: { data: { username } }
  });
  if (error) throw new Error(error.message);
  const mapped = mapAuthUser(data.user);
  if (mapped) await saveSessionUser(mapped);
  return mapped;
}

export async function signInGoogle() {
  if (!supabase) throw new Error('Supabase chưa được cấu hình');
  if (Capacitor.isNativePlatform() && googleWebClientId) {
    try {
      const res = await GoogleAuth.signIn({ serverClientId: googleWebClientId });
      if (!res?.idToken) throw new Error('Không nhận được token Google');
      const { data, error } = await supabase.auth.signInWithIdToken({
        provider: 'google',
        token: res.idToken
      });
      if (error) throw new Error(error.message);
      const mapped = mapAuthUser(data.user || data.session?.user || null);
      if (mapped) await saveSessionUser(mapped);
      return mapped;
    } catch (err) {
      const msg = String(err?.message || '').toLowerCase();
      if (err?.code === 'CANCELLED' || msg === 'cancelled') throw err;
      if (err?.code !== 'NO_CREDENTIALS' && !msg.includes('no credentials')) throw err;
    }
  }
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: OAUTH_REDIRECT_URL }
  });
  if (error) throw new Error(error.message);
  return null;
}

export async function handleAuthCallbackUrl(rawUrl) {
  if (!supabase || !rawUrl || !rawUrl.startsWith(APP_CALLBACK_URL)) return null;
  const parsed = new URL(rawUrl);
  const code = parsed.searchParams.get('code');
  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) throw new Error(error.message);
    const mapped = mapAuthUser(data.user || data.session?.user || null);
    await saveSessionUser(mapped);
    return mapped;
  }
  const hash = parsed.hash ? parsed.hash.slice(1) : '';
  const hashParams = new URLSearchParams(hash);
  const accessToken = hashParams.get('access_token');
  const refreshToken = hashParams.get('refresh_token');
  if (accessToken && refreshToken) {
    const { data, error } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken
    });
    if (error) throw new Error(error.message);
    const mapped = mapAuthUser(data.user || data.session?.user || null);
    await saveSessionUser(mapped);
    return mapped;
  }
  return null;
}

export async function sendPasswordReset(email) {
  if (!supabase) throw new Error('Supabase chưa được cấu hình');
  const { error } = await supabase.auth.resetPasswordForEmail(String(email || '').trim());
  if (error) throw new Error(error.message);
}

export async function verifyPasswordResetOtp(email, token) {
  if (!supabase) throw new Error('Supabase chưa được cấu hình');
  const { data, error } = await supabase.auth.verifyOtp({
    email: String(email || '').trim(),
    token: String(token || '').trim(),
    type: 'recovery'
  });
  if (error) throw new Error(error.message);
  return mapAuthUser(data?.user || data?.session?.user || null);
}

export async function changeUserPassword(newPassword, currentPassword = '', email = '') {
  if (!supabase) throw new Error('Supabase chưa được cấu hình');
  if (email) {
    const { error: verifyErr } = await supabase.auth.signInWithPassword({
      email: String(email).trim(),
      password: currentPassword
    });
    if (verifyErr) throw new Error('Mật khẩu hiện tại không đúng');
  }
  const { data, error } = await supabase.auth.updateUser({
    password: newPassword,
    data: { has_password: true }
  });
  if (error) throw new Error(error.message);
  const mapped = mapAuthUser(data?.user || null);
  if (mapped) {
    const nextUser = { ...mapped, hasPassword: true };
    await saveSessionUser(nextUser);
    return nextUser;
  }
  return null;
}

export async function signOutAccount() {
  if (supabase) await supabase.auth.signOut();
  await saveSessionUser(null);
}

const AVATAR_BUCKET = 'avatars';

function dataUrlToBlob(dataUrl) {
  const parts = String(dataUrl || '').split(',');
  if (parts.length !== 2) return null;
  const mimeMatch = /^data:([^;]+);base64$/i.exec(parts[0]);
  if (!mimeMatch) return null;
  const binary = atob(parts[1]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeMatch[1] || 'image/jpeg' });
}

export async function uploadAvatarImage(dataUrl, user) {
  if (!supabase || !user?.id || !navigator.onLine) return '';
  if (!String(dataUrl || '').startsWith('data:image/')) return '';
  const blob = dataUrlToBlob(dataUrl);
  if (!blob) return '';
  const path = `${user.id}/avatar.jpg`;
  const { error } = await supabase.storage.from(AVATAR_BUCKET).upload(path, blob, {
    upsert: true,
    contentType: blob.type || 'image/jpeg',
    cacheControl: '3600'
  });
  if (error) return '';
  const { data } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path);
  const publicUrl = data?.publicUrl || '';
  return publicUrl ? `${publicUrl}?v=${Date.now()}` : '';
}

export async function deleteAvatarImage(userId) {
  if (!supabase || !userId || !navigator.onLine) return false;
  const { error } = await supabase.storage.from(AVATAR_BUCKET).remove([`${userId}/avatar.jpg`]);
  return !error;
}

export async function deleteAccountAndData(userId) {
  if (!supabase || !userId) return;
  await deleteAvatarImage(userId);
  const { error } = await supabase.rpc('delete_own_account');
  if (error) throw new Error(error.message);
  await clearUserStorage(userId);
  await saveSessionUser(null);
  await supabase.auth.signOut();
}

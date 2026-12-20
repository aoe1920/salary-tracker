import { getEnvConfig, STORAGE_KEYS } from './config.js';
import { getSessionUser, loadState, normalizeState, saveState, setSessionUser } from './core.js';

let clientInstance = null;

export function getSupabaseClient() {
  if (clientInstance) return clientInstance;
  const { supabaseUrl, supabaseAnonKey } = getEnvConfig();
  if (!supabaseUrl || !supabaseAnonKey) return null;
  if (typeof window === 'undefined' || !window.supabase?.createClient) return null;
  clientInstance = window.supabase.createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  });
  return clientInstance;
}

export function setPendingSync(userId, pending) {
  if (!userId) return;
  try {
    const key = `${STORAGE_KEYS.pendingPrefix}${userId}`;
    if (pending) localStorage.setItem(key, '1');
    else localStorage.removeItem(key);
  } catch {
    return;
  }
}

export function isPendingSync(userId) {
  if (!userId) return false;
  try {
    return localStorage.getItem(`${STORAGE_KEYS.pendingPrefix}${userId}`) === '1';
  } catch {
    return false;
  }
}

export function mapAuthUser(user) {
  if (!user) return null;
  const email = user.email || '';
  const metaName = user.user_metadata?.username || user.user_metadata?.full_name || email.split('@')[0] || 'user';
  const username = String(metaName).trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 24) || 'user';
  const isGoogleLinked = user.app_metadata?.provider === 'google' || Boolean(user.identities?.some((i) => i.provider === 'google'));
  return { id: user.id, email, username, isGoogleLinked };
}

export async function pushCloudState(state, user = getSessionUser()) {
  const client = getSupabaseClient();
  if (!client || !user?.id) return false;
  if (!navigator.onLine) {
    setPendingSync(user.id, true);
    return false;
  }
  const { error } = await client.from('user_salary_data').upsert({
    user_id: user.id,
    username: user.username || '',
    weeks: state.weeks,
    settings: state.settings,
    updated_at: new Date().toISOString()
  }, { onConflict: 'user_id' });
  setPendingSync(user.id, Boolean(error));
  return !error;
}

export async function pullCloudState(user = getSessionUser()) {
  const client = getSupabaseClient();
  if (!client || !user?.id || !navigator.onLine) return null;
  const { data, error } = await client
    .from('user_salary_data')
    .select('user_id, username, weeks, settings, updated_at')
    .eq('user_id', user.id)
    .maybeSingle();
  if (error || !data) return null;

  const local = loadState(user.id);
  const cloudTs = data.updated_at ? Date.parse(data.updated_at) || 0 : 0;
  const pending = isPendingSync(user.id);

  if (pending && local.updatedAt >= cloudTs) {
    await pushCloudState(local, user);
    return local;
  }

  const merged = normalizeState({
    weeks: data.weeks,
    settings: data.settings,
    updatedAt: cloudTs || Date.now()
  });
  saveState(merged, user.id);
  setPendingSync(user.id, false);
  if (data.username && data.username !== user.username) {
    setSessionUser({ ...user, username: data.username });
  }
  return merged;
}

export async function signInWithEmailOrUser(identifier, password) {
  const client = getSupabaseClient();
  if (!client) throw new Error('Supabase chưa được cấu hình');
  const clean = String(identifier || '').trim().toLowerCase();
  const email = clean.includes('@') ? clean : `${clean.replace(/[^a-z0-9_.-]/g, '')}@salarytracker.local`;
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
  const mapped = mapAuthUser(data.user);
  setSessionUser(mapped);
  await pullCloudState(mapped);
  return mapped;
}

export async function registerWithEmailOrUser(identifier, password) {
  const client = getSupabaseClient();
  if (!client) throw new Error('Supabase chưa được cấu hình');
  const clean = String(identifier || '').trim().toLowerCase();
  const email = clean.includes('@') ? clean : `${clean.replace(/[^a-z0-9_.-]/g, '')}@salarytracker.local`;
  const username = clean.includes('@') ? clean.split('@')[0] : clean;
  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: { data: { username } }
  });
  if (error) throw new Error(error.message);
  const mapped = mapAuthUser(data.user);
  if (mapped) setSessionUser(mapped);
  return mapped;
}

export async function signOutUser() {
  const client = getSupabaseClient();
  if (client) await client.auth.signOut();
  setSessionUser(null);
}

export async function deleteOwnAccount() {
  const client = getSupabaseClient();
  const user = getSessionUser();
  if (!client || !user?.id) return;
  const { error } = await client.rpc('delete_own_account');
  if (error) throw new Error(error.message);
  localStorage.removeItem(`${STORAGE_KEYS.userPrefix}${user.id}`);
  localStorage.removeItem(`${STORAGE_KEYS.pendingPrefix}${user.id}`);
  setSessionUser(null);
  await client.auth.signOut();
}

import { createClient, type Session, type SupabaseClient, type User } from '@supabase/supabase-js';
import { z } from 'zod';
import { normalizeSettings, normalizeWeeks } from './calculator';
import { SettingsSchema, WeekSchema, type AppSettings, type UserProfile, type Week } from './types';

const supabaseUrl = String(import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const supabaseAnonKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    })
  : null;

const CloudRowSchema = z.object({
  user_id: z.string(),
  username: z.string().nullable().optional(),
  weeks: z.unknown().optional(),
  settings: z.unknown().optional(),
  updated_at: z.string().nullable().optional()
});

export function mapSupabaseUser(user: User | null): UserProfile | null {
  if (!user) return null;
  const email = user.email ?? '';
  const metaName =
    typeof user.user_metadata?.username === 'string'
      ? user.user_metadata.username
      : typeof user.user_metadata?.full_name === 'string'
        ? user.user_metadata.full_name
        : email.split('@')[0] || 'user';
  const username = metaName.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 24) || 'user';
  const isGoogleLinked =
    user.app_metadata?.provider === 'google' ||
    Boolean(user.identities?.some((id) => id.provider === 'google'));

  return {
    id: user.id,
    email,
    username,
    isGoogleLinked
  };
}

export function normalizeLoginEmail(identifier: string): string {
  const cleaned = identifier.trim().toLowerCase();
  if (cleaned.includes('@')) return cleaned;
  const safe = cleaned.replace(/[^a-z0-9_.-]/g, '');
  return `${safe}@salarytracker.local`;
}

export async function fetchSession(): Promise<Session | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export async function pullCloudData(userId: string): Promise<{
  weeks: Week[] | null;
  settings: AppSettings | null;
  username: string | null;
  updatedAt: number;
} | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('user_salary_data')
    .select('user_id, username, weeks, settings, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error || !data) return null;
  const parsedRow = CloudRowSchema.safeParse(data);
  if (!parsedRow.success) return null;

  let weeks: Week[] | null = null;
  const parsedWeeks = z.array(WeekSchema).safeParse(parsedRow.data.weeks);
  if (parsedWeeks.success && parsedWeeks.data.length > 0) {
    weeks = normalizeWeeks(parsedWeeks.data);
  }

  let settings: AppSettings | null = null;
  const parsedSettings = SettingsSchema.partial().safeParse(parsedRow.data.settings);
  if (parsedSettings.success) {
    settings = normalizeSettings(parsedSettings.data);
  }

  const updatedAt = parsedRow.data.updated_at ? Date.parse(parsedRow.data.updated_at) || 0 : 0;
  return {
    weeks,
    settings,
    username: parsedRow.data.username ?? null,
    updatedAt
  };
}

export async function pushCloudData(
  user: UserProfile,
  weeks: Week[],
  settings: AppSettings
): Promise<boolean> {
  if (!supabase) return false;
  const nowIso = new Date().toISOString();
  const { error } = await supabase.from('user_salary_data').upsert(
    {
      user_id: user.id,
      username: user.username,
      weeks,
      settings,
      updated_at: nowIso
    },
    { onConflict: 'user_id' }
  );
  return !error;
}

export async function signInWithCredentials(identifier: string, password: string) {
  if (!supabase) throw new Error('Supabase chưa được cấu hình');
  const email = normalizeLoginEmail(identifier);
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
  return mapSupabaseUser(data.user);
}

export async function registerWithCredentials(identifier: string, password: string) {
  if (!supabase) throw new Error('Supabase chưa được cấu hình');
  const email = normalizeLoginEmail(identifier);
  const username = identifier.includes('@') ? identifier.split('@')[0] : identifier;
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { username } }
  });
  if (error) throw new Error(error.message);
  return mapSupabaseUser(data.user);
}

export async function signInWithGoogle() {
  if (!supabase) throw new Error('Supabase chưa được cấu hình');
  const { error } = await supabase.auth.signInWithOAuth({ provider: 'google' });
  if (error) throw new Error(error.message);
}

export async function sendPasswordReset(email: string) {
  if (!supabase) throw new Error('Supabase chưa được cấu hình');
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
  if (error) throw new Error(error.message);
}

export async function updatePassword(newPassword: string) {
  if (!supabase) throw new Error('Supabase chưa được cấu hình');
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw new Error(error.message);
}

export async function signOutAccount() {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function deleteAccountData(userId: string) {
  if (!supabase) return;
  await supabase.from('user_salary_data').delete().eq('user_id', userId);
  await supabase.rpc('delete_user').then(
    () => undefined,
    () => undefined
  );
  await supabase.auth.signOut();
}

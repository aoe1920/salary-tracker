export function getEnvConfig() {
  const g = typeof globalThis !== 'undefined' ? globalThis : {};
  const injected = g.__SALARY_ENV__ || {};
  return {
    supabaseUrl: String(injected.SUPABASE_URL || '').trim(),
    supabaseAnonKey: String(injected.SUPABASE_ANON_KEY || '').trim()
  };
}

export const STORAGE_KEYS = {
  theme: 'salary_tracker_theme',
  lang: 'salary_tracker_lang',
  currentWeek: 'salary_tracker_current_week',
  guestData: 'salary_tracker_guest_data',
  userPrefix: 'salary_tracker_user_data_',
  pendingPrefix: 'salary_tracker_pending_sync_',
  sessionUser: 'salary_tracker_session_user'
};

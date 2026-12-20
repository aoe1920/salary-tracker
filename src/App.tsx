import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnalyticsSheet } from '@/components/screens/AnalyticsSheet';
import { AuthSheet } from '@/components/screens/AuthSheet';
import { DashboardScreen } from '@/components/screens/DashboardScreen';
import { EditWeekSheet } from '@/components/screens/EditWeekSheet';
import { PaySlipSheet } from '@/components/screens/PaySlipSheet';
import { ProfileSheet } from '@/components/screens/ProfileSheet';
import { ShiftSheet } from '@/components/screens/ShiftSheet';
import { BottomSheet, Button } from '@/components/ui/primitives';
import {
  addDaysIso,
  getLatestWeek,
  getMondayIso,
  normalizeSettings,
  normalizeWeeks,
  sortShifts
} from '@/lib/calculator';
import { exportAllWeeksCsv, exportJsonBackup, parseJsonBackup } from '@/lib/export';
import { getText } from '@/lib/i18n';
import { hapticNotify, hapticTap, syncStatusBar } from '@/lib/native';
import {
  clearUserCache,
  isPendingSync,
  loadCurrentWeekId,
  loadLocalData,
  loadTheme,
  saveCurrentWeekId,
  saveLocalData,
  saveTheme,
  setPendingSync
} from '@/lib/storage';
import {
  deleteAccountData,
  fetchSession,
  isSupabaseConfigured,
  mapSupabaseUser,
  pullCloudData,
  pushCloudData,
  signOutAccount,
  supabase
} from '@/lib/supabase';
import type {
  AppSettings,
  DialogState,
  Shift,
  SyncState,
  ThemeMode,
  ToastState,
  UserProfile,
  Week
} from '@/lib/types';
import { cn, createId } from '@/lib/utils';

type ActiveModal = 'none' | 'shift' | 'editWeek' | 'analytics' | 'slip' | 'profile' | 'auth';

const INITIAL_SETTINGS = normalizeSettings(null);
const INITIAL_WEEKS = normalizeWeeks([]);

export function App() {
  const [ready, setReady] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [weeks, setWeeks] = useState<Week[]>(INITIAL_WEEKS);
  const [settings, setSettings] = useState<AppSettings>(INITIAL_SETTINGS);
  const [currentWeekId, setCurrentWeekId] = useState<string>(INITIAL_WEEKS[0].id);
  const [syncState, setSyncState] = useState<SyncState>('guest');
  const [modal, setModal] = useState<ActiveModal>('none');
  const [editingShift, setEditingShift] = useState<Shift | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const txt = getText(settings.language);
  const currentWeek = weeks.find((w) => w.id === currentWeekId) ?? getLatestWeek(weeks) ?? weeks[0];

  const notify = useCallback(
    (
      message: string,
      tone: 'default' | 'success' | 'error' = 'default',
      action?: { label: string; onAction: () => void }
    ) => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      setToast({
        id: Date.now(),
        message,
        tone,
        actionLabel: action?.label,
        onAction: action?.onAction
      });
      toastTimerRef.current = window.setTimeout(() => setToast(null), action ? 4500 : 2600);
    },
    []
  );

  const persistState = useCallback(
    async (nextWeeks: Week[], nextSettings: AppSettings, activeUser: UserProfile | null) => {
      const ts = Date.now();
      await saveLocalData(nextWeeks, nextSettings, activeUser?.id, ts);
      if (!activeUser || !isSupabaseConfigured) {
        setSyncState('guest');
        return;
      }
      if (!navigator.onLine) {
        await setPendingSync(activeUser.id, true);
        setSyncState('offline');
        return;
      }
      setSyncState('syncing');
      const ok = await pushCloudData(activeUser, nextWeeks, nextSettings);
      if (ok) {
        await setPendingSync(activeUser.id, false);
        setSyncState('synced');
      } else {
        await setPendingSync(activeUser.id, true);
        setSyncState('pending');
      }
    },
    []
  );

  const hydrateForUser = useCallback(async (profile: UserProfile | null) => {
    const local = await loadLocalData(profile?.id);
    let finalWeeks = local.weeks;
    let finalSettings = local.settings;

    if (profile && isSupabaseConfigured && navigator.onLine) {
      setSyncState('syncing');
      const pending = await isPendingSync(profile.id);
      const cloud = await pullCloudData(profile.id);
      if (cloud && (!pending || cloud.updatedAt > local.timestamp)) {
        if (cloud.weeks) finalWeeks = cloud.weeks;
        if (cloud.settings) finalSettings = cloud.settings;
        await saveLocalData(finalWeeks, finalSettings, profile.id, cloud.updatedAt || Date.now());
        await setPendingSync(profile.id, false);
        setSyncState('synced');
      } else if (pending) {
        const pushed = await pushCloudData(profile, finalWeeks, finalSettings);
        await setPendingSync(profile.id, !pushed);
        setSyncState(pushed ? 'synced' : 'pending');
      } else {
        setSyncState('synced');
      }
    } else if (profile) {
      setSyncState(navigator.onLine ? 'synced' : 'offline');
    } else {
      setSyncState('guest');
    }

    setWeeks(finalWeeks);
    setSettings(finalSettings);
    const savedWeekId = await loadCurrentWeekId();
    const matched = savedWeekId && finalWeeks.find((w) => w.id === savedWeekId);
    const latest = getLatestWeek(finalWeeks) ?? finalWeeks[0];
    setCurrentWeekId((profile ? latest : matched || latest).id);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const initialTheme = await loadTheme();
      if (!active) return;
      setTheme(initialTheme);
      document.documentElement.classList.toggle('dark', initialTheme === 'dark');
      await syncStatusBar(initialTheme);

      const session = await fetchSession();
      const profile = mapSupabaseUser(session?.user ?? null);
      if (!active) return;
      setUser(profile);
      await hydrateForUser(profile);
      if (active) setReady(true);
    })();
    return () => {
      active = false;
    };
  }, [hydrateForUser]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    void syncStatusBar(theme);
  }, [theme]);

  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const next = mapSupabaseUser(session?.user ?? null);
      setUser(next);
      void hydrateForUser(next);
    });
    return () => {
      data.subscription.unsubscribe();
    };
  }, [hydrateForUser]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const sub = CapApp.addListener('backButton', () => {
      if (dialog?.open) {
        setDialog(null);
      } else if (modal !== 'none') {
        setModal('none');
      } else {
        void CapApp.exitApp();
      }
    });
    return () => {
      void sub.then((h) => h.remove());
    };
  }, [dialog, modal]);

  useEffect(() => {
    const onOnline = () => {
      if (!user) return;
      void (async () => {
        const pending = await isPendingSync(user.id);
        if (!pending) {
          setSyncState('synced');
          return;
        }
        setSyncState('syncing');
        const ok = await pushCloudData(user, weeks, settings);
        await setPendingSync(user.id, !ok);
        setSyncState(ok ? 'synced' : 'pending');
      })();
    };
    const onOffline = () => {
      if (user) setSyncState('offline');
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [user, weeks, settings]);

  const handleToggleTheme = () => {
    void hapticTap('light');
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    void saveTheme(next);
  };

  const handleSelectWeek = (weekId: string) => {
    void hapticTap('light');
    setCurrentWeekId(weekId);
    void saveCurrentWeekId(weekId);
  };

  const handleStepWeek = (delta: -1 | 1) => {
    const idx = weeks.findIndex((w) => w.id === currentWeek.id);
    const next = weeks[idx + delta];
    if (next) handleSelectWeek(next.id);
  };

  const handleCreateWeek = () => {
    void hapticTap('medium');
    const latest = weeks[weeks.length - 1];
    const nextStart = latest?.startDate ? addDaysIso(latest.startDate, 7) : getMondayIso();
    const newWeek: Week = {
      id: createId('week'),
      name: `Tuần ${weeks.length + 1}`,
      startDate: nextStart,
      rate: 0,
      shifts: []
    };
    const nextWeeks = [...weeks, newWeek];
    setWeeks(nextWeeks);
    setCurrentWeekId(newWeek.id);
    void saveCurrentWeekId(newWeek.id);
    void persistState(nextWeeks, settings, user);
    notify(newWeek.name, 'success');
  };

  const handleSaveWeekMeta = (name: string, startDate: string) => {
    const nextWeeks = weeks.map((w) => (w.id === currentWeek.id ? { ...w, name, startDate } : w));
    setWeeks(nextWeeks);
    void persistState(nextWeeks, settings, user);
    setModal('none');
    notify(txt.save, 'success');
  };

  const handleDeleteWeek = (weekId: string) => {
    const target = weeks.find((w) => w.id === weekId);
    if (!target) return;
    setDialog({
      open: true,
      title: txt.delete,
      message: txt.confirmDeleteWeek,
      detail: target.name,
      confirmLabel: txt.delete,
      cancelLabel: txt.cancel,
      danger: true,
      onConfirm: () => {
        const prevWeeks = weeks;
        const prevId = currentWeekId;
        const filtered = weeks.filter((w) => w.id !== weekId);
        const nextWeeks = normalizeWeeks(filtered);
        setWeeks(nextWeeks);
        const fallback = getLatestWeek(nextWeeks) ?? nextWeeks[0];
        setCurrentWeekId(fallback.id);
        void saveCurrentWeekId(fallback.id);
        void persistState(nextWeeks, settings, user);
        setModal('none');
        setDialog(null);
        void hapticNotify('warning');
        notify(target.name, 'default', {
          label: txt.undo,
          onAction: () => {
            setWeeks(prevWeeks);
            setCurrentWeekId(prevId);
            void persistState(prevWeeks, settings, user);
            setToast(null);
          }
        });
      }
    });
  };

  const handleSaveShift = (shift: Shift, isEdit: boolean) => {
    const nextWeeks = weeks.map((w) => {
      if (w.id !== currentWeek.id) return w;
      const updated = isEdit
        ? w.shifts.map((s) => (s.id === shift.id ? shift : s))
        : [...w.shifts, shift];
      return { ...w, shifts: sortShifts(updated) };
    });
    setWeeks(nextWeeks);
    void persistState(nextWeeks, settings, user);
    setModal('none');
    setEditingShift(null);
    void hapticNotify('success');
    notify(isEdit ? txt.editShift : txt.addShift, 'success');
  };

  const handleDeleteShift = (shift: Shift) => {
    setDialog({
      open: true,
      title: txt.deleteShift,
      message: txt.confirmDeleteShift,
      detail: `${shift.workplace} · ${shift.start} – ${shift.end}`,
      confirmLabel: txt.delete,
      cancelLabel: txt.cancel,
      danger: true,
      onConfirm: () => {
        const prevWeeks = weeks;
        const nextWeeks = weeks.map((w) =>
          w.id === currentWeek.id ? { ...w, shifts: w.shifts.filter((s) => s.id !== shift.id) } : w
        );
        setWeeks(nextWeeks);
        void persistState(nextWeeks, settings, user);
        setModal('none');
        setEditingShift(null);
        setDialog(null);
        void hapticNotify('warning');
        notify(txt.deleteShift, 'default', {
          label: txt.undo,
          onAction: () => {
            setWeeks(prevWeeks);
            void persistState(prevWeeks, settings, user);
            setToast(null);
          }
        });
      }
    });
  };

  const handleUpdateSettings = (nextSettings: AppSettings) => {
    const normalized = normalizeSettings(nextSettings);
    setSettings(normalized);
    void persistState(weeks, normalized, user);
  };

  const handleImportJson = async (file: File) => {
    const text = await file.text();
    const parsed = parseJsonBackup(text);
    if (!parsed) {
      notify('Invalid JSON backup', 'error');
      return;
    }
    setDialog({
      open: true,
      title: txt.importJson,
      message: txt.confirmRestore,
      confirmLabel: txt.save,
      cancelLabel: txt.cancel,
      onConfirm: () => {
        const nextWeeks = normalizeWeeks(parsed.weeks);
        const nextSettings = parsed.settings ? normalizeSettings(parsed.settings) : settings;
        setWeeks(nextWeeks);
        setSettings(nextSettings);
        const latest = getLatestWeek(nextWeeks) ?? nextWeeks[0];
        setCurrentWeekId(latest.id);
        void persistState(nextWeeks, nextSettings, user);
        setDialog(null);
        notify(txt.importJson, 'success');
      }
    });
  };

  if (!ready) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-[var(--bg)]">
        <div className="w-8 h-8 rounded-full border-2 border-[var(--outline-variant)] border-t-[var(--primary)] animate-spin" />
      </div>
    );
  }

  return (
    <>
      <DashboardScreen
        weeks={weeks}
        currentWeek={currentWeek}
        settings={settings}
        theme={theme}
        user={user}
        syncState={syncState}
        onToggleTheme={handleToggleTheme}
        onOpenAccount={() => {
          void hapticTap('light');
          setModal(user ? 'profile' : 'auth');
        }}
        onSelectWeek={handleSelectWeek}
        onStepWeek={handleStepWeek}
        onCreateWeek={handleCreateWeek}
        onEditWeek={() => {
          void hapticTap('light');
          setModal('editWeek');
        }}
        onAddShift={() => {
          void hapticTap('medium');
          setEditingShift(null);
          setModal('shift');
        }}
        onEditShift={(shift) => {
          void hapticTap('light');
          setEditingShift(shift);
          setModal('shift');
        }}
        onOpenSlip={() => {
          void hapticTap('light');
          setModal('slip');
        }}
        onOpenAnalytics={() => {
          void hapticTap('light');
          setModal('analytics');
        }}
      />

      <ShiftSheet
        open={modal === 'shift'}
        editingShift={editingShift}
        settings={settings}
        onClose={() => {
          setModal('none');
          setEditingShift(null);
        }}
        onSave={handleSaveShift}
        onDelete={handleDeleteShift}
      />

      <EditWeekSheet
        open={modal === 'editWeek'}
        week={currentWeek}
        settings={settings}
        onClose={() => setModal('none')}
        onSave={handleSaveWeekMeta}
        onDelete={() => handleDeleteWeek(currentWeek.id)}
      />

      <AnalyticsSheet
        open={modal === 'analytics'}
        weeks={weeks}
        currentWeek={currentWeek}
        settings={settings}
        onClose={() => setModal('none')}
        onJumpToWeek={(id) => {
          handleSelectWeek(id);
          setModal('none');
        }}
        onDeleteWeek={handleDeleteWeek}
        onExportJson={() => {
          void exportJsonBackup(weeks, settings).then((f) => notify(f, 'success'));
        }}
        onImportJson={(file) => {
          void handleImportJson(file);
        }}
        onExportCsv={() => {
          void exportAllWeeksCsv(weeks, settings).then((f) => notify(f, 'success'));
        }}
      />

      <PaySlipSheet
        open={modal === 'slip'}
        week={currentWeek}
        settings={settings}
        onClose={() => setModal('none')}
        onNotify={(msg, tone) => notify(msg, tone)}
      />

      <AuthSheet
        open={modal === 'auth'}
        settings={settings}
        onClose={() => setModal('none')}
        onAuthenticated={(profile) => {
          setUser(profile);
          void hydrateForUser(profile);
          notify(txt.signIn, 'success');
        }}
        onNotify={(msg, tone) => notify(msg, tone)}
      />

      <ProfileSheet
        open={modal === 'profile'}
        user={user}
        weeks={weeks}
        currentWeek={currentWeek}
        settings={settings}
        onClose={() => setModal('none')}
        onUpdateSettings={handleUpdateSettings}
        onUpdateUsername={(username) => {
          if (!user) return;
          const updated = { ...user, username };
          setUser(updated);
          void persistState(weeks, settings, updated);
          notify(`@${username}`, 'success');
        }}
        onOpenAuth={() => setModal('auth')}
        onSignOut={() => {
          void (async () => {
            await signOutAccount();
            setUser(null);
            setModal('none');
            await hydrateForUser(null);
            notify(txt.signOut);
          })();
        }}
        onDeleteAccount={() => {
          if (!user) return;
          setDialog({
            open: true,
            title: txt.deleteAccount,
            message: txt.confirmDeleteAccount,
            confirmLabel: txt.delete,
            cancelLabel: txt.cancel,
            danger: true,
            onConfirm: () => {
              const uid = user.id;
              void (async () => {
                await deleteAccountData(uid);
                await clearUserCache(uid);
                setUser(null);
                setDialog(null);
                setModal('none');
                await hydrateForUser(null);
                notify(txt.deleteAccount);
              })();
            }
          });
        }}
        onNotify={(msg, tone) => notify(msg, tone)}
      />

      <BottomSheet
        open={Boolean(dialog?.open)}
        onClose={() => setDialog(null)}
        title={dialog?.title ?? ''}
        closeLabel={txt.close}
        footer={
          <div className="flex items-center gap-2">
            {!dialog?.alertOnly ? (
              <Button variant="outline" className="flex-1" onClick={() => setDialog(null)}>
                {dialog?.cancelLabel ?? txt.cancel}
              </Button>
            ) : null}
            <Button
              variant={dialog?.danger ? 'danger' : 'primary'}
              className="flex-1"
              onClick={() => dialog?.onConfirm?.()}
            >
              {dialog?.confirmLabel ?? txt.save}
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-2">
          <p className="text-[14px] text-[var(--on-surface)]">{dialog?.message}</p>
          {dialog?.detail ? (
            <p className="font-mono text-[12px] text-[var(--on-surface-variant)] bg-[var(--surface-low)] border border-[var(--outline-variant)]/60 rounded-[10px] px-3 py-2">
              {dialog.detail}
            </p>
          ) : null}
        </div>
      </BottomSheet>

      {toast ? (
        <div className="fixed top-safe left-0 right-0 z-[60] flex justify-center px-4 pointer-events-none">
          <div
            className={cn(
              'pointer-events-auto flex items-center gap-3 rounded-full px-4 py-2.5 shadow-lg border text-[13px] font-medium max-w-[400px] animate-fade-in',
              toast.tone === 'error'
                ? 'bg-[var(--error-container)] text-[var(--on-error-container)] border-[var(--error)]/30'
                : toast.tone === 'success'
                  ? 'bg-[var(--secondary-container)] text-[var(--on-secondary-container)] border-[var(--secondary)]/30'
                  : 'bg-[var(--on-surface)] text-[var(--bg)] border-transparent'
            )}
          >
            <span className="truncate">{toast.message}</span>
            {toast.actionLabel && toast.onAction ? (
              <button
                type="button"
                onClick={toast.onAction}
                className="font-bold underline shrink-0 cursor-pointer"
              >
                {toast.actionLabel}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}

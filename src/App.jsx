import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Check, Loader2 } from 'lucide-react';
import { SplashIntro } from '@/components/SplashIntro';
import { BottomBar, HoldConfirmButton, INPUT_CLASS, PasswordField, SelectField, SheetModal, TabHeader, ToastBar, closeTopSheet, ensureKeyboardTracker } from '@/components/ui/primitives';
import {
  GOAL_DAY_OPTIONS,
  WORKPLACE_PALETTES,
  addDaysIso,
  createId,
  formatDateDigitsInput,
  formatHoursLong,
  formatIsoToDisplay,
  formatMoney,
  formatNumberInput,
  formatWeekName,
  getFirstUnusedPaletteId,
  getLatestWeek,
  getMondayIso,
  getTodayIso,
  getWeekTotals,
  getWorkplaceColor,
  normalizeState,
  parseNumericInput,
  parseSmartDate,
  resolvePaletteId,
  slugify,
  sortShifts,
  validateBackupJson
} from '@/lib/core';
import { t } from '@/lib/i18n';
import {
  bindAppUrlOpen,
  bindBackButton,
  clearTempCache,
  copyPngDataUrl,
  downloadPngDataUrl,
  sharePngDataUrl,
  shareTextFile,
  syncStatusBar
} from '@/lib/native';
import {
  isPendingSync,
  loadAppState,
  loadCurrentWeekId,
  loadLang,
  loadTheme,
  saveAppState,
  saveCurrentWeekId,
  saveLang,
  saveTheme
} from '@/lib/storage';
import {
  changeUserPassword,
  deleteAccountAndData,
  deleteAvatarImage,
  handleAuthCallbackUrl,
  isSupabaseReady,
  mapAuthUser,
  pullCloudState,
  pushCloudState,
  registerCredentials,
  restoreSession,
  sendPasswordReset,
  signInCredentials,
  signInGoogle,
  signOutAccount,
  supabase,
  updateUsername,
  uploadAvatarImage,
  verifyPasswordResetOtp
} from '@/lib/supabase';
import {
  APP_VERSION,
  cancelAppUpdate,
  checkForAppUpdate,
  installAppUpdate
} from '@/lib/updater';
import { AnalyticsView } from '@/views/AnalyticsView';
import { DashboardView } from '@/views/DashboardView';
import { ProfileView } from '@/views/ProfileView';
import { ShiftFormView } from '@/views/ShiftFormView';

const AuthView = lazy(() => import('@/views/AuthView').then((m) => ({ default: m.AuthView })));
const PaySlipSheet = lazy(() => import('@/views/PaySlipView').then((m) => ({ default: m.PaySlipSheet })));
const AvatarCropModal = lazy(() => import('@/components/AvatarCropModal').then((m) => ({ default: m.AvatarCropModal })));
const DevToolsModal = lazy(() => import('@/components/DevToolsModal').then((m) => ({ default: m.DevToolsModal })));
const LegalModal = lazy(() => import('@/components/LegalModal').then((m) => ({ default: m.LegalModal })));
const UpdateModal = lazy(() => import('@/components/UpdateModal').then((m) => ({ default: m.UpdateModal })));

function LazyMount({ active, children }) {
  const [ever, setEver] = useState(active);
  useEffect(() => {
    if (active) setEver(true);
  }, [active]);
  if (!ever) return null;
  return <Suspense fallback={null}>{children}</Suspense>;
}

const AVATAR_STORAGE_PREFIX = 'st_user_avatar_';

function getAvatarStorageKey(userId) {
  return `${AVATAR_STORAGE_PREFIX}${userId || 'guest'}`;
}

function loadAvatarForUser(userId) {
  try {
    return localStorage.getItem(getAvatarStorageKey(userId)) || '';
  } catch {
    return '';
  }
}

function saveAvatarForUser(userId, dataUrl) {
  try {
    const key = getAvatarStorageKey(userId);
    if (dataUrl) localStorage.setItem(key, dataUrl);
    else localStorage.removeItem(key);
  } catch {
    return;
  }
}

const TAB_ORDER = { dashboard: 0, analytics: 1, profile: 2 };

function readImageAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Read failed'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });
}

export function App() {
  const [ready, setReady] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [switchingAccount, setSwitchingAccount] = useState(false);
  const [view, setView] = useState('dashboard');
  const [viewKey, setViewKey] = useState(0);
  const [navDir, setNavDir] = useState(1);
  const [theme, setTheme] = useState(() => (typeof document !== 'undefined' && document.documentElement.classList.contains('dark') ? 'dark' : 'light'));
  const [user, setUser] = useState(null);
  const [syncState, setSyncState] = useState('guest');
  const [state, setState] = useState(() => normalizeState(null, 'vi'));
  const [currentWeekId, setCurrentWeekId] = useState('');
  const [editingShift, setEditingShift] = useState(null);
  const [avatarDataUrl, setAvatarDataUrl] = useState('');

  const [dialog, setDialog] = useState(null);
  const [shiftSheetOpen, setShiftSheetOpen] = useState(false);
  const [paySlipOpen, setPaySlipOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [editWeekOpen, setEditWeekOpen] = useState(false);
  const [allWeeksOpen, setAllWeeksOpen] = useState(false);
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [cropSrc, setCropSrc] = useState('');
  const [wpModal, setWpModal] = useState(null);
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const [devToolsOpen, setDevToolsOpen] = useState(false);

  const [ewStart, setEwStart] = useState('');
  const [wpName, setWpName] = useState('');
  const [wpRate, setWpRate] = useState('');
  const [wpColor, setWpColor] = useState(WORKPLACE_PALETTES[0].id);
  const [goalDays, setGoalDays] = useState(30);
  const [goalStart, setGoalStart] = useState('');
  const [goalAmount, setGoalAmount] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [resetStep, setResetStep] = useState('email');
  const [resetOtp, setResetOtp] = useState('');
  const [resetPw1, setResetPw1] = useState('');
  const [resetPw2, setResetPw2] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [resetCooldown, setResetCooldown] = useState(0);
  const otpRefs = useRef([]);

  const [updateInfo, setUpdateInfo] = useState(null);
  const [updateStatus, setUpdateStatus] = useState('idle');
  const [updateDownloading, setUpdateDownloading] = useState(false);
  const [updateProgress, setUpdateProgress] = useState(0);
  const [updateDownloadedBytes, setUpdateDownloadedBytes] = useState(0);
  const [updateTotalBytes, setUpdateTotalBytes] = useState(0);
  const [updateError, setUpdateError] = useState('');

  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);
  const stateRef = useRef(state);
  const userRef = useRef(user);
  stateRef.current = state;
  userRef.current = user;

  useEffect(() => {
    if (resetCooldown <= 0) return;
    const timer = setTimeout(() => setResetCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(timer);
  }, [resetCooldown]);

  const currentWeek = state.weeks.find((w) => w.id === currentWeekId) || getLatestWeek(state.weeks) || state.weeks[0];
  const txt = t(state.settings.language);
  const cur = state.settings.currency;

  const showToast = useCallback((message, actionLabel = '', onAction = null, tone = 'default') => {
    const duration = actionLabel ? 4200 : 2200;
    clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now() + Math.random(), message, actionLabel, onAction, tone, duration });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, duration);
  }, []);

  const closeAllOverlays = useCallback(() => {
    setDialog(null);
    setShiftSheetOpen(false);
    setPaySlipOpen(false);
    setAuthOpen(false);
    setEditWeekOpen(false);
    setAllWeeksOpen(false);
    setAvatarModalOpen(false);
    setCropSrc('');
    setWpModal(null);
    setGoalModalOpen(false);
    setResetModalOpen(false);
    setLegalModalOpen(false);
    setDevToolsOpen(false);
    setResetEmail('');
    setResetStep('email');
    setResetOtp('');
    setResetPw1('');
    setResetPw2('');
    setResetBusy(false);
  }, []);

  const navigate = useCallback((nextView) => {
    closeAllOverlays();
    setEditingShift(null);
    setView((prev) => {
      const prevIdx = TAB_ORDER[prev];
      const nextIdx = TAB_ORDER[nextView];
      if (typeof prevIdx === 'number' && typeof nextIdx === 'number' && prevIdx !== nextIdx) {
        setNavDir(nextIdx > prevIdx ? 1 : -1);
      } else {
        setNavDir(0);
      }
      return nextView;
    });
    setViewKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [closeAllOverlays]);

  const goHomeInstant = useCallback(() => {
    closeAllOverlays();
    setEditingShift(null);
    setNavDir(0);
    setView('dashboard');
    setViewKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [closeAllOverlays]);

  const persistState = useCallback(async (nextState, overrideUser) => {
    const activeUser = overrideUser !== undefined ? overrideUser : userRef.current;
    setState(nextState);
    const normalized = await saveAppState(nextState, activeUser?.id);
    setState(normalized);
    if (!activeUser?.id || !isSupabaseReady) {
      setSyncState('guest');
      return normalized;
    }
    if (!navigator.onLine) {
      setSyncState('offline');
      return normalized;
    }
    setSyncState('syncing');
    const ok = await pushCloudState(normalized, activeUser);
    setSyncState(ok ? 'synced' : 'pending');
    return normalized;
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const [savedTheme, savedLang, savedWeekId] = await Promise.all([
        loadTheme(),
        loadLang(),
        loadCurrentWeekId()
      ]);
      if (!mounted) return;
      setTheme(savedTheme);
      document.documentElement.classList.toggle('dark', savedTheme === 'dark');
      void syncStatusBar(savedTheme);

      const sessionUser = await restoreSession();
      if (!mounted) return;
      setUser(sessionUser);
      let loaded = await loadAppState(sessionUser?.id, savedLang);
      loaded = { ...loaded, settings: { ...loaded.settings, language: savedLang } };

      if (sessionUser?.id) {
        setSyncState(navigator.onLine ? 'syncing' : 'offline');
        const cloud = await pullCloudState(sessionUser, savedLang, (syncedUser) => {
          if (mounted) setUser(syncedUser);
        });
        if (cloud) {
          loaded = cloud;
          setSyncState('synced');
        } else if (navigator.onLine) {
          setSyncState('synced');
        }
      }

      if (!mounted) return;
      setState(loaded);
      const nextAvatar = loaded.settings?.avatarDataUrl || loadAvatarForUser(sessionUser?.id);
      setAvatarDataUrl(nextAvatar);
      if (nextAvatar) saveAvatarForUser(sessionUser?.id, nextAvatar);
      const matched = savedWeekId && loaded.weeks.find((w) => w.id === savedWeekId);
      const pick = sessionUser ? getLatestWeek(loaded.weeks) : matched || getLatestWeek(loaded.weeks) || loaded.weeks[0];
      setCurrentWeekId(pick.id);
      setReady(true);

      try {
        const available = await checkForAppUpdate({ force: false });
        if (!mounted) return;
        if (available) {
          setUpdateInfo(available);
          setUpdateStatus('available');
        } else {
          setUpdateStatus('up-to-date');
        }
      } catch {
        if (mounted) setUpdateStatus('idle');
      }
    })();

    const sub = supabase
      ? supabase.auth.onAuthStateChange((_ev, session) => {
          setUser(mapAuthUser(session?.user || null));
        })
      : null;

    bindAppUrlOpen((rawUrl) => {
      void (async () => {
        try {
          const signed = await handleAuthCallbackUrl(rawUrl);
          if (!signed) return;
          setUser(signed);
          setSyncState(navigator.onLine ? 'syncing' : 'offline');
          const lang = stateRef.current.settings.language;
          const cloud = await pullCloudState(signed, lang, (syncedUser) => {
            setUser(syncedUser);
          });
          const next = cloud || (await loadAppState(signed.id, lang));
          setState(next);
          setCurrentWeekId((getLatestWeek(next.weeks) || next.weeks[0]).id);
          setSyncState(navigator.onLine ? 'synced' : 'offline');
          navigate('dashboard');
        } catch (err) {
          showToast(err.message || 'Auth error', '', null, 'error');
        }
      })();
    });

    const onOnline = () => {
      const activeUser = userRef.current;
      if (!activeUser?.id) return;
      void (async () => {
        if (await isPendingSync(activeUser.id)) {
          setSyncState('syncing');
          const ok = await pushCloudState(stateRef.current, activeUser);
          setSyncState(ok ? 'synced' : 'pending');
        } else {
          setSyncState('synced');
        }
      })();
    };
    const onOffline = () => {
      if (userRef.current?.id) setSyncState('offline');
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      mounted = false;
      clearTimeout(toastTimerRef.current);
      sub?.data?.subscription?.unsubscribe();
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [navigate, showToast]);

  useEffect(() => {
    ensureKeyboardTracker();
    bindBackButton(() => {
      if (updateInfo) {
        if (!updateDownloading) {
          setUpdateInfo(null);
          setUpdateError('');
          setUpdateProgress(0);
          setUpdateDownloadedBytes(0);
          setUpdateTotalBytes(0);
        }
        return true;
      }
      if (closeTopSheet()) {
        return true;
      }
      if (dialog) {
        setDialog(null);
        return true;
      }
      if (resetModalOpen) {
        setResetModalOpen(false);
        setResetEmail('');
        setResetStep('email');
        setResetOtp('');
        setResetPw1('');
        setResetPw2('');
        setResetBusy(false);
        return true;
      }
      if (legalModalOpen) {
        setLegalModalOpen(false);
        return true;
      }
      if (
        editWeekOpen
        || allWeeksOpen
        || avatarModalOpen
        || cropSrc
        || wpModal
        || goalModalOpen
        || devToolsOpen
      ) {
        closeAllOverlays();
        return true;
      }
      if (paySlipOpen) {
        setPaySlipOpen(false);
        return true;
      }
      if (shiftSheetOpen) {
        setShiftSheetOpen(false);
        setEditingShift(null);
        return true;
      }
      if (authOpen) {
        setAuthOpen(false);
        return true;
      }
      if (view !== 'dashboard') {
        navigate('dashboard');
        return true;
      }
      if (window.scrollY > 40) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return true;
      }
      return false;
    });
  }, [
    allWeeksOpen,
    authOpen,
    avatarModalOpen,
    closeAllOverlays,
    cropSrc,
    devToolsOpen,
    dialog,
    editWeekOpen,
    goalModalOpen,
    legalModalOpen,
    navigate,
    paySlipOpen,
    resetModalOpen,
    shiftSheetOpen,
    updateDownloading,
    updateInfo,
    view,
    wpModal
  ]);

  const handleToggleTheme = useCallback((event) => {
    const next = theme === 'dark' ? 'light' : 'dark';
    const apply = () => {
      document.documentElement.classList.toggle('dark', next === 'dark');
      setTheme(next);
    };
    const persistSideEffects = () => {
      void saveTheme(next);
      void syncStatusBar(next);
    };
    const btn = event?.currentTarget;
    if (typeof document.startViewTransition !== 'function' || !btn || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      apply();
      persistSideEffects();
      return;
    }
    const rect = btn.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );
    document.documentElement.classList.add('theme-snap');
    const transition = document.startViewTransition(apply);
    void transition.ready
      .then(() => {
        document.documentElement.classList.remove('theme-snap');
        document.documentElement.animate(
          {
            clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${maxRadius}px at ${x}px ${y}px)`]
          },
          {
            duration: 880,
            easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
            fill: 'forwards',
            pseudoElement: '::view-transition-new(root)'
          }
        );
      })
      .catch(() => {
        document.documentElement.classList.remove('theme-snap');
      });
    void transition.finished.finally(() => {
      document.documentElement.classList.remove('theme-snap');
      persistSideEffects();
    });
  }, [theme]);

  const handleStepWeek = (delta) => {
    const idx = state.weeks.findIndex((w) => w.id === currentWeek.id);
    const next = state.weeks[idx + delta];
    if (!next) return;
    setCurrentWeekId(next.id);
    void saveCurrentWeekId(next.id);
  };

  const handleSelectWeek = (wid) => {
    setCurrentWeekId(wid);
    setAllWeeksOpen(false);
    void saveCurrentWeekId(wid);
    if (view !== 'dashboard') navigate('dashboard');
  };

  const handleNewWeek = () => {
    const last = state.weeks[state.weeks.length - 1];
    const startDate = last?.startDate ? addDaysIso(last.startDate, 7) : getMondayIso();
    const w = { id: createId('week'), name: `Week ${state.weeks.length + 1}`, startDate, shifts: [] };
    const next = { ...state, weeks: [...state.weeks, w] };
    setCurrentWeekId(w.id);
    void saveCurrentWeekId(w.id);
    void persistState(next);
  };

  const handleOpenEditWeek = () => {
    setEwStart(formatIsoToDisplay(currentWeek.startDate));
    setEditWeekOpen(true);
  };

  const handleSaveEditWeek = (e) => {
    e.preventDefault();
    const parsed = parseSmartDate(ewStart);
    if (!parsed) {
      showToast(txt.invalidDate, '', null, 'error');
      return;
    }
    const next = {
      ...state,
      weeks: state.weeks.map((w) => (w.id === currentWeek.id ? { ...w, startDate: parsed } : w))
    };
    setEditWeekOpen(false);
    void persistState(next);
  };

  const handleDeleteWeek = (wid) => {
    if (state.weeks.length <= 1) return;
    const found = state.weeks.find((w) => w.id === wid);
    if (!found) return;
    setEditWeekOpen(false);
    setDialog({
      title: txt.delete,
      message: txt.confirmDeleteWeek,
      confirmLabel: txt.delete,
      danger: true,
      onConfirm: () => {
        const snapshot = stateRef.current.weeks.map((w) => ({ ...w, shifts: [...w.shifts] }));
        const remaining = normalizeState(
          { ...stateRef.current, weeks: stateRef.current.weeks.filter((w) => w.id !== wid) },
          stateRef.current.settings.language
        ).weeks;
        const next = { ...stateRef.current, weeks: remaining };
        const nextId = (getLatestWeek(remaining) || remaining[0]).id;
        setCurrentWeekId(nextId);
        setDialog(null);
        void saveCurrentWeekId(nextId);
        void persistState(next);
        showToast(txt.deletedToast, txt.undo, () => {
          const restored = { ...stateRef.current, weeks: snapshot };
          setCurrentWeekId(found.id);
          void saveCurrentWeekId(found.id);
          void persistState(restored);
        });
      }
    });
  };

  const handleSaveShift = (shift) => {
    const settings = {
      ...state.settings,
      workplaces: [...state.settings.workplaces],
      workplaceRates: { ...state.settings.workplaceRates }
    };
    if (!settings.workplaces.includes(shift.workplace)) {
      settings.workplaces.push(shift.workplace);
      settings.workplaceRates[shift.workplace] = shift.rate;
      if (!settings.defaultWorkplace) settings.defaultWorkplace = shift.workplace;
    }
    const nextWeeks = state.weeks.map((w) => {
      if (w.id !== currentWeek.id) return w;
      const list = editingShift
        ? w.shifts.map((s) => (s.id === editingShift.id ? shift : s))
        : [...w.shifts, shift];
      return { ...w, shifts: sortShifts(list) };
    });
    void persistState({ ...state, settings, weeks: nextWeeks });
    setShiftSheetOpen(false);
    setEditingShift(null);
  };

  const handleDeleteShift = (shift) => {
    const weekId = currentWeek.id;
    setDialog({
      title: txt.deleteShift,
      message: txt.confirmDeleteShift,
      confirmLabel: txt.delete,
      danger: true,
      onConfirm: () => {
        const weekSnapshot = stateRef.current.weeks.find((w) => w.id === weekId);
        const shiftSnapshot = weekSnapshot ? [...weekSnapshot.shifts] : [];
        const nextWeeks = stateRef.current.weeks.map((w) =>
          w.id === weekId ? { ...w, shifts: w.shifts.filter((s) => s.id !== shift.id) } : w
        );
        setDialog(null);
        void persistState({ ...stateRef.current, weeks: nextWeeks });
        setShiftSheetOpen(false);
        setEditingShift(null);
        showToast(txt.deletedToast, txt.undo, () => {
          const restoredWeeks = stateRef.current.weeks.map((w) =>
            w.id === weekId ? { ...w, shifts: sortShifts(shiftSnapshot) } : w
          );
          void persistState({ ...stateRef.current, weeks: restoredWeeks });
        });
      }
    });
  };

  const handleOpenWpModal = (origName) => {
    if (origName) {
      setWpModal({ origName });
      setWpName(origName);
      setWpRate(formatNumberInput(state.settings.workplaceRates[origName] || 0));
      const existing = resolvePaletteId(state.settings.workplaceColors?.[origName]);
      setWpColor(existing || getWorkplaceColor(origName, state.settings).id);
    } else {
      setWpModal({ origName: '' });
      setWpName('');
      setWpRate('');
      setWpColor(getFirstUnusedPaletteId(state.settings.workplaces, state.settings.workplaceColors));
    }
  };

  const handleSaveWp = (e) => {
    e.preventDefault();
    const clean = wpName.trim().slice(0, 60);
    if (!clean) return;
    const rate = parseNumericInput(wpRate);
    const orig = wpModal?.origName || '';
    const settings = {
      ...state.settings,
      workplaces: [...state.settings.workplaces],
      workplaceRates: { ...state.settings.workplaceRates },
      workplaceColors: { ...(state.settings.workplaceColors || {}) }
    };
    const normalizedColors = {};
    for (const wp of settings.workplaces) {
      normalizedColors[wp] = resolvePaletteId(settings.workplaceColors[wp]) || getWorkplaceColor(wp, state.settings).id;
    }
    const previousColor = orig ? normalizedColors[orig] || getWorkplaceColor(orig, state.settings).id : '';
    let nextWeeks = state.weeks;
    if (orig && orig !== clean) {
      settings.workplaces = settings.workplaces.map((x) => (x === orig ? clean : x));
      delete settings.workplaceRates[orig];
      delete normalizedColors[orig];
      if (settings.defaultWorkplace === orig) settings.defaultWorkplace = clean;
      nextWeeks = state.weeks.map((w) => ({
        ...w,
        shifts: w.shifts.map((s) => (s.workplace === orig ? { ...s, workplace: clean } : s))
      }));
    } else if (!settings.workplaces.includes(clean)) {
      settings.workplaces.push(clean);
    }
    const conflictWp = settings.workplaces.find((wp) => wp !== clean && normalizedColors[wp] === wpColor);
    if (conflictWp) {
      const replacement = previousColor && previousColor !== wpColor
        ? previousColor
        : getFirstUnusedPaletteId(
            settings.workplaces.filter((wp) => wp !== clean),
            { ...normalizedColors, [clean]: wpColor },
            conflictWp
          );
      normalizedColors[conflictWp] = replacement;
    }
    normalizedColors[clean] = wpColor;
    settings.workplaceColors = normalizedColors;
    settings.workplaceRates[clean] = rate;
    if (!settings.defaultWorkplace) settings.defaultWorkplace = clean;
    setWpModal(null);
    void persistState({ ...state, settings, weeks: nextWeeks });
  };

  const handleOpenGoalModal = () => {
    const savedDays = GOAL_DAY_OPTIONS.includes(Number(state.settings.goalDays))
      ? Number(state.settings.goalDays)
      : 30;
    setGoalDays(savedDays);
    const hasGoal = Number(state.settings.goalAmount) > 0;
    setGoalStart(formatIsoToDisplay(hasGoal ? state.settings.goalStartDate || getTodayIso() : getTodayIso()));
    setGoalAmount(formatNumberInput(state.settings.goalAmount || 0));
    setGoalModalOpen(true);
  };

  const handleSaveGoal = (e) => {
    e.preventDefault();
    const parsedStart = parseSmartDate(goalStart);
    if (!parsedStart) {
      showToast(txt.invalidDate, '', null, 'error');
      return;
    }
    const next = {
      ...state,
      settings: {
        ...state.settings,
        goalDays: GOAL_DAY_OPTIONS.includes(Number(goalDays)) ? Number(goalDays) : 30,
        goalStartDate: parsedStart,
        goalAmount: parseNumericInput(goalAmount)
      }
    };
    setGoalModalOpen(false);
    void persistState(next);
  };

  const handleImportJson = async (file) => {
    const parsed = validateBackupJson(await file.text(), state.settings.language);
    if (!parsed) {
      showToast(txt.invalidJson, '', null, 'error');
      return;
    }
    setDialog({
      title: txt.importJson,
      message: txt.confirmRestore,
      confirmLabel: txt.save,
      onConfirm: () => {
        const nextId = (getLatestWeek(parsed.weeks) || parsed.weeks[0]).id;
        setCurrentWeekId(nextId);
        setDialog(null);
        void saveCurrentWeekId(nextId);
        void persistState(parsed);
        showToast(txt.restoredToast, '', null, 'success');
      }
    });
  };

  const handleSubmitAuth = async ({ mode, email, password, agreed }) => {
    try {
      if (mode === 'register') {
        if (!agreed) {
          showToast(txt.agreeTerms, '', null, 'error');
          return;
        }
        const created = await registerCredentials(email, password);
        if (created) {
          setSwitchingAccount(true);
          goHomeInstant();
          try {
            setUser(created);
            const loaded = await loadAppState(created.id, state.settings.language);
            setState(loaded);
            setCurrentWeekId((getLatestWeek(loaded.weeks) || loaded.weeks[0]).id);
          } finally {
            setSwitchingAccount(false);
          }
        } else {
          showToast('Kiểm tra email để xác nhận tài khoản', '', null, 'success');
        }
        return;
      }
      const signed = await signInCredentials(email, password);
      if (signed) {
        setSwitchingAccount(true);
        goHomeInstant();
        try {
          setUser(signed);
          const cloud = await pullCloudState(signed, state.settings.language, (syncedUser) => {
            setUser(syncedUser);
          });
          const loaded = cloud || (await loadAppState(signed.id, state.settings.language));
          setState(loaded);
          const nextAvatar = loaded.settings?.avatarDataUrl || loadAvatarForUser(signed.id);
          setAvatarDataUrl(nextAvatar);
          if (nextAvatar) saveAvatarForUser(signed.id, nextAvatar);
          setCurrentWeekId((getLatestWeek(loaded.weeks) || loaded.weeks[0]).id);
          setSyncState(navigator.onLine ? 'synced' : 'offline');
        } finally {
          setSwitchingAccount(false);
        }
      }
    } catch (err) {
      showToast(err.message || 'Auth error', '', null, 'error');
    }
  };

  const lang = state.settings.language;

  if (!ready || !currentWeek) {
    return <div className="min-h-[100dvh] bg-bg" />;
  }

  const todayStr = new Date().toLocaleDateString(lang === 'en' ? 'en-US' : lang === 'ja' ? 'ja-JP' : 'vi-VN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-[100dvh] bg-bg text-on-surface flex flex-col overflow-x-clip">
        <TabHeader
          title={txt.appName}
          subtitle={todayStr}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          logoHidden={showSplash}
        />
        <AnimatePresence mode="wait" custom={navDir}>
          {view === 'dashboard' && (
            <DashboardView
              key={`dashboard-${viewKey}`}
              direction={navDir}
              state={state}
              currentWeek={currentWeek}
              onEditWeek={handleOpenEditWeek}
              onNewWeek={handleNewWeek}
              onDeleteWeek={() => handleDeleteWeek(currentWeek.id)}
              onOpenAllWeeks={() => setAllWeeksOpen(true)}
              onStepWeek={handleStepWeek}
              onOpenPaySlip={() => {
                setPaySlipOpen(true);
              }}
              onAddShift={() => {
                setEditingShift(null);
                setShiftSheetOpen(true);
              }}
              onEditShift={(s) => {
                setEditingShift(s);
                setShiftSheetOpen(true);
              }}
              onDeleteShift={handleDeleteShift}
            />
          )}

          {view === 'analytics' && (
            <AnalyticsView
              key={`analytics-${viewKey}`}
              direction={navDir}
              state={state}
              onOpenWeek={handleSelectWeek}
            />
          )}

          {view === 'profile' && (
            <ProfileView
              key={`profile-${viewKey}`}
              direction={navDir}
              state={state}
              user={user}
              syncState={syncState}
              avatarDataUrl={avatarDataUrl}
              onOpenAuth={() => setAuthOpen(true)}
              onExportJson={() => {
                const name = `SalaryTracker_Backup_${new Date().toISOString().slice(0, 10)}.json`;
                void shareTextFile(name, JSON.stringify({ version: '3.5', ...state }, null, 2), 'application/json');
                showToast(name, '', null, 'success');
              }}
              onImportJson={handleImportJson}
              onSaveUsername={(val) => {
                if (!user) return;
                void (async () => {
                  try {
                    setSyncState(navigator.onLine ? 'syncing' : 'offline');
                    const updated = await updateUsername(val, stateRef.current, user);
                    if (updated) setUser(updated);
                    setSyncState(navigator.onLine ? 'synced' : 'offline');
                  } catch (err) {
                    setSyncState(navigator.onLine ? 'pending' : 'offline');
                    showToast(err.message || 'Error', '', null, 'error');
                  }
                })();
              }}
              onOpenAvatarPicker={() => setAvatarModalOpen(true)}
              onOpenGoalModal={handleOpenGoalModal}
              onSetLang={(lang) => {
                void saveLang(lang);
                void persistState({ ...state, settings: { ...state.settings, language: lang } });
              }}
              onSetCurrency={(currency) => {
                void persistState({ ...state, settings: { ...state.settings, currency } });
              }}
              onOpenWpModal={handleOpenWpModal}
              onSetDefaultWp={(wp) => {
                void persistState({ ...state, settings: { ...state.settings, defaultWorkplace: wp } });
              }}
              onDeleteWp={(wp) => {
                if (stateRef.current.settings.workplaces.length <= 1) return;
                setDialog({
                  title: txt.delete,
                  message: txt.confirmDeleteWorkplace,
                  confirmLabel: txt.delete,
                  danger: true,
                  onConfirm: () => {
                    const curState = stateRef.current;
                    if (curState.settings.workplaces.length <= 1) {
                      setDialog(null);
                      return;
                    }
                    const prevSettings = {
                      workplaces: [...curState.settings.workplaces],
                      workplaceRates: { ...curState.settings.workplaceRates },
                      workplaceColors: { ...(curState.settings.workplaceColors || {}) },
                      defaultWorkplace: curState.settings.defaultWorkplace
                    };
                    const nextWorkplaces = curState.settings.workplaces.filter((x) => x !== wp);
                    const nextRates = { ...curState.settings.workplaceRates };
                    const nextColors = { ...(curState.settings.workplaceColors || {}) };
                    delete nextRates[wp];
                    delete nextColors[wp];
                    const nextDefault = curState.settings.defaultWorkplace === wp ? nextWorkplaces[0] || '' : curState.settings.defaultWorkplace;
                    setDialog(null);
                    void persistState({
                      ...curState,
                      settings: {
                        ...curState.settings,
                        workplaces: nextWorkplaces,
                        workplaceRates: nextRates,
                        workplaceColors: nextColors,
                        defaultWorkplace: nextDefault
                      }
                    });
                    showToast(txt.deletedToast, txt.undo, () => {
                      void persistState({
                        ...stateRef.current,
                        settings: {
                          ...stateRef.current.settings,
                          ...prevSettings
                        }
                      });
                    });
                  }
                });
              }}
              onChangePassword={async (currentPw, p1, p2, onDone) => {
                if (user?.hasPassword && !currentPw) {
                  showToast(txt.enterCurrentPw, '', null, 'error');
                  return;
                }
                if (p1.length < 6 || p1 !== p2) {
                  showToast(txt.pwMismatch, '', null, 'error');
                  return;
                }
                try {
                  const updated = await changeUserPassword(
                    p1,
                    currentPw,
                    user?.hasPassword ? user.email : ''
                  );
                  if (updated) setUser(updated);
                  onDone();
                  showToast(txt.savedToast, '', null, 'success');
                } catch (err) {
                  showToast(err.message || 'Error', '', null, 'error');
                }
              }}
              onSignOut={() => {
                setSwitchingAccount(true);
                goHomeInstant();
                void (async () => {
                  try {
                    await signOutAccount();
                    setUser(null);
                    setSyncState('guest');
                    setAvatarDataUrl(loadAvatarForUser(null));
                    const guest = await loadAppState(null, state.settings.language);
                    setState(guest);
                    setCurrentWeekId((getLatestWeek(guest.weeks) || guest.weeks[0]).id);
                  } finally {
                    setSwitchingAccount(false);
                  }
                })();
              }}
              onDeleteAccount={() => {
                setDialog({
                  title: txt.deleteAccount,
                  message: txt.confirmDeleteAccount,
                  confirmLabel: lang === 'en' ? 'Hold to delete' : lang === 'ja' ? '長押しして削除' : 'Giữ để xóa',
                  danger: true,
                  holdToConfirm: true,
                  onConfirm: () => {
                    const uid = userRef.current?.id;
                    setDialog(null);
                    setSwitchingAccount(true);
                    goHomeInstant();
                    void (async () => {
                      try {
                        await deleteAccountAndData(uid);
                        saveAvatarForUser(uid, '');
                        setAvatarDataUrl(loadAvatarForUser(null));
                        setUser(null);
                        setSyncState('guest');
                        const guest = await loadAppState(null, stateRef.current.settings.language);
                        setState(guest);
                        setCurrentWeekId((getLatestWeek(guest.weeks) || guest.weeks[0]).id);
                      } catch (err) {
                        showToast(err.message || 'Error', '', null, 'error');
                      } finally {
                        setSwitchingAccount(false);
                      }
                    })();
                  }
                });
              }}
              appVersion={APP_VERSION}
              updateStatus={updateStatus}
              onCheckUpdate={async () => {
                setUpdateStatus('checking');
                await new Promise((resolve) => setTimeout(resolve, 3000));
                try {
                  const found = await checkForAppUpdate({ force: true });
                  if (found) {
                    setUpdateError('');
                    setUpdateProgress(0);
                    setUpdateDownloadedBytes(0);
                    setUpdateTotalBytes(0);
                    setUpdateInfo(found);
                    setUpdateStatus('available');
                    return true;
                  }
                  setUpdateStatus('up-to-date');
                  return false;
                } catch (err) {
                  setUpdateStatus('idle');
                  throw err;
                }
              }}
              onDevTapHint={(remaining) => {
                const msg =
                  state.settings.language === 'en'
                    ? `Hold ${remaining}s more to unlock Technical profile`
                    : state.settings.language === 'ja'
                      ? `あと${remaining}秒長押しで技術情報を表示`
                      : `Giữ thêm ${remaining}s nữa để mở Hồ sơ kỹ thuật`;
                showToast(msg, '', null, 'default');
              }}
              onOpenDevTools={() => {
                setDevToolsOpen(true);
              }}
            />
          )}
        </AnimatePresence>

        <BottomBar
          view={view}
          onNavigate={(next) => {
            navigate(next);
          }}
          labels={{
            home: state.settings.language === 'en' ? 'Home' : state.settings.language === 'ja' ? 'ホーム' : 'Trang chủ',
            analytics: state.settings.language === 'en' ? 'Stats' : state.settings.language === 'ja' ? '統計' : 'Thống kê',
            profile: state.settings.language === 'en' ? 'Profile' : state.settings.language === 'ja' ? '設定' : 'Hồ sơ'
          }}
        />

        <LazyMount active={paySlipOpen}>
          <PaySlipSheet
            open={paySlipOpen}
            onClose={() => setPaySlipOpen(false)}
            state={state}
            currentWeek={currentWeek}
            onCopy={(opts) => {
              void (async () => {
                const { renderPaySlipTableCanvas } = await import('@/views/PaySlipView');
                const canvas = renderPaySlipTableCanvas(state, currentWeek, {
                  ...opts,
                  theme
                });
                const fname = `ShiftTable_${slugify(formatWeekName(currentWeek, lang, state.weeks))}.png`;
                const dataUrl = canvas.toDataURL('image/png');
                const ok = await copyPngDataUrl(fname, dataUrl);
                if (ok) {
                  showToast(txt.copiedImage, '', null, 'success');
                } else {
                  showToast(txt.copyFailed, '', null, 'error');
                }
              })();
            }}
            onDownload={(opts) => {
              void (async () => {
                const { renderPaySlipTableCanvas } = await import('@/views/PaySlipView');
                const canvas = renderPaySlipTableCanvas(state, currentWeek, {
                  ...opts,
                  theme
                });
                const fname = `ShiftTable_${slugify(formatWeekName(currentWeek, lang, state.weeks))}.png`;
                const dataUrl = canvas.toDataURL('image/png');
                const ok = await downloadPngDataUrl(fname, dataUrl);
                if (ok) {
                  showToast(txt.downloadedImage, '', null, 'success');
                } else {
                  showToast(txt.downloadFailed, '', null, 'error');
                }
              })();
            }}
            onShare={(opts) => {
              void (async () => {
                const { renderPaySlipCanvas } = await import('@/views/PaySlipView');
                const canvas = renderPaySlipCanvas(state, currentWeek, {
                  ...opts,
                  theme,
                  username: user?.username || 'guest'
                });
                const fname = `PaySlip_${slugify(formatWeekName(currentWeek, lang, state.weeks))}.png`;
                await sharePngDataUrl(fname, canvas.toDataURL('image/png'));
                showToast(fname, '', null, 'success');
              })();
            }}
          />
        </LazyMount>

        <ShiftFormView
          open={shiftSheetOpen}
          state={state}
          editingShift={editingShift}
          onClose={() => {
            setShiftSheetOpen(false);
            setEditingShift(null);
          }}
          onSave={handleSaveShift}
          onDelete={handleDeleteShift}
        />

        <LazyMount active={authOpen}>
          <AuthView
          open={authOpen}
          state={state}
          onClose={() => setAuthOpen(false)}
          onSubmitAuth={handleSubmitAuth}
          onGoogleAuth={async () => {
            try {
              const signed = await signInGoogle();
              if (!signed) return;
              setSwitchingAccount(true);
              goHomeInstant();
              try {
                setUser(signed);
                setSyncState(navigator.onLine ? 'syncing' : 'offline');
                const lang = stateRef.current.settings.language;
                const cloud = await pullCloudState(signed, lang, (syncedUser) => {
                  setUser(syncedUser);
                });
                const next = cloud || (await loadAppState(signed.id, lang));
                setState(next);
                const nextAvatar = next.settings?.avatarDataUrl || loadAvatarForUser(signed.id);
                setAvatarDataUrl(nextAvatar);
                if (nextAvatar) saveAvatarForUser(signed.id, nextAvatar);
                setCurrentWeekId((getLatestWeek(next.weeks) || next.weeks[0]).id);
                setSyncState(navigator.onLine ? 'synced' : 'offline');
              } finally {
                setSwitchingAccount(false);
              }
            } catch (err) {
              if (err?.message === 'cancelled' || err?.code === 'CANCELLED') return;
              showToast(err.message || 'Error', '', null, 'error');
            }
          }}
          onOpenReset={() => {
            setResetEmail('');
            setResetStep('email');
            setResetOtp('');
            setResetPw1('');
            setResetPw2('');
            setResetBusy(false);
            setResetModalOpen(true);
          }}
          onOpenLegal={() => setLegalModalOpen(true)}
          />
        </LazyMount>

        <SheetModal
          open={Boolean(dialog)}
          onClose={() => setDialog(null)}
          title={dialog?.title}
          hideClose
        >
          <p className="text-[14px] text-on-surface-variant">{dialog?.message}</p>
          <footer className="flex items-center pt-2">
            {dialog?.holdToConfirm ? (
              <HoldConfirmButton
                label={dialog?.confirmLabel || txt.delete}
                onConfirm={() => dialog?.onConfirm?.()}
              />
            ) : (
              <button
                type="button"
                onClick={() => dialog?.onConfirm?.()}
                className={`w-full min-h-[44px] px-5 py-2 rounded-full text-[13px] font-semibold cursor-pointer hover:opacity-90 ${dialog?.danger ? 'bg-error text-surface' : 'bg-primary text-on-primary'}`}
              >
                {dialog?.confirmLabel || txt.save}
              </button>
            )}
          </footer>
        </SheetModal>

        <SheetModal
          open={allWeeksOpen}
          onClose={() => setAllWeeksOpen(false)}
          align="bottom"
        >
          <div className="min-h-0 flex-1 overflow-y-auto touch-pan-y overscroll-contain flex flex-col gap-2 max-h-[60dvh] no-scrollbar">
            {[...state.weeks].reverse().map((w) => {
              const wt = getWeekTotals(w, state.settings);
              const active = w.id === currentWeek.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => handleSelectWeek(w.id)}
                  className={`w-full p-3.5 rounded-[14px] border flex items-center justify-between gap-2 text-left cursor-pointer ${active ? 'bg-primary-container/50 border-primary/50' : 'bg-surface-low border-outline-variant/60 hover:bg-surface-container'}`}
                >
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold truncate">{formatWeekName(w, lang, state.weeks)}</p>
                    <p className="font-mono text-[12px] text-on-surface-variant tabular-nums">
                      {wt.shiftCount} {txt.shifts.toLowerCase()} · {formatHoursLong(wt.hours)}
                    </p>
                  </div>
                  <span className="font-mono text-[13px] font-semibold tabular-nums shrink-0">{formatMoney(wt.salary, cur)}</span>
                </button>
              );
            })}
          </div>
        </SheetModal>

        <SheetModal
          open={editWeekOpen}
          onClose={() => setEditWeekOpen(false)}
          align="bottom"
        >
          <form onSubmit={handleSaveEditWeek} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-on-surface-variant">{txt.weekStart}</span>
              <input
                inputMode="numeric"
                required
                maxLength={10}
                value={ewStart}
                onChange={(e) => setEwStart(formatDateDigitsInput(e.target.value))}
                onBlur={() => {
                  const parsed = parseSmartDate(ewStart);
                  if (parsed) setEwStart(formatIsoToDisplay(parsed));
                }}
                placeholder="DD/MM/YYYY"
                className={INPUT_CLASS}
              />
            </label>
            <footer className="pt-1">
              <button
                type="submit"
                className="w-full min-h-[44px] px-5 py-2.5 rounded-full bg-primary text-on-primary text-[13px] font-semibold inline-flex items-center justify-center cursor-pointer hover:opacity-90 active:scale-[0.98]"
              >
                {txt.saveWeek}
              </button>
            </footer>
          </form>
        </SheetModal>

        <SheetModal
          open={avatarModalOpen}
          onClose={() => setAvatarModalOpen(false)}
          align="bottom"
        >
          <div className="flex flex-col gap-2.5">
            <label className="min-h-[46px] px-4 rounded-full bg-primary text-on-primary text-[13px] font-semibold inline-flex items-center justify-center cursor-pointer hover:opacity-90 active:scale-[0.98]">
              <span>{txt.takePhoto}</span>
              <input
                type="file"
                accept="image/*"
                capture="user"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  void readImageAsDataUrl(file)
                    .then((url) => {
                      setAvatarModalOpen(false);
                      setCropSrc(url);
                    })
                    .catch(() => showToast('Invalid image', '', null, 'error'));
                }}
              />
            </label>
            <label className="min-h-[46px] px-4 rounded-full bg-primary text-on-primary text-[13px] font-semibold inline-flex items-center justify-center cursor-pointer hover:opacity-90 active:scale-[0.98]">
              <span>{txt.uploadPhoto}</span>
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  void readImageAsDataUrl(file)
                    .then((url) => {
                      setAvatarModalOpen(false);
                      setCropSrc(url);
                    })
                    .catch(() => showToast('Invalid image', '', null, 'error'));
                }}
              />
            </label>
            {avatarDataUrl && (
              <button
                type="button"
                onClick={() => {
                  setAvatarModalOpen(false);
                  setDialog({
                    title: txt.removePhoto,
                    message: txt.confirmRemovePhoto,
                    confirmLabel: txt.delete,
                    danger: true,
                    onConfirm: () => {
                      const prevAvatar = stateRef.current.settings.avatarDataUrl || avatarDataUrl;
                      const uid = userRef.current?.id;
                      setDialog(null);
                      setAvatarDataUrl('');
                      saveAvatarForUser(uid, '');
                      void deleteAvatarImage(uid);
                      void persistState({
                        ...stateRef.current,
                        settings: { ...stateRef.current.settings, avatarDataUrl: '' }
                      });
                      showToast(txt.deletedToast, txt.undo, () => {
                        setAvatarDataUrl(prevAvatar);
                        saveAvatarForUser(uid, prevAvatar);
                        void (async () => {
                          let nextValue = prevAvatar;
                          if (userRef.current?.id && prevAvatar.startsWith('data:image/')) {
                            const uploaded = await uploadAvatarImage(prevAvatar, userRef.current);
                            if (uploaded) {
                              nextValue = uploaded;
                              setAvatarDataUrl(uploaded);
                              saveAvatarForUser(userRef.current.id, uploaded);
                            }
                          }
                          await persistState({
                            ...stateRef.current,
                            settings: { ...stateRef.current.settings, avatarDataUrl: nextValue }
                          });
                        })();
                      });
                    }
                  });
                }}
                className="min-h-[44px] px-4 rounded-full bg-error text-surface text-[13px] font-semibold inline-flex items-center justify-center cursor-pointer hover:opacity-90 active:scale-[0.98]"
              >
                <span>{txt.removePhoto}</span>
              </button>
            )}
          </div>
        </SheetModal>

        <SheetModal
          open={Boolean(wpModal)}
          onClose={() => setWpModal(null)}
          align="bottom"
        >
          <form onSubmit={handleSaveWp} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-on-surface-variant">{txt.wpNamePh}</span>
              <input
                type="text"
                required
                value={wpName}
                onChange={(e) => setWpName(e.target.value)}
                placeholder={txt.wpNamePh}
                className={INPUT_CLASS}
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-on-surface-variant">{txt.rate}</span>
              <input
                inputMode="numeric"
                required
                value={wpRate}
                onChange={(e) => setWpRate(formatNumberInput(parseNumericInput(e.target.value)))}
                placeholder="0"
                className={INPUT_CLASS}
              />
            </label>
            <div className="flex flex-col gap-2">
              <span className="text-[12px] font-semibold text-on-surface-variant">{txt.colorTag}</span>
              <div className="grid grid-cols-6 gap-2.5">
                {WORKPLACE_PALETTES.map((p) => {
                  const ownerWp = state.settings.workplaces.find(
                    (wp) => wp !== wpModal?.origName && (resolvePaletteId(state.settings.workplaceColors?.[wp]) || getWorkplaceColor(wp, state.settings).id) === p.id
                  );
                  const selected = wpColor === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setWpColor(p.id)}
                      aria-label={ownerWp ? `${p.id} (${ownerWp})` : p.id}
                      title={ownerWp ? txt.swapColorHint.replace('{wp}', ownerWp) : p.id}
                      className={`relative w-10 h-10 rounded-full mx-auto cursor-pointer flex items-center justify-center transition-transform active:scale-90 ${selected ? 'ring-2 ring-offset-2 ring-primary' : ''}`}
                      style={{ background: p.hex }}
                    >
                      {selected && <Check size={16} strokeWidth={2.6} className="text-white" />}
                      {!selected && ownerWp && (
                        <span className="w-2.5 h-2.5 rounded-full bg-white/90 ring-1 ring-black/15" />
                      )}
                    </button>
                  );
                })}
              </div>
              {(() => {
                const ownerWp = state.settings.workplaces.find(
                  (wp) => wp !== wpModal?.origName && (resolvePaletteId(state.settings.workplaceColors?.[wp]) || getWorkplaceColor(wp, state.settings).id) === wpColor
                );
                return ownerWp ? (
                  <p className="text-[12px] text-on-surface-variant">
                    {txt.swapColorHint.replace('{wp}', ownerWp)}
                  </p>
                ) : null;
              })()}
            </div>
            <footer className="pt-2">
              <button
                type="submit"
                className="w-full min-h-[44px] px-5 py-2 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer"
              >
                {txt.saveWp}
              </button>
            </footer>
          </form>
        </SheetModal>

        <SheetModal
          open={goalModalOpen}
          onClose={() => setGoalModalOpen(false)}
          align="bottom"
        >
          <form onSubmit={handleSaveGoal} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-on-surface-variant">{txt.period}</span>
              <SelectField value={String(goalDays)} onChange={(e) => setGoalDays(Number(e.target.value))}>
                {GOAL_DAY_OPTIONS.map((days) => (
                  <option key={days} value={String(days)}>
                    {lang === 'en' ? `${days} days` : lang === 'ja' ? `${days}日間` : `${days} ngày`}
                  </option>
                ))}
              </SelectField>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-on-surface-variant">
                {lang === 'en' ? 'Start date (DD/MM/YYYY)' : lang === 'ja' ? '開始日 (DD/MM/YYYY)' : 'Ngày bắt đầu (DD/MM/YYYY)'}
              </span>
              <input
                inputMode="numeric"
                required
                maxLength={10}
                value={goalStart}
                onChange={(e) => setGoalStart(formatDateDigitsInput(e.target.value))}
                onBlur={() => {
                  const parsed = parseSmartDate(goalStart);
                  if (parsed) setGoalStart(formatIsoToDisplay(parsed));
                }}
                placeholder="DD/MM/YYYY"
                className={INPUT_CLASS}
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-on-surface-variant">{txt.targetAmount}</span>
              <input
                inputMode="numeric"
                required
                value={goalAmount}
                onChange={(e) => setGoalAmount(formatNumberInput(parseNumericInput(e.target.value)))}
                placeholder="0"
                className={INPUT_CLASS}
              />
            </label>
            <footer className={state.settings.goalAmount > 0 ? 'grid grid-cols-2 gap-3 pt-2' : 'pt-2'}>
              {state.settings.goalAmount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setGoalModalOpen(false);
                    setDialog({
                      title: txt.delete,
                      message: txt.confirmDeleteGoal,
                      confirmLabel: txt.delete,
                      danger: true,
                      onConfirm: () => {
                        const curState = stateRef.current;
                        const prevGoalAmount = curState.settings.goalAmount;
                        const next = {
                          ...curState,
                          settings: {
                            ...curState.settings,
                            goalAmount: 0
                          }
                        };
                        setDialog(null);
                        void persistState(next);
                        showToast(txt.deletedToast, txt.undo, () => {
                          void persistState({
                            ...stateRef.current,
                            settings: {
                              ...stateRef.current.settings,
                              goalAmount: prevGoalAmount
                            }
                          });
                        });
                      }
                    });
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-full bg-error text-surface text-[13px] font-semibold cursor-pointer hover:opacity-90 active:scale-[0.98]"
                >
                  {txt.delete}
                </button>
              )}
              <button
                type="submit"
                className="w-full min-h-[44px] px-5 py-2 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer hover:opacity-90 active:scale-[0.98]"
              >
                {txt.saveGoal}
              </button>
            </footer>
          </form>
        </SheetModal>

        <SheetModal
          open={resetModalOpen}
          onClose={() => {
            setResetModalOpen(false);
            setResetEmail('');
            setResetStep('email');
            setResetOtp('');
            setResetPw1('');
            setResetPw2('');
            setResetBusy(false);
            setResetCooldown(0);
          }}
          align="bottom"
        >
          {resetStep === 'email' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (resetBusy) return;
                const email = resetEmail.trim();
                setResetBusy(true);
                void sendPasswordReset(email)
                  .then(() => {
                    setResetStep('otp');
                    setResetCooldown(60);
                    showToast(
                      lang === 'en' ? 'OTP sent to your email' : lang === 'ja' ? 'メールにOTPを送信しました' : 'Đã gửi mã OTP về email',
                      '',
                      null,
                      'success'
                    );
                  })
                  .catch((err) => showToast(err.message || 'Error', '', null, 'error'))
                  .finally(() => setResetBusy(false));
              }}
              className="flex flex-col gap-3"
            >
              <input
                type="email"
                inputMode="email"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="Email"
                className={INPUT_CLASS}
              />
              <footer className="pt-1">
                <button
                  type="submit"
                  disabled={resetBusy}
                  className="w-full min-h-[44px] px-5 py-2 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer hover:opacity-90 active:scale-[0.98] disabled:opacity-60"
                >
                  {lang === 'en' ? 'Send OTP' : lang === 'ja' ? 'OTPを送信' : 'Gửi mã OTP'}
                </button>
              </footer>
            </form>
          )}

          {resetStep === 'otp' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (resetBusy) return;
                setResetBusy(true);
                void verifyPasswordResetOtp(resetEmail, resetOtp)
                  .then(() => {
                    setResetStep('password');
                  })
                  .catch((err) => showToast(err.message || 'Error', '', null, 'error'))
                  .finally(() => setResetBusy(false));
              }}
              className="flex flex-col gap-3"
            >
              <div className="flex items-center justify-center gap-1.5" role="group" aria-label="OTP">
                {Array.from({ length: 8 }, (_, idx) => (
                  <React.Fragment key={idx}>
                    {idx === 4 && <span className="w-2.5 shrink-0" aria-hidden="true" />}
                    <input
                      ref={(el) => {
                        otpRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                      maxLength={1}
                      value={resetOtp[idx] || ''}
                      onChange={(e) => {
                        const digit = e.target.value.replace(/\D/g, '').slice(-1);
                        const chars = Array.from({ length: 8 }, (_, i) => resetOtp[i] || '');
                        chars[idx] = digit;
                        setResetOtp(chars.join('').slice(0, 8));
                        if (digit && idx < 7) otpRefs.current[idx + 1]?.focus();
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Backspace' && !resetOtp[idx] && idx > 0) {
                          otpRefs.current[idx - 1]?.focus();
                        }
                      }}
                      onPaste={(e) => {
                        const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 8);
                        if (!pasted) return;
                        e.preventDefault();
                        setResetOtp(pasted);
                        otpRefs.current[Math.min(7, pasted.length - 1)]?.focus();
                      }}
                      className="w-9 h-[44px] rounded-[10px] bg-surface-low border border-outline-variant text-center font-mono text-[15px] font-semibold text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </React.Fragment>
                ))}
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={resetBusy || resetCooldown > 0}
                  onClick={() => {
                    setResetBusy(true);
                    void sendPasswordReset(resetEmail.trim())
                      .then(() => {
                        setResetCooldown(60);
                        showToast(
                          lang === 'en' ? 'OTP resent' : lang === 'ja' ? 'OTPを再送信しました' : 'Đã gửi lại mã OTP',
                          '',
                          null,
                          'success'
                        );
                      })
                      .catch((err) => showToast(err.message || 'Error', '', null, 'error'))
                      .finally(() => setResetBusy(false));
                  }}
                  className="text-[12px] font-semibold underline underline-offset-2 cursor-pointer disabled:opacity-60 tabular-nums"
                >
                  {resetCooldown > 0
                    ? `${lang === 'en' ? 'Resend OTP' : lang === 'ja' ? 'OTPを再送信' : 'Gửi lại mã OTP'} (${resetCooldown}s)`
                    : (lang === 'en' ? 'Resend OTP' : lang === 'ja' ? 'OTPを再送信' : 'Gửi lại mã OTP')}
                </button>
              </div>
              <footer className="pt-1">
                <button
                  type="submit"
                  disabled={resetBusy || resetOtp.length < 6}
                  className="w-full min-h-[44px] px-5 py-2 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer hover:opacity-90 active:scale-[0.98] disabled:opacity-60"
                >
                  {lang === 'en' ? 'Verify OTP' : lang === 'ja' ? 'コードを確認' : 'Xác nhận mã'}
                </button>
              </footer>
            </form>
          )}

          {resetStep === 'password' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (resetBusy) return;
                if (resetPw1.length < 6 || resetPw1 !== resetPw2) {
                  showToast(txt.pwMismatch, '', null, 'error');
                  return;
                }
                setResetBusy(true);
                void changeUserPassword(resetPw1)
                  .then((updated) => {
                    if (updated) setUser(updated);
                    setResetModalOpen(false);
                    setResetEmail('');
                    setResetStep('email');
                    setResetOtp('');
                    setResetPw1('');
                    setResetPw2('');
                    showToast(txt.savedToast, '', null, 'success');
                  })
                  .catch((err) => showToast(err.message || 'Error', '', null, 'error'))
                  .finally(() => setResetBusy(false));
              }}
              className="flex flex-col gap-3"
            >
              <PasswordField
                minLength={6}
                required
                value={resetPw1}
                onChange={(e) => setResetPw1(e.target.value)}
                placeholder={txt.newPw}
                autoComplete="new-password"
              />
              <PasswordField
                minLength={6}
                required
                value={resetPw2}
                onChange={(e) => setResetPw2(e.target.value)}
                placeholder={txt.confirmPw}
                autoComplete="new-password"
              />
              <footer className="pt-1">
                <button
                  type="submit"
                  disabled={resetBusy}
                  className="w-full min-h-[44px] px-5 py-2 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer hover:opacity-90 active:scale-[0.98] disabled:opacity-60"
                >
                  {txt.savePassword}
                </button>
              </footer>
            </form>
          )}
        </SheetModal>

        <LazyMount active={legalModalOpen}>
          <LegalModal open={legalModalOpen} onClose={() => setLegalModalOpen(false)} />
        </LazyMount>

        <LazyMount active={Boolean(cropSrc)}>
          <AvatarCropModal
            src={cropSrc}
            onClose={() => setCropSrc('')}
            onSave={(url) => {
              const activeUser = userRef.current;
              setAvatarDataUrl(url);
              saveAvatarForUser(activeUser?.id, url);
              setCropSrc('');
              void (async () => {
                let storedAvatar = url;
                if (activeUser?.id) {
                  const uploadedUrl = await uploadAvatarImage(url, activeUser);
                  if (uploadedUrl) {
                    storedAvatar = uploadedUrl;
                    setAvatarDataUrl(uploadedUrl);
                    saveAvatarForUser(activeUser.id, uploadedUrl);
                  }
                }
                await persistState({
                  ...stateRef.current,
                  settings: { ...stateRef.current.settings, avatarDataUrl: storedAvatar }
                });
              })();
            }}
            title={txt.chooseAvatar}
            saveLabel={txt.saveAvatar}
          />
        </LazyMount>

        <LazyMount active={devToolsOpen}>
          <DevToolsModal
            open={devToolsOpen}
            onClose={() => setDevToolsOpen(false)}
            appVersion={APP_VERSION}
            lang={state.settings.language}
            onClearTempCache={() => {
              setDevToolsOpen(false);
              setDialog({
                title: txt.delete,
                message: txt.confirmClearCache,
                confirmLabel: txt.delete,
                danger: true,
                onConfirm: () => {
                  setDialog(null);
                  void (async () => {
                    await clearTempCache();
                    const msg =
                      stateRef.current.settings.language === 'en'
                        ? 'Temp cache cleared'
                        : stateRef.current.settings.language === 'ja'
                          ? '一時キャッシュを削除しました'
                          : 'Đã xóa cache tạm';
                    showToast(msg, '', null, 'success');
                  })();
                }
              });
            }}
          />
        </LazyMount>

        <LazyMount active={Boolean(updateInfo)}>
          <UpdateModal
          update={updateInfo}
          lang={state.settings.language}
          downloading={updateDownloading}
          progress={updateProgress}
          downloadedBytes={updateDownloadedBytes}
          totalBytes={updateTotalBytes}
          error={updateError}
          onLater={() => {
            setUpdateInfo(null);
            setUpdateError('');
            setUpdateProgress(0);
            setUpdateDownloadedBytes(0);
            setUpdateTotalBytes(0);
          }}
          onCancel={() => {
            void cancelAppUpdate();
            setUpdateDownloading(false);
            setUpdateProgress(0);
            setUpdateDownloadedBytes(0);
            setUpdateTotalBytes(0);
            setUpdateError('');
          }}
          onUpdate={() => {
            if (!updateInfo) return;
            setUpdateDownloading(true);
            setUpdateError('');
            setUpdateProgress(0);
            setUpdateDownloadedBytes(0);
            setUpdateTotalBytes(updateInfo.sizeBytes || 0);
            void (async () => {
              try {
                const res = await installAppUpdate(updateInfo, (p) => {
                  if (typeof p?.percent === 'number') setUpdateProgress(p.percent);
                  if (typeof p?.downloaded === 'number') setUpdateDownloadedBytes(p.downloaded);
                  if (typeof p?.total === 'number' && p.total > 0) setUpdateTotalBytes(p.total);
                });
                if (res?.cancelled) {
                  return;
                }
                if (res?.needsPermission) {
                  setUpdateError(
                    state.settings.language === 'en'
                      ? 'Allow installing unknown apps, then tap Update again.'
                      : 'Hãy cấp quyền cài đặt ứng dụng, sau đó bấm Cập nhật lại.'
                  );
                } else if (res?.openedBrowser) {
                  setUpdateInfo(null);
                }
              } catch (err) {
                setUpdateError(err?.message || 'Download failed');
              } finally {
                setUpdateDownloading(false);
              }
            })();
          }}
          />
        </LazyMount>

        <ToastBar
          toast={toast}
          onDismiss={() => setToast(null)}
          onAction={toast?.onAction}
        />

        <AnimatePresence>
          {switchingAccount && (
            <motion.div
              key="account-switch"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 z-[90] bg-bg/95 backdrop-blur-sm flex items-center justify-center"
            >
              <Loader2 size={28} className="text-primary animate-spin" />
            </motion.div>
          )}
        </AnimatePresence>

        {showSplash && <SplashIntro onDone={() => setShowSplash(false)} />}
      </div>
    </MotionConfig>
  );
}

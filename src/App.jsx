import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { Camera, Check, ImagePlus, Trash2 } from 'lucide-react';
import { DevToolsModal } from '@/components/DevToolsModal';
import { LegalModal } from '@/components/LegalModal';
import { SplashIntro } from '@/components/SplashIntro';
import { UpdateModal } from '@/components/UpdateModal';
import { BottomBar, SelectField, SheetModal, TabHeader, ToastBar } from '@/components/ui/primitives';
import {
  WORKPLACE_PALETTES,
  addDaysIso,
  buildCsvContent,
  createId,
  formatHoursLong,
  formatIsoToDisplay,
  formatMoney,
  formatNumberInput,
  getFirstUnusedPaletteId,
  getLatestWeek,
  getMondayIso,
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
  copyPngDataUrl,
  hapticNotify,
  hapticTap,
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
  updateUsername
} from '@/lib/supabase';
import {
  APP_VERSION,
  checkForAppUpdate,
  installAppUpdate,
  skipUpdateVersion
} from '@/lib/updater';
import { AnalyticsView } from '@/views/AnalyticsView';
import { AuthView } from '@/views/AuthView';
import { DashboardView } from '@/views/DashboardView';
import { PaySlipView, renderPaySlipCanvas, renderPaySlipTableCanvas } from '@/views/PaySlipView';
import { ProfileView } from '@/views/ProfileView';
import { ShiftFormView } from '@/views/ShiftFormView';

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

const TAB_ORDER = { dashboard: 0, slip: 1, analytics: 2, profile: 3 };

function compressAvatarFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Read failed'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const c = canvas.getContext('2d');
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        c.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function App() {
  const [ready, setReady] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [view, setView] = useState('dashboard');
  const [viewKey, setViewKey] = useState(0);
  const [navDir, setNavDir] = useState(1);
  const [theme, setTheme] = useState('light');
  const [user, setUser] = useState(null);
  const [syncState, setSyncState] = useState('guest');
  const [state, setState] = useState(() => normalizeState(null, 'vi'));
  const [currentWeekId, setCurrentWeekId] = useState('');
  const [editingShift, setEditingShift] = useState(null);
  const [avatarDataUrl, setAvatarDataUrl] = useState('');

  const [dialog, setDialog] = useState(null);
  const [editWeekOpen, setEditWeekOpen] = useState(false);
  const [allWeeksOpen, setAllWeeksOpen] = useState(false);
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [wpModal, setWpModal] = useState(null);
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const [devToolsOpen, setDevToolsOpen] = useState(false);

  const [ewName, setEwName] = useState('');
  const [ewStart, setEwStart] = useState('');
  const [wpName, setWpName] = useState('');
  const [wpRate, setWpRate] = useState('');
  const [wpColor, setWpColor] = useState(WORKPLACE_PALETTES[0].id);
  const [goalPeriod, setGoalPeriod] = useState('monthly');
  const [goalAmount, setGoalAmount] = useState('');
  const [resetEmail, setResetEmail] = useState('');

  const [updateInfo, setUpdateInfo] = useState(null);
  const [updateStatus, setUpdateStatus] = useState('idle');
  const [updateDownloading, setUpdateDownloading] = useState(false);
  const [updateProgress, setUpdateProgress] = useState(0);
  const [updateError, setUpdateError] = useState('');

  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);
  const stateRef = useRef(state);
  const userRef = useRef(user);
  stateRef.current = state;
  userRef.current = user;

  const currentWeek = state.weeks.find((w) => w.id === currentWeekId) || getLatestWeek(state.weeks) || state.weeks[0];
  const txt = t(state.settings.language);
  const cur = state.settings.currency;

  const showToast = useCallback((message, actionLabel = '', onAction = null, tone = 'default') => {
    clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now() + Math.random(), message, actionLabel, onAction, tone });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, actionLabel ? 4200 : 2200);
  }, []);

  const closeAllOverlays = useCallback(() => {
    setDialog(null);
    setEditWeekOpen(false);
    setAllWeeksOpen(false);
    setAvatarModalOpen(false);
    setWpModal(null);
    setGoalModalOpen(false);
    setResetModalOpen(false);
    setLegalModalOpen(false);
    setDevToolsOpen(false);
    setResetEmail('');
  }, []);

  const navigate = useCallback((nextView) => {
    closeAllOverlays();
    if (nextView !== 'shift-form') setEditingShift(null);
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
          showToast(t(lang).synced, '', null, 'success');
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
    bindBackButton(() => {
      if (dialog || editWeekOpen || allWeeksOpen || avatarModalOpen || wpModal || goalModalOpen || resetModalOpen || legalModalOpen) {
        closeAllOverlays();
        return true;
      }
      if (view === 'auth') {
        navigate('profile');
        return true;
      }
      if (view !== 'dashboard') {
        navigate('dashboard');
        return true;
      }
      return false;
    });
  }, [
    allWeeksOpen,
    avatarModalOpen,
    closeAllOverlays,
    dialog,
    editWeekOpen,
    goalModalOpen,
    legalModalOpen,
    navigate,
    resetModalOpen,
    view,
    wpModal
  ]);

  const handleToggleTheme = useCallback((event) => {
    void hapticTap('light');
    const next = theme === 'dark' ? 'light' : 'dark';
    const apply = () => {
      document.documentElement.classList.toggle('dark', next === 'dark');
      setTheme(next);
      void saveTheme(next);
      void syncStatusBar(next);
    };
    const btn = event?.currentTarget;
    if (typeof document.startViewTransition !== 'function' || !btn || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      apply();
      return;
    }
    const rect = btn.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );
    const transition = document.startViewTransition(apply);
    void transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${maxRadius}px at ${x}px ${y}px)`]
        },
        {
          duration: 460,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)'
        }
      );
    });
  }, [theme]);

  const handleStepWeek = (delta) => {
    const idx = state.weeks.findIndex((w) => w.id === currentWeek.id);
    const next = state.weeks[idx + delta];
    if (!next) return;
    void hapticTap('light');
    setCurrentWeekId(next.id);
    void saveCurrentWeekId(next.id);
  };

  const handleSelectWeek = (wid) => {
    void hapticTap('light');
    setCurrentWeekId(wid);
    setAllWeeksOpen(false);
    void saveCurrentWeekId(wid);
    if (view !== 'dashboard') navigate('dashboard');
  };

  const handleNewWeek = () => {
    void hapticTap('medium');
    const last = state.weeks[state.weeks.length - 1];
    const startDate = last?.startDate ? addDaysIso(last.startDate, 7) : getMondayIso();
    const w = { id: createId('week'), name: `Week ${state.weeks.length + 1}`, startDate, shifts: [] };
    const next = { ...state, weeks: [...state.weeks, w] };
    setCurrentWeekId(w.id);
    void saveCurrentWeekId(w.id);
    void persistState(next);
    showToast(w.name, '', null, 'success');
  };

  const handleOpenEditWeek = () => {
    setEwName(currentWeek.name);
    setEwStart(formatIsoToDisplay(currentWeek.startDate));
    setEditWeekOpen(true);
  };

  const handleSaveEditWeek = (e) => {
    e.preventDefault();
    const cleanName = ewName.trim();
    const parsed = parseSmartDate(ewStart);
    if (!cleanName) return;
    if (!parsed) {
      showToast(txt.invalidDate, '', null, 'error');
      return;
    }
    const next = {
      ...state,
      weeks: state.weeks.map((w) => (w.id === currentWeek.id ? { ...w, name: cleanName, startDate: parsed } : w))
    };
    setEditWeekOpen(false);
    void persistState(next);
    showToast(txt.savedToast, '', null, 'success');
  };

  const handleDeleteWeek = (wid) => {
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
        void hapticNotify('warning');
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
    void hapticNotify('success');
    showToast(txt.savedToast, '', null, 'success');
    navigate('dashboard');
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
        void hapticNotify('warning');
        navigate('dashboard');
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
    void hapticNotify('success');
    showToast(txt.savedToast, '', null, 'success');
  };

  const handleOpenGoalModal = () => {
    setGoalPeriod(state.settings.goalPeriod === 'weekly' ? 'weekly' : 'monthly');
    setGoalAmount(formatNumberInput(state.settings.goalAmount || 0));
    setGoalModalOpen(true);
  };

  const handleSaveGoal = (e) => {
    e.preventDefault();
    const next = {
      ...state,
      settings: {
        ...state.settings,
        goalPeriod: goalPeriod === 'weekly' ? 'weekly' : 'monthly',
        goalAmount: parseNumericInput(goalAmount)
      }
    };
    setGoalModalOpen(false);
    void persistState(next);
    void hapticNotify('success');
    showToast(txt.savedToast, '', null, 'success');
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
          setUser(created);
          const loaded = await loadAppState(created.id, state.settings.language);
          setState(loaded);
          setCurrentWeekId((getLatestWeek(loaded.weeks) || loaded.weeks[0]).id);
          navigate('dashboard');
        } else {
          showToast('Kiểm tra email để xác nhận tài khoản', '', null, 'success');
        }
        return;
      }
      const signed = await signInCredentials(email, password);
      if (signed) {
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
        navigate('dashboard');
      }
    } catch (err) {
      showToast(err.message || 'Auth error', '', null, 'error');
    }
  };

  if (!ready || !currentWeek) {
    return <div className="min-h-[100dvh] bg-bg" />;
  }

  const showBottomBar = view === 'dashboard' || view === 'slip' || view === 'analytics' || view === 'profile';
  const lang = state.settings.language;
  const todayStr = new Date().toLocaleDateString(lang === 'en' ? 'en-US' : lang === 'ja' ? 'ja-JP' : 'vi-VN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
  const syncColor =
    syncState === 'synced'
      ? 'bg-secondary'
      : syncState === 'syncing'
        ? 'bg-primary animate-pulse'
        : syncState === 'pending'
          ? 'bg-tertiary'
          : syncState === 'offline'
            ? 'bg-error'
            : 'bg-outline';
  const headerMeta =
    view === 'dashboard'
      ? { title: txt.appName, subtitle: todayStr, syncColor }
      : view === 'slip'
        ? { title: txt.paySlip, subtitle: currentWeek.name }
        : view === 'analytics'
          ? { title: txt.analytics, subtitle: `${new Date().getFullYear()} · ${txt.analyticsSub}` }
          : { title: txt.profile, subtitle: txt.profileSub };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-[100dvh] bg-bg text-on-surface flex flex-col overflow-x-hidden">
        {showBottomBar && (
          <TabHeader
            title={headerMeta.title}
            subtitle={headerMeta.subtitle}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            syncColor={headerMeta.syncColor}
          />
        )}
        <AnimatePresence mode="wait" custom={navDir}>
          {view === 'dashboard' && (
            <DashboardView
              key={`dashboard-${viewKey}`}
              direction={navDir}
              state={state}
              currentWeek={currentWeek}
              onEditWeek={handleOpenEditWeek}
              onNewWeek={handleNewWeek}
              onOpenAllWeeks={() => setAllWeeksOpen(true)}
              onStepWeek={handleStepWeek}
              onAddShift={() => {
                void hapticTap('medium');
                setEditingShift(null);
                navigate('shift-form');
              }}
              onEditShift={(s) => {
                void hapticTap('light');
                setEditingShift(s);
                navigate('shift-form');
              }}
            />
          )}

          {view === 'shift-form' && (
            <ShiftFormView
              key={`shift-${editingShift?.id || 'new'}-${viewKey}`}
              state={state}
              currentWeek={currentWeek}
              editingShift={editingShift}
              theme={theme}
              onToggleTheme={handleToggleTheme}
              onCancel={() => navigate('dashboard')}
              onSave={handleSaveShift}
              onDelete={handleDeleteShift}
            />
          )}

          {view === 'analytics' && (
            <AnalyticsView
              key={`analytics-${viewKey}`}
              direction={navDir}
              state={state}
              onExportJson={() => {
                const name = `SalaryTracker_Backup_${new Date().toISOString().slice(0, 10)}.json`;
                void shareTextFile(name, JSON.stringify({ version: '3.5', ...state }, null, 2), 'application/json');
                showToast(name, '', null, 'success');
              }}
              onImportJson={handleImportJson}
              onExportCsv={() => {
                const name = `SalaryTracker_Export_${new Date().toISOString().slice(0, 10)}.csv`;
                void shareTextFile(name, buildCsvContent(state), 'text/csv;charset=utf-8;');
                showToast(name, '', null, 'success');
              }}
            />
          )}

          {view === 'slip' && (
            <PaySlipView
              key={`slip-${viewKey}`}
              direction={navDir}
              state={state}
              currentWeek={currentWeek}
              onCopy={(opts) => {
                const canvas = renderPaySlipTableCanvas(state, currentWeek, {
                  ...opts,
                  theme
                });
                const fname = `ShiftTable_${slugify(currentWeek.name)}.png`;
                const dataUrl = canvas.toDataURL('image/png');
                void (async () => {
                  const ok = await copyPngDataUrl(fname, dataUrl);
                  if (ok) {
                    void hapticNotify('success');
                    showToast(txt.copiedImage, '', null, 'success');
                  } else {
                    void hapticNotify('warning');
                    showToast(txt.copyFailed, '', null, 'error');
                  }
                })();
              }}
              onShare={(opts) => {
                const canvas = renderPaySlipCanvas(state, currentWeek, {
                  ...opts,
                  theme,
                  username: user?.username || 'guest'
                });
                const fname = `PaySlip_${slugify(currentWeek.name)}.png`;
                void sharePngDataUrl(fname, canvas.toDataURL('image/png'));
                showToast(fname, '', null, 'success');
              }}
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
              onOpenAuth={() => navigate('auth')}
              onSaveUsername={(val) => {
                if (!user) return;
                void (async () => {
                  try {
                    setSyncState(navigator.onLine ? 'syncing' : 'offline');
                    const updated = await updateUsername(val, stateRef.current, user);
                    if (updated) setUser(updated);
                    setSyncState(navigator.onLine ? 'synced' : 'offline');
                    void hapticNotify('success');
                    showToast(txt.savedToast, '', null, 'success');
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
                const nextWorkplaces = state.settings.workplaces.filter((x) => x !== wp);
                const nextRates = { ...state.settings.workplaceRates };
                const nextColors = { ...(state.settings.workplaceColors || {}) };
                delete nextRates[wp];
                delete nextColors[wp];
                const nextDefault = state.settings.defaultWorkplace === wp ? nextWorkplaces[0] || '' : state.settings.defaultWorkplace;
                void persistState({
                  ...state,
                  settings: {
                    ...state.settings,
                    workplaces: nextWorkplaces,
                    workplaceRates: nextRates,
                    workplaceColors: nextColors,
                    defaultWorkplace: nextDefault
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
                  void hapticNotify('success');
                  onDone();
                  showToast(txt.savedToast, '', null, 'success');
                } catch (err) {
                  showToast(err.message || 'Error', '', null, 'error');
                }
              }}
              onSignOut={() => {
                void (async () => {
                  await signOutAccount();
                  setUser(null);
                  setSyncState('guest');
                  setAvatarDataUrl(loadAvatarForUser(null));
                  const guest = await loadAppState(null, state.settings.language);
                  setState(guest);
                  setCurrentWeekId((getLatestWeek(guest.weeks) || guest.weeks[0]).id);
                  navigate('dashboard');
                })();
              }}
              onDeleteAccount={() => {
                setDialog({
                  title: txt.deleteAccount,
                  message: txt.confirmDeleteAccount,
                  confirmLabel: txt.delete,
                  danger: true,
                  onConfirm: () => {
                    const uid = userRef.current?.id;
                    setDialog(null);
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
                        navigate('dashboard');
                      } catch (err) {
                        showToast(err.message || 'Error', '', null, 'error');
                      }
                    })();
                  }
                });
              }}
              appVersion={APP_VERSION}
              updateStatus={updateStatus}
              onCheckUpdate={async () => {
                setUpdateStatus('checking');
                const found = await checkForAppUpdate({ force: true });
                if (found) {
                  setUpdateError('');
                  setUpdateProgress(0);
                  setUpdateInfo(found);
                  setUpdateStatus('available');
                  return true;
                }
                setUpdateStatus('up-to-date');
                return false;
              }}
              onDevTapHint={(remaining) => {
                const msg =
                  state.settings.language === 'en'
                    ? `${remaining} more taps to unlock Developer Info`
                    : state.settings.language === 'ja'
                      ? `あと${remaining}回タップで開発者情報を表示`
                      : `Nhấn thêm ${remaining} lần nữa để mở Hồ sơ kỹ thuật`;
                showToast(msg, '', null, 'default');
              }}
              onOpenDevTools={() => {
                void hapticNotify('success');
                setDevToolsOpen(true);
              }}
            />
          )}

          {view === 'auth' && (
            <AuthView
              key={`auth-${viewKey}`}
              state={state}
              theme={theme}
              onToggleTheme={handleToggleTheme}
              onBack={() => navigate('dashboard')}
              onSubmitAuth={handleSubmitAuth}
              onGoogleAuth={() => {
                void (async () => {
                  try {
                    const signed = await signInGoogle();
                    if (!signed) return;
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
                    showToast(t(lang).synced, '', null, 'success');
                    navigate('dashboard');
                  } catch (err) {
                    if (err?.message === 'cancelled' || err?.code === 'CANCELLED') return;
                    showToast(err.message || 'Error', '', null, 'error');
                  }
                })();
              }}
              onOpenReset={() => {
                setResetEmail('');
                setResetModalOpen(true);
              }}
              onOpenLegal={() => setLegalModalOpen(true)}
            />
          )}
        </AnimatePresence>

        {showBottomBar && (
          <BottomBar
            view={view}
            onNavigate={(next) => {
              void hapticTap('light');
              navigate(next);
            }}
            onAddShift={() => {
              void hapticTap('medium');
              setEditingShift(null);
              navigate('shift-form');
            }}
            labels={{
              home: state.settings.language === 'en' ? 'Home' : state.settings.language === 'ja' ? 'ホーム' : 'Trang chủ',
              paySlip: state.settings.language === 'en' ? 'Pay Slip' : state.settings.language === 'ja' ? '明細' : 'Phiếu lương',
              addShift: txt.addShift,
              analytics: state.settings.language === 'en' ? 'Stats' : state.settings.language === 'ja' ? '統計' : 'Thống kê',
              profile: state.settings.language === 'en' ? 'Profile' : state.settings.language === 'ja' ? '設定' : 'Hồ sơ'
            }}
          />
        )}

        <SheetModal
          open={Boolean(dialog)}
          onClose={() => setDialog(null)}
          title={dialog?.title}
        >
          <p className="text-[14px] text-on-surface-variant">{dialog?.message}</p>
          <footer className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setDialog(null)}
              className="min-h-[44px] px-4 py-2 rounded-full border border-outline-variant text-[13px] font-semibold cursor-pointer"
            >
              {txt.cancel}
            </button>
            <button
              type="button"
              onClick={() => dialog?.onConfirm?.()}
              className={`min-h-[44px] px-5 py-2 rounded-full text-[13px] font-semibold cursor-pointer ${dialog?.danger ? 'bg-error text-surface' : 'bg-primary text-on-primary'}`}
            >
              {dialog?.confirmLabel || txt.save}
            </button>
          </footer>
        </SheetModal>

        <SheetModal
          open={allWeeksOpen}
          onClose={() => setAllWeeksOpen(false)}
          align="bottom"
          title={txt.allWeeksTitle}
        >
          <div className="overflow-y-auto flex flex-col gap-2 max-h-[60dvh] no-scrollbar">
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
                    <p className="text-[14px] font-semibold truncate">{w.name}</p>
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
          title={txt.editWeek}
        >
          <form onSubmit={handleSaveEditWeek} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-on-surface-variant">{txt.weekName}</span>
              <input
                type="text"
                required
                value={ewName}
                onChange={(e) => setEwName(e.target.value)}
                placeholder={txt.weekName}
                className="min-h-[44px] rounded-[12px] bg-surface-low border border-outline-variant px-3.5 text-[14px] outline-none focus:ring-2 focus:ring-primary"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-on-surface-variant">{txt.weekStart}</span>
              <input
                inputMode="numeric"
                required
                value={ewStart}
                onChange={(e) => setEwStart(e.target.value)}
                placeholder="DD/MM/YYYY"
                className="min-h-[44px] rounded-[12px] bg-surface-low border border-outline-variant px-3.5 font-mono text-[14px] tabular-nums outline-none focus:ring-2 focus:ring-primary"
              />
            </label>
            <footer className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleDeleteWeek(currentWeek.id)}
                aria-label={txt.delete}
                className="w-11 h-11 rounded-full border border-error/40 text-error inline-flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Trash2 size={17} />
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[44px] rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer"
              >
                {txt.save}
              </button>
            </footer>
          </form>
        </SheetModal>

        <SheetModal
          open={avatarModalOpen}
          onClose={() => setAvatarModalOpen(false)}
          align="bottom"
          title={txt.chooseAvatar}
        >
          <div className="flex flex-col gap-2.5">
            <label className="min-h-[46px] px-4 rounded-full bg-primary text-on-primary text-[13px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer hover:opacity-90 active:scale-[0.98]">
              <Camera size={18} />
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
                  void compressAvatarFile(file)
                    .then((url) => {
                      setAvatarDataUrl(url);
                      saveAvatarForUser(userRef.current?.id, url);
                      void persistState({
                        ...stateRef.current,
                        settings: { ...stateRef.current.settings, avatarDataUrl: url }
                      });
                      setAvatarModalOpen(false);
                      showToast(txt.savedToast, '', null, 'success');
                    })
                    .catch(() => showToast('Invalid image', '', null, 'error'));
                }}
              />
            </label>
            <label className="min-h-[46px] px-4 rounded-full bg-surface-low border border-outline-variant text-on-surface text-[13px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer hover:bg-surface-container active:scale-[0.98]">
              <ImagePlus size={18} />
              <span>{txt.uploadPhoto}</span>
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  void compressAvatarFile(file)
                    .then((url) => {
                      setAvatarDataUrl(url);
                      saveAvatarForUser(userRef.current?.id, url);
                      void persistState({
                        ...stateRef.current,
                        settings: { ...stateRef.current.settings, avatarDataUrl: url }
                      });
                      setAvatarModalOpen(false);
                      showToast(txt.savedToast, '', null, 'success');
                    })
                    .catch(() => showToast('Invalid image', '', null, 'error'));
                }}
              />
            </label>
            {avatarDataUrl && (
              <button
                type="button"
                onClick={() => {
                  setAvatarDataUrl('');
                  saveAvatarForUser(userRef.current?.id, '');
                  void persistState({
                    ...stateRef.current,
                    settings: { ...stateRef.current.settings, avatarDataUrl: '' }
                  });
                  setAvatarModalOpen(false);
                }}
                className="min-h-[44px] px-4 rounded-full border border-error/40 text-error text-[13px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
              >
                <Trash2 size={16} />
                <span>{txt.removePhoto}</span>
              </button>
            )}
          </div>
        </SheetModal>

        <SheetModal
          open={Boolean(wpModal)}
          onClose={() => setWpModal(null)}
          align="bottom"
          title={wpModal?.origName ? txt.editWp : txt.addWp}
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
                className="min-h-[44px] px-3.5 py-2 rounded-[12px] bg-surface-low border border-outline-variant text-[14px]"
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
                className="min-h-[44px] px-3.5 py-2 rounded-[12px] bg-surface-low border border-outline-variant font-mono text-[13px] tabular-nums"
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
            <footer className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setWpModal(null)}
                className="min-h-[44px] px-4 py-2 rounded-full border border-outline-variant text-[13px] font-semibold cursor-pointer"
              >
                {txt.cancel}
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-5 py-2 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer"
              >
                {txt.save}
              </button>
            </footer>
          </form>
        </SheetModal>

        <SheetModal
          open={goalModalOpen}
          onClose={() => setGoalModalOpen(false)}
          align="bottom"
          title={txt.setGoal}
        >
          <form onSubmit={handleSaveGoal} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-on-surface-variant">{txt.period}</span>
              <SelectField value={goalPeriod} onChange={(e) => setGoalPeriod(e.target.value)}>
                <option value="monthly">{txt.monthly}</option>
                <option value="weekly">{txt.weekly}</option>
              </SelectField>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-on-surface-variant">{txt.targetAmount}</span>
              <input
                inputMode="numeric"
                required
                value={goalAmount}
                onChange={(e) => setGoalAmount(formatNumberInput(parseNumericInput(e.target.value)))}
                placeholder="0"
                className="min-h-[44px] px-3.5 py-2 rounded-[12px] bg-surface-low border border-outline-variant font-mono text-[13px] tabular-nums"
              />
            </label>
            <footer className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setGoalModalOpen(false)}
                className="min-h-[44px] px-4 py-2 rounded-full border border-outline-variant text-[13px] font-semibold cursor-pointer"
              >
                {txt.cancel}
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-5 py-2 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer"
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
          }}
          align="bottom"
          title={txt.resetPassword}
          subtitle={txt.resetDesc}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const email = resetEmail.trim();
              setResetModalOpen(false);
              setResetEmail('');
              void sendPasswordReset(email)
                .then(() => showToast(txt.savedToast, '', null, 'success'))
                .catch((err) => showToast(err.message || 'Error', '', null, 'error'));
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
              className="min-h-[44px] px-3.5 py-2 rounded-[12px] bg-surface-low border border-outline-variant text-[14px]"
            />
            <footer className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setResetModalOpen(false);
                  setResetEmail('');
                }}
                className="min-h-[44px] px-4 py-2 rounded-full border border-outline-variant text-[13px] font-semibold cursor-pointer"
              >
                {txt.cancel}
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-5 py-2 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer"
              >
                {txt.sendResetLink}
              </button>
            </footer>
          </form>
        </SheetModal>

        <LegalModal open={legalModalOpen} onClose={() => setLegalModalOpen(false)} />

        <DevToolsModal
          open={devToolsOpen}
          onClose={() => setDevToolsOpen(false)}
          appVersion={APP_VERSION}
          state={state}
          user={user}
          syncState={syncState}
          supabaseReady={isSupabaseReady}
          onReplaySplash={() => setShowSplash(true)}
          onCopyDebug={(text) => {
            if (!navigator.clipboard?.writeText) {
              showToast('Không thể copy debug', '', null, 'error');
              return;
            }
            void navigator.clipboard
              .writeText(text)
              .then(() => showToast('Đã copy thông tin debug', '', null, 'success'))
              .catch(() => showToast('Không thể copy debug', '', null, 'error'));
          }}
          onClearTempCache={() => {
            try {
              localStorage.removeItem('st_skipped_update_version');
            } catch {
              return;
            }
            setDevToolsOpen(false);
            showToast('Đã xóa cache tạm', '', null, 'success');
          }}
        />

        <UpdateModal
          update={updateInfo}
          lang={state.settings.language}
          downloading={updateDownloading}
          progress={updateProgress}
          error={updateError}
          onSkip={() => {
            if (updateInfo?.version) void skipUpdateVersion(updateInfo.version);
            setUpdateInfo(null);
            setUpdateError('');
            setUpdateProgress(0);
          }}
          onLater={() => {
            setUpdateInfo(null);
            setUpdateError('');
            setUpdateProgress(0);
          }}
          onUpdate={() => {
            if (!updateInfo) return;
            setUpdateDownloading(true);
            setUpdateError('');
            setUpdateProgress(0);
            void (async () => {
              try {
                const res = await installAppUpdate(updateInfo, (p) => {
                  if (typeof p?.percent === 'number') setUpdateProgress(p.percent);
                });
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

        <ToastBar
          toast={toast}
          onDismiss={() => setToast(null)}
          onAction={toast?.onAction}
        />

        {showSplash && <SplashIntro onDone={() => setShowSplash(false)} />}
      </div>
    </MotionConfig>
  );
}

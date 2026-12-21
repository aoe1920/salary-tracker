import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronDown,
  Pencil,
  Plus,
  ShieldCheck,
  Star,
  Target,
  Trash2,
  User
} from 'lucide-react';
import { AlertCircle, Check, RefreshCw as RefreshCwData, WifiOff } from 'lucide';
import { MorphIcon } from 'morphicons/react';
import { FlagIcon, GliderTabs, PasswordField } from '@/components/ui/primitives';
import {
  formatMoney,
  formatRate,
  getMonthlySeries,
  getWeekTotals,
  getWorkplaceColor
} from '@/lib/core';
import { t } from '@/lib/i18n';

export function ProfileView({
  direction = 0,
  state,
  user,
  syncState,
  avatarDataUrl,
  onOpenAuth,
  onSaveUsername,
  onOpenAvatarPicker,
  onOpenGoalModal,
  onSetLang,
  onSetCurrency,
  onOpenWpModal,
  onSetDefaultWp,
  onDeleteWp,
  onChangePassword,
  onSignOut,
  onDeleteAccount,
  appVersion,
  updateStatus = 'idle',
  onCheckUpdate,
  onDevTapHint,
  onOpenDevTools
}) {
  const [editingUsername, setEditingUsername] = useState(false);
  const [usernameDraft, setUsernameDraft] = useState(user?.username || 'guest');
  const [pwOpen, setPwOpen] = useState(false);
  const [pwCur, setPwCur] = useState('');
  const [pw1, setPw1] = useState('');
  const [pw2, setPw2] = useState('');
  const [updateCheckStatus, setUpdateCheckStatus] = useState(updateStatus === 'up-to-date' ? 'up-to-date' : 'idle');
  const updateResetRef = useRef(null);
  const devHoldRef = useRef({ timer: null, elapsed: 0, triggered: false });

  const clearDevHold = () => {
    if (devHoldRef.current.timer) {
      clearInterval(devHoldRef.current.timer);
      devHoldRef.current.timer = null;
    }
    devHoldRef.current.elapsed = 0;
  };

  useEffect(() => () => {
    clearTimeout(updateResetRef.current);
    clearDevHold();
  }, []);

  useEffect(() => {
    if (updateCheckStatus === 'checking') return;
    if (updateStatus === 'up-to-date' || updateStatus === 'available') {
      setUpdateCheckStatus(updateStatus);
    }
  }, [updateCheckStatus, updateStatus]);

  const lang = state.settings.language;
  const cur = state.settings.currency;
  const txt = t(lang);

  const totalsAll = state.weeks.reduce(
    (acc, w) => {
      const wt = getWeekTotals(w, state.settings);
      return { shifts: acc.shifts + wt.shiftCount, hours: acc.hours + wt.hours, salary: acc.salary + wt.salary };
    },
    { shifts: 0, hours: 0, salary: 0 }
  );
  const months = getMonthlySeries(state);
  const currentMonth = months[months.length - 1];
  const currentWeek = state.weeks[state.weeks.length - 1];
  const currentWeekSalary = currentWeek ? getWeekTotals(currentWeek, state.settings).salary : 0;
  const isWeeklyGoal = state.settings.goalPeriod === 'weekly';
  const goalAmount = Number(state.settings.goalAmount) || 0;
  const goalCurrent = isWeeklyGoal ? currentWeekSalary : currentMonth?.salary || 0;
  const goalPct = goalAmount > 0 ? Math.min(100, Math.round((goalCurrent / goalAmount) * 100)) : 0;
  const goalRemaining = Math.max(0, goalAmount - goalCurrent);
  const nowDate = new Date();
  const elapsedPct = isWeeklyGoal
    ? ((nowDate.getDay() === 0 ? 7 : nowDate.getDay()) / 7) * 100
    : (nowDate.getDate() / new Date(nowDate.getFullYear(), nowDate.getMonth() + 1, 0).getDate()) * 100;
  const goalPace =
    goalPct >= 100
      ? { label: txt.goalHit, dot: 'bg-secondary', text: 'text-on-secondary-container' }
      : goalPct >= elapsedPct + 10
        ? { label: txt.aheadPace, dot: 'bg-primary', text: 'text-primary' }
        : goalPct >= elapsedPct - 10
          ? { label: txt.onTrack, dot: 'bg-secondary', text: 'text-on-secondary-container' }
          : { label: txt.behindPace, dot: 'bg-error', text: 'text-error' };
  const displayName = user?.username || 'guest';

  const syncLabel =
    syncState === 'synced'
      ? txt.synced
      : syncState === 'syncing'
        ? txt.syncing
        : syncState === 'pending'
          ? txt.pending
          : syncState === 'offline'
            ? txt.offline
            : txt.localSaved;
  const syncDotColor =
    syncState === 'synced'
      ? 'bg-secondary'
      : syncState === 'syncing'
        ? 'bg-primary animate-pulse'
        : syncState === 'pending'
          ? 'bg-tertiary'
          : syncState === 'offline'
            ? 'bg-error'
            : 'bg-outline';

  return (
    <motion.main
      initial={{ opacity: 0, x: direction * 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: direction * -16 }}
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto w-full max-w-[430px] flex-1 bg-bg border-x border-outline-variant/40 px-3 pt-3 pb-[84px] flex flex-col gap-3"
    >
        <section className="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-4">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={onOpenAvatarPicker}
              aria-label={txt.chooseAvatar}
              className="relative w-[62px] h-[62px] rounded-full p-[2.5px] shrink-0 cursor-pointer active:scale-95 transition-transform"
            >
              <span className="live-avatar-ring absolute inset-0 rounded-full" aria-hidden="true" />
              <span className="relative z-10 w-full h-full rounded-full bg-primary text-on-primary ring-2 ring-surface flex items-center justify-center overflow-hidden">
                {avatarDataUrl ? (
                  <img src={avatarDataUrl} alt="" className="w-full h-full rounded-full object-cover" />
                ) : (
                  <User size={26} />
                )}
              </span>
              <span className="z-20 absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-surface border border-outline-variant text-on-surface flex items-center justify-center">
                <Pencil size={12} />
              </span>
            </button>
            <div className="flex-1 min-w-0">
              {editingUsername ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const clean = usernameDraft.trim().replace(/^@+/, '');
                    if (clean) onSaveUsername(clean);
                    setEditingUsername(false);
                  }}
                  className="flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    required
                    value={usernameDraft}
                    onChange={(e) => setUsernameDraft(e.target.value)}
                    placeholder={txt.usernamePh}
                    className="w-full min-h-9 px-2.5 py-1 rounded-[10px] bg-surface-low border border-outline-variant font-mono text-[13px] text-on-surface"
                  />
                  <button
                    type="submit"
                    className="min-h-9 px-3 rounded-full bg-primary text-on-primary text-[12px] font-semibold shrink-0 cursor-pointer"
                  >
                    {txt.save}
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-1">
                  <span className="font-display text-[18px] font-semibold truncate">@{displayName}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setUsernameDraft(displayName);
                      setEditingUsername(true);
                    }}
                    aria-label={txt.edit}
                    className="w-8 h-8 rounded-full inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container cursor-pointer"
                  >
                    <Pencil size={14} />
                  </button>
                </div>
              )}
              <div className="flex items-center gap-1.5 min-w-0">
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${syncDotColor}`} />
                <p className="text-[12px] text-on-surface-variant truncate">{syncLabel}</p>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-outline-variant/50 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck size={18} className="text-on-surface-variant shrink-0" />
              <span className="text-[12px] truncate">{user ? user.email || 'Cloud linked' : txt.guestLabel}</span>
            </div>
            {!user && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="h-9 px-3.5 rounded-full bg-primary text-on-primary text-[12px] font-semibold shrink-0 cursor-pointer"
              >
                {txt.signIn}
              </button>
            )}
          </div>
        </section>

        {appVersion && (
          <section>
            <button
              type="button"
              disabled={updateCheckStatus === 'checking'}
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={() => {
                clearDevHold();
                devHoldRef.current.triggered = false;
                devHoldRef.current.timer = setInterval(() => {
                  devHoldRef.current.elapsed += 1;
                  const remaining = 12 - devHoldRef.current.elapsed;
                  if (remaining > 0 && remaining <= 5) {
                    onDevTapHint?.(remaining);
                  }
                  if (remaining <= 0) {
                    clearDevHold();
                    devHoldRef.current.triggered = true;
                    onOpenDevTools?.();
                  }
                }, 1000);
              }}
              onPointerUp={clearDevHold}
              onPointerLeave={clearDevHold}
              onPointerCancel={clearDevHold}
              onClick={() => {
                if (devHoldRef.current.triggered) {
                  devHoldRef.current.triggered = false;
                  return;
                }
                if (updateCheckStatus === 'checking') return;
                clearTimeout(updateResetRef.current);
                if (!navigator.onLine) {
                  setUpdateCheckStatus('offline');
                  updateResetRef.current = setTimeout(() => setUpdateCheckStatus('idle'), 3000);
                  return;
                }
                setUpdateCheckStatus('checking');
                const delay = new Promise((resolve) => setTimeout(resolve, 3000));
                Promise.all([onCheckUpdate(), delay])
                  .then(([found]) => {
                    setUpdateCheckStatus(found ? 'available' : 'up-to-date');
                  })
                  .catch((err) => {
                    setUpdateCheckStatus(err?.message === 'offline' ? 'offline' : 'error');
                    updateResetRef.current = setTimeout(() => setUpdateCheckStatus('idle'), 3000);
                  });
              }}
              className={`w-full p-4 rounded-[16px] border flex items-center justify-between gap-3 text-left transition-colors cursor-pointer select-none active:scale-[0.99] disabled:cursor-wait ${
                updateCheckStatus === 'up-to-date'
                  ? 'bg-secondary-container/30 border-secondary/40 text-secondary'
                  : updateCheckStatus === 'available'
                    ? 'bg-primary-container/35 border-primary/45 text-primary'
                    : updateCheckStatus === 'error' || updateCheckStatus === 'offline'
                      ? 'bg-error-container/30 border-error/40 text-error'
                      : updateCheckStatus === 'checking'
                        ? 'bg-surface border-primary/40 text-on-surface'
                        : 'bg-surface border-outline-variant text-on-surface hover:bg-surface-low'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0 ${
                    updateCheckStatus === 'up-to-date'
                      ? 'bg-secondary/15 text-secondary'
                      : updateCheckStatus === 'available'
                        ? 'bg-primary/15 text-primary'
                        : updateCheckStatus === 'error' || updateCheckStatus === 'offline'
                          ? 'bg-error/15 text-error'
                          : 'bg-surface-container text-on-surface'
                  }`}
                >
                  <MorphIcon
                    icon={
                      updateCheckStatus === 'up-to-date'
                        ? Check
                        : updateCheckStatus === 'offline'
                          ? WifiOff
                          : updateCheckStatus === 'error'
                            ? AlertCircle
                            : RefreshCwData
                    }
                    size={16}
                    strokeWidth={updateCheckStatus === 'up-to-date' ? 2.4 : 2.1}
                    className={updateCheckStatus === 'checking' ? 'animate-spin text-primary' : ''}
                  />
                </span>
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold leading-tight truncate">{txt.checkUpdates}</p>
                  <p className="font-mono text-[12px] text-on-surface-variant tabular-nums">v{appVersion}</p>
                </div>
              </div>
              <span className="text-[12px] font-semibold shrink-0">
                {updateCheckStatus === 'checking'
                  ? txt.checkingUpdate
                  : updateCheckStatus === 'up-to-date'
                    ? txt.upToDate
                    : updateCheckStatus === 'available'
                      ? lang === 'en'
                        ? 'Update'
                        : lang === 'ja'
                          ? '更新あり'
                          : 'Có bản mới'
                      : updateCheckStatus === 'offline'
                        ? txt.offline
                        : updateCheckStatus === 'error'
                          ? txt.updateCheckFailed
                          : ''}
              </span>
            </button>
          </section>
        )}

        <section aria-label={txt.accountStats} className="grid grid-cols-3 gap-3">
          <article className="p-3 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-0.5">
            <span className="text-[12px] font-semibold text-on-surface-variant">{txt.weeks}</span>
            <span className="font-display text-[18px] font-semibold tabular-nums">{state.weeks.length}</span>
          </article>
          <article className="p-3 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-0.5">
            <span className="text-[12px] font-semibold text-on-surface-variant">{txt.shifts}</span>
            <span className="font-display text-[18px] font-semibold tabular-nums">{totalsAll.shifts}</span>
          </article>
          <article className="p-3 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-0.5">
            <span className="text-[12px] font-semibold text-on-surface-variant">{txt.hours}</span>
            <span className="font-display text-[18px] font-semibold tabular-nums">{Math.round(totalsAll.hours)}h</span>
          </article>
        </section>

        <section aria-label={txt.incomeGoals} className="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-3">
          <header className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold">{txt.incomeGoals}</h2>
              <p className="text-[12px] text-on-surface-variant">{isWeeklyGoal ? txt.weekly : txt.monthly}</p>
            </div>
            <button
              type="button"
              onClick={onOpenGoalModal}
              className="inline-flex items-center gap-1 min-h-9 px-3 py-1.5 rounded-full bg-surface-container border border-outline-variant text-on-surface text-[12px] font-semibold shrink-0 cursor-pointer active:scale-95"
            >
              <Target size={14} />
              <span>{txt.setGoal}</span>
            </button>
          </header>

          {goalAmount > 0 ? (
            <div className="p-3 rounded-[12px] bg-surface-low border border-outline-variant/60 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[12px] tabular-nums">
                  {formatMoney(goalCurrent, cur)} / {formatMoney(goalAmount, cur)}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-primary-container font-mono text-[12px] text-on-primary-container tabular-nums">
                  {goalPct}%
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-surface-high overflow-hidden">
                <motion.div
                  initial={false}
                  animate={{ width: `${goalPct}%` }}
                  transition={{ type: 'spring', stiffness: 260, damping: 30 }}
                  className="h-full rounded-full bg-primary"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] text-on-surface-variant tabular-nums">
                  {goalRemaining > 0 ? `${formatMoney(goalRemaining, cur)} ${txt.toGo}` : txt.goalHit}
                </span>
                <span className={`inline-flex items-center gap-1.5 text-[12px] font-semibold ${goalPace.text}`}>
                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${goalPace.dot}`} />
                  <span>{goalPace.label}</span>
                </span>
              </div>
            </div>
          ) : (
            <p className="text-[12px] text-on-surface-variant">{txt.noData}</p>
          )}
        </section>

        <section className="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[13px] font-semibold">{txt.language}</h2>
            <GliderTabs
              layoutId="profile-lang-glider"
              size="sm"
              value={lang}
              onChange={onSetLang}
              options={[
                { value: 'vi', ariaLabel: 'Tiếng Việt', label: <FlagIcon lang="vi" /> },
                { value: 'en', ariaLabel: 'English', label: <FlagIcon lang="en" /> },
                { value: 'ja', ariaLabel: '日本語', label: <FlagIcon lang="ja" /> }
              ]}
            />
          </div>
          <div className="pt-3 border-t border-outline-variant/50 flex items-center justify-between gap-3">
            <span className="text-[13px] font-semibold">{txt.currency}</span>
            <GliderTabs
              layoutId="profile-cur-glider"
              variant="primary"
              size="sm"
              value={cur}
              onChange={onSetCurrency}
              options={[
                { value: 'VND', label: 'đ' },
                { value: 'USD', label: '$' },
                { value: 'JPY', label: '¥' }
              ]}
            />
          </div>
        </section>

        <section className="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-3">
          <header className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold">{txt.workplaceManager}</h2>
              <p className="text-[12px] text-on-surface-variant">{txt.wpSub}</p>
            </div>
            <button
              type="button"
              onClick={() => onOpenWpModal(null)}
              className="inline-flex items-center gap-1 min-h-9 px-3 py-1.5 rounded-full bg-surface-container border border-outline-variant text-on-surface text-[12px] font-semibold shrink-0 cursor-pointer active:scale-95"
            >
              <Plus size={15} />
              <span>{txt.add}</span>
            </button>
          </header>

          <div className="flex flex-col gap-2">
            {state.settings.workplaces.length === 0 ? (
              <p className="text-[12px] text-on-surface-variant text-center py-2">{txt.noWpHint}</p>
            ) : (
              state.settings.workplaces.map((wp) => {
                const c = getWorkplaceColor(wp, state.settings);
                const isDef = state.settings.defaultWorkplace === wp;
                const rate = state.settings.workplaceRates[wp] || 0;
                return (
                  <div
                    key={wp}
                    className="p-3 rounded-[12px] bg-surface-low border border-outline-variant/60 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: c.hex }} />
                        <span className="text-[13px] font-semibold truncate">{wp}</span>
                      </div>
                      <p className="font-mono text-[12px] text-on-surface-variant tabular-nums mt-0.5 pl-4">
                        {formatRate(rate, cur)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          if (!isDef) onSetDefaultWp(wp);
                        }}
                        aria-label={isDef ? txt.defaultTag : txt.setDefault}
                        title={isDef ? txt.defaultTag : txt.setDefault}
                        aria-pressed={isDef}
                        className={`w-9 h-9 rounded-full inline-flex items-center justify-center hover:bg-surface-container cursor-pointer ${
                          isDef ? 'text-[#fbbc04]' : 'text-on-surface-variant hover:text-[#fbbc04]'
                        }`}
                      >
                        <Star size={16} fill={isDef ? 'currentColor' : 'none'} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenWpModal(wp)}
                        aria-label={txt.edit}
                        className="w-9 h-9 rounded-full inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container cursor-pointer"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteWp(wp)}
                        aria-label={txt.delete}
                        className="w-9 h-9 rounded-full inline-flex items-center justify-center text-error hover:bg-surface-container cursor-pointer"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {user && (
          <>
            <section className="rounded-[16px] bg-surface border border-outline-variant overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  setPwOpen((v) => !v);
                  setPwCur('');
                  setPw1('');
                  setPw2('');
                }}
                aria-expanded={pwOpen}
                className="w-full p-4 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-surface-low"
              >
                <div>
                  <h2 className="text-[15px] font-semibold">
                    {user.hasPassword ? txt.changePassword : txt.addPassword}
                  </h2>
                  <p className="text-[12px] text-on-surface-variant">
                    {user.hasPassword ? txt.pwSub : txt.addPwSub}
                  </p>
                </div>
                <ChevronDown size={20} className={`text-on-surface-variant transition-transform duration-200 ${pwOpen ? 'rotate-180' : ''}`} />
              </button>
              <AnimatePresence initial={false}>
                {pwOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="overflow-hidden"
                  >
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        onChangePassword(user.hasPassword ? pwCur : '', pw1, pw2, () => {
                          setPwOpen(false);
                          setPwCur('');
                          setPw1('');
                          setPw2('');
                        });
                      }}
                      className="px-4 pb-4 pt-3 border-t border-outline-variant/50 flex flex-col gap-2.5"
                    >
                      {user.hasPassword && (
                        <PasswordField
                          required
                          value={pwCur}
                          onChange={(e) => setPwCur(e.target.value)}
                          placeholder={txt.currentPw}
                          autoComplete="current-password"
                        />
                      )}
                      <PasswordField
                        minLength={6}
                        required
                        value={pw1}
                        onChange={(e) => setPw1(e.target.value)}
                        placeholder={txt.newPw}
                        autoComplete="new-password"
                      />
                      <PasswordField
                        minLength={6}
                        required
                        value={pw2}
                        onChange={(e) => setPw2(e.target.value)}
                        placeholder={txt.confirmPw}
                        autoComplete="new-password"
                      />
                      <button
                        type="submit"
                        className="min-h-[44px] px-4 py-2 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer"
                      >
                        {txt.save}
                      </button>
                    </form>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>

            <section className="pt-1 flex flex-col gap-3">
              <button
                type="button"
                onClick={onSignOut}
                className="w-full min-h-[44px] px-5 py-2.5 rounded-full bg-surface border border-outline-variant text-on-surface text-[13px] font-semibold cursor-pointer hover:bg-surface-container active:scale-[0.98]"
              >
                {txt.signOut}
              </button>
              <button
                type="button"
                onClick={onDeleteAccount}
                className="w-full min-h-[44px] px-5 py-2.5 rounded-full border border-error/40 text-error text-[13px] font-semibold cursor-pointer active:scale-[0.98]"
              >
                {txt.deleteAccount}
              </button>
            </section>
          </>
        )}

        <footer className="py-1 flex items-center justify-center gap-2 text-[12px] text-on-surface-variant">
          <span>© 2026 Salary Tracker</span>
          <span>·</span>
          <a href="https://github.com/aoe1920" target="_blank" rel="noopener noreferrer" className="hover:text-on-surface">
            aoe1920
          </a>
        </footer>
    </motion.main>
  );
}

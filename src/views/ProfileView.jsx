import React, { memo, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CalendarDays,
  Pencil,
  Plus,
  ShieldCheck,
  Star,
  Store,
  Timer,
  Trash2,
  User
} from 'lucide-react';
import { AlertCircle, Check, ChevronDown, ChevronUp, RefreshCw as RefreshCwData, WifiOff } from 'lucide';
import { MorphIcon } from 'morphicons/react';
import { FlagIcon, GliderTabs, INPUT_CLASS, PasswordField, RollingText } from '@/components/ui/primitives';
import {
  formatIsoToDisplay,
  formatMoney,
  formatRate,
  getGoalProgress,
  getWeekTotals,
  getWorkplaceColor
} from '@/lib/core';
import { t } from '@/lib/i18n';

export const ProfileView = memo(function ProfileView({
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
  onExportJson,
  onImportJson,
  onDevTapHint,
  onOpenDevTools
}) {
  const [editingUsername, setEditingUsername] = useState(false);
  const [usernameDraft, setUsernameDraft] = useState(user?.username || 'guest');
  const [pwOpen, setPwOpen] = useState(false);
  const [pwCur, setPwCur] = useState('');
  const [pw1, setPw1] = useState('');
  const [pw2, setPw2] = useState('');
  const [updateCheckStatus, setUpdateCheckStatus] = useState(
    updateStatus === 'up-to-date' || updateStatus === 'available' ? updateStatus : 'idle'
  );
  const prevUpdateCheckStatusRef = useRef(updateCheckStatus);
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
    if (updateStatus === 'checking') return;
    if (updateStatus === 'up-to-date' || updateStatus === 'available') {
      setUpdateCheckStatus(updateStatus);
      return;
    }
    if (updateStatus === 'idle' && updateCheckStatus === 'checking') {
      setUpdateCheckStatus('idle');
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
  const goal = getGoalProgress(state);
  const goalAmount = goal.amount;
  const goalCurrent = goal.current;
  const goalPct = goal.pct;
  const goalRemaining = goal.remaining;
  const goalDaysLabel = lang === 'en' ? `${goal.goalDays} days` : lang === 'ja' ? `${goal.goalDays}日間` : `${goal.goalDays} ngày`;
  const goalRangeLabel = `${goalDaysLabel} · ${formatIsoToDisplay(goal.startDate)} – ${formatIsoToDisplay(goal.endDate)}`;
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
      custom={direction}
      variants={{
        enter: (d) => ({ opacity: 0, x: d * 24 }),
        center: { opacity: 1, x: 0, transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] } },
        exit: (d) => ({ opacity: 0, x: d * -18, transition: { duration: 0.18, ease: [0.4, 0, 0.2, 1] } })
      }}
      initial="enter"
      animate="center"
      exit="exit"
      className="mx-auto w-full max-w-[430px] flex-1 bg-bg border-x border-outline-variant/40 px-3 pt-3 pb-[84px] flex flex-col gap-3 will-change-transform"
    >
        <section className="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-4">
          <div className="flex flex-col items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onOpenAvatarPicker}
              aria-label={txt.chooseAvatar}
              className="relative w-[72px] h-[72px] rounded-full p-[3.5px] shrink-0 cursor-pointer active:scale-95 transition-transform"
            >
              <span className="live-avatar-ring absolute inset-0 rounded-full" aria-hidden="true" />
              <span className="relative z-10 w-full h-full rounded-full bg-primary-container text-on-primary-container ring-2 ring-surface flex items-center justify-center overflow-hidden">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={avatarDataUrl || 'default-avatar'}
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.94 }}
                    transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                    className="w-full h-full rounded-full flex items-center justify-center overflow-hidden"
                  >
                    {avatarDataUrl ? (
                      <img src={avatarDataUrl} alt="" className="w-full h-full rounded-full object-cover" />
                    ) : (
                      <User size={30} />
                    )}
                  </motion.span>
                </AnimatePresence>
              </span>
              <span className="z-20 absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-surface border border-outline-variant text-on-surface flex items-center justify-center">
                <Pencil size={12} />
              </span>
            </button>
            <div className="w-full flex justify-center min-w-0">
              {editingUsername ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const clean = usernameDraft.trim().replace(/^@+/, '');
                    if (clean) onSaveUsername(clean);
                    setEditingUsername(false);
                  }}
                  className="w-full flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    required
                    value={usernameDraft}
                    onChange={(e) => setUsernameDraft(e.target.value)}
                    placeholder={txt.usernamePh}
                    className={INPUT_CLASS}
                  />
                  <button
                    type="submit"
                    className="min-h-9 px-3 rounded-full bg-primary text-on-primary text-[12px] font-semibold shrink-0 cursor-pointer"
                  >
                    {txt.saveUsername}
                  </button>
                </form>
              ) : (
                <AnimatePresence mode="wait" initial={false}>
                  <motion.button
                    key={displayName}
                    type="button"
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.94 }}
                    transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                    onClick={() => {
                      setUsernameDraft(displayName);
                      setEditingUsername(true);
                    }}
                    aria-label={txt.edit}
                    className="font-display text-[18px] font-semibold truncate text-center cursor-pointer hover:opacity-80 active:opacity-60 max-w-full block"
                  >
                    @{displayName}
                  </motion.button>
                </AnimatePresence>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-outline-variant/50 flex flex-col gap-3">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={user?.id || 'guest'}
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <ShieldCheck size={18} className="text-on-surface-variant shrink-0" />
                  <span className="text-[12px] truncate">{user ? user.email || 'Cloud linked' : txt.guestLabel}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${syncDotColor}`} />
                  <p className="text-[12px] text-on-surface-variant whitespace-nowrap">{syncLabel}</p>
                </div>
              </motion.div>
            </AnimatePresence>
            <div className="pt-3 border-t border-outline-variant/50">
              <div className="relative h-[44px] w-full">
                <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
                  <defs>
                    <filter id="liquid-merge-auth">
                      <feGaussianBlur in="SourceGraphic" stdDeviation="6.5" result="blur" />
                      <feColorMatrix
                        in="blur"
                        mode="matrix"
                        values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9"
                        result="goo"
                      />
                      <feComposite in="SourceGraphic" in2="goo" operator="atop" />
                    </filter>
                  </defs>
                </svg>

                <motion.div
                  aria-hidden="true"
                  initial={false}
                  animate={{ opacity: user ? 1 : 0 }}
                  transition={{ duration: 0.14, delay: user ? 0 : 0.14 }}
                  style={{ filter: 'url(#liquid-merge-auth)' }}
                  className="pointer-events-none absolute inset-0"
                >
                  <motion.span
                    initial={false}
                    animate={{ x: user ? 0 : 14, scaleX: user ? 1 : 1.06 }}
                    transition={{ duration: 0.24, ease: [0.32, 0.72, 0, 1] }}
                    className="absolute inset-y-0 left-0 w-[calc(50%-6px)] rounded-full bg-primary overflow-hidden origin-left will-change-transform"
                  >
                    <motion.span
                      initial={false}
                      animate={{ opacity: user ? 1 : 0 }}
                      transition={{ duration: 0.16, ease: 'easeOut' }}
                      className="absolute inset-0 bg-error"
                    />
                  </motion.span>
                  <motion.span
                    initial={false}
                    animate={{ x: user ? 0 : -14, scaleX: user ? 1 : 1.06 }}
                    transition={{ duration: 0.24, ease: [0.32, 0.72, 0, 1] }}
                    className="absolute inset-y-0 right-0 w-[calc(50%-6px)] rounded-full bg-primary origin-right will-change-transform"
                  />
                </motion.div>

                <div
                  className={`absolute inset-0 grid grid-cols-2 gap-3 ${
                    user ? 'pointer-events-auto' : 'pointer-events-none'
                  }`}
                >
                  <button
                    type="button"
                    tabIndex={user ? 0 : -1}
                    aria-hidden={!user}
                    onClick={onDeleteAccount}
                    className="w-full h-[44px] px-4 rounded-full bg-transparent text-surface text-[13px] font-semibold cursor-pointer hover:opacity-90 active:scale-[0.98] whitespace-nowrap"
                  >
                    <motion.span
                      initial={false}
                      animate={{ opacity: user ? 1 : 0, x: user ? 0 : 12 }}
                      transition={{ duration: 0.12, delay: user ? 0.1 : 0 }}
                      className="inline-block"
                    >
                      {txt.deleteAccount}
                    </motion.span>
                  </button>
                  <button
                    type="button"
                    tabIndex={user ? 0 : -1}
                    aria-hidden={!user}
                    onClick={onSignOut}
                    className="w-full h-[44px] px-4 rounded-full bg-transparent text-on-primary text-[13px] font-semibold cursor-pointer hover:opacity-90 active:scale-[0.98] whitespace-nowrap"
                  >
                    <motion.span
                      initial={false}
                      animate={{ opacity: user ? 1 : 0, x: user ? 0 : -12 }}
                      transition={{ duration: 0.12, delay: user ? 0.1 : 0 }}
                      className="inline-block"
                    >
                      {txt.signOut}
                    </motion.span>
                  </button>
                </div>

                <motion.button
                  type="button"
                  tabIndex={user ? -1 : 0}
                  aria-hidden={Boolean(user)}
                  onClick={onOpenAuth}
                  initial={false}
                  animate={{
                    opacity: user ? 0 : 1,
                    scale: user ? 0.97 : 1
                  }}
                  transition={{
                    duration: 0.18,
                    delay: user ? 0 : 0.12,
                    ease: [0.22, 1, 0.36, 1]
                  }}
                  className={`absolute inset-0 w-full h-[44px] px-4 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer hover:opacity-90 active:scale-[0.98] will-change-transform ${
                    user ? 'pointer-events-none' : 'pointer-events-auto'
                  }`}
                >
                  {txt.signIn}
                </motion.button>
              </div>
            </div>
          </div>
        </section>

        <section aria-label={txt.accountStats} className="grid grid-cols-3 gap-3">
          <article className="p-3 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-1">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[12px] font-semibold text-on-surface-variant truncate">{txt.weeks}</span>
              <CalendarDays size={15} className="text-on-surface-variant shrink-0" />
            </div>
            <span className="font-display text-[18px] font-semibold tabular-nums">
              <RollingText value={state.weeks.length} />
            </span>
          </article>
          <article className="p-3 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-1">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[12px] font-semibold text-on-surface-variant truncate">{txt.shifts}</span>
              <Store size={15} className="text-on-surface-variant shrink-0" />
            </div>
            <span className="font-display text-[18px] font-semibold tabular-nums">
              <RollingText value={totalsAll.shifts} />
            </span>
          </article>
          <article className="p-3 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-1">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[12px] font-semibold text-on-surface-variant truncate">{txt.hours}</span>
              <Timer size={15} className="text-on-surface-variant shrink-0" />
            </div>
            <span className="font-display text-[18px] font-semibold tabular-nums">
              <RollingText value={`${Math.round(totalsAll.hours)}h`} />
            </span>
          </article>
        </section>

        <section aria-label={txt.incomeGoals} className="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-3">
          <header className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold">{txt.incomeGoals}</h2>
              <p
                aria-hidden={goalAmount <= 0}
                className={`text-[12px] text-on-surface-variant tabular-nums ${goalAmount > 0 ? '' : 'invisible select-none'}`}
              >
                {goalAmount > 0 ? goalRangeLabel : '\u00A0'}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenGoalModal}
              aria-label={txt.setGoal}
              title={txt.setGoal}
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-primary text-on-primary shrink-0 cursor-pointer hover:opacity-90 active:scale-95"
            >
              <Pencil size={16} />
            </button>
          </header>

          {goalAmount > 0 ? (
            <div className="p-3 rounded-[12px] bg-surface-low border border-outline-variant/60 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[12px] tabular-nums">
                  <RollingText value={formatMoney(goalCurrent, cur)} /> / <RollingText value={formatMoney(goalAmount, cur)} />
                </span>
                <span className="px-2 py-0.5 rounded-full bg-primary-container font-mono text-[12px] text-on-primary-container tabular-nums">
                  <RollingText value={`${goalPct}%`} />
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
              <span className="text-[12px] text-on-surface-variant tabular-nums">
                {goalRemaining > 0 ? (
                  <>
                    <RollingText value={formatMoney(goalRemaining, cur)} /> {txt.toGo}
                  </>
                ) : (
                  txt.goalHit
                )}
              </span>
            </div>
          ) : (
            <p className="text-[13px] text-on-surface-variant text-center py-2">{txt.emptyLabel}</p>
          )}
        </section>

        <section className="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[15px] font-semibold">{txt.language}</h2>
            <GliderTabs
              size="sm"
              className="w-[168px]"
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
            <h2 className="text-[15px] font-semibold">{txt.currency}</h2>
            <GliderTabs
              size="sm"
              className="w-[168px]"
              value={cur}
              onChange={onSetCurrency}
              options={[
                { value: 'VND', label: 'VND' },
                { value: 'USD', label: 'USD' },
                { value: 'JPY', label: 'JPY' }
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
              aria-label={txt.addWp}
              title={txt.addWp}
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-primary text-on-primary shrink-0 cursor-pointer hover:opacity-90 active:scale-95"
            >
              <Plus size={18} />
            </button>
          </header>

          <div className="flex flex-col gap-2">
            {state.settings.workplaces.length === 0 ? (
              <p className="text-[13px] text-on-surface-variant text-center py-2">{txt.emptyLabel}</p>
            ) : (
              state.settings.workplaces.map((wp) => {
                const c = getWorkplaceColor(wp, state.settings);
                const isDef = state.settings.defaultWorkplace === wp;
                const rate = state.settings.workplaceRates[wp] || 0;
                return (
                  <div
                    key={wp}
                    role="button"
                    tabIndex={0}
                    onClick={() => onOpenWpModal(wp)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onOpenWpModal(wp);
                      }
                    }}
                    className="p-3 rounded-[12px] bg-surface-low border border-outline-variant/60 flex items-center justify-between gap-2 cursor-pointer hover:bg-surface-container/60 active:scale-[0.99] transition-all"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: c.hex }} />
                        <span className="text-[13px] font-semibold truncate">{wp}</span>
                      </div>
                      <p className="font-mono text-[12px] text-on-surface-variant tabular-nums mt-0.5 pl-4">
                        <RollingText value={formatRate(rate, cur)} />
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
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
                        disabled={state.settings.workplaces.length <= 1}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (state.settings.workplaces.length <= 1) return;
                          onDeleteWp(wp);
                        }}
                        aria-label={txt.delete}
                        className="w-9 h-9 rounded-full inline-flex items-center justify-center text-error hover:bg-surface-container cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed disabled:pointer-events-none"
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

        <AnimatePresence initial={false}>
          {user && (
            <motion.div
              key="password-card"
              initial={{ height: 0, opacity: 0, marginTop: -12 }}
              animate={{ height: 'auto', opacity: 1, marginTop: 0 }}
              exit={{ height: 0, opacity: 0, marginTop: -12 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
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
                  <span className="text-on-surface-variant shrink-0">
                    <MorphIcon icon={pwOpen ? ChevronUp : ChevronDown} size={20} strokeWidth={2} />
                  </span>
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
                          {txt.savePassword}
                        </button>
                      </form>
                    </motion.div>
                  )}
                </AnimatePresence>
              </section>
            </motion.div>
          )}
        </AnimatePresence>

        {appVersion && (
          <section>
            <button
              type="button"
              disabled={updateCheckStatus === 'checking'}
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={() => {
                if (updateCheckStatus === 'checking') return;
                clearDevHold();
                devHoldRef.current.triggered = false;
                devHoldRef.current.timer = setInterval(() => {
                  devHoldRef.current.elapsed += 1;
                  const remaining = 7 - devHoldRef.current.elapsed;
                  if (remaining > 0 && remaining <= 3) {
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
                  prevUpdateCheckStatusRef.current = updateCheckStatus;
                  setUpdateCheckStatus('offline');
                  updateResetRef.current = setTimeout(() => setUpdateCheckStatus(prevUpdateCheckStatusRef.current), 3000);
                  return;
                }
                prevUpdateCheckStatusRef.current = updateCheckStatus;
                setUpdateCheckStatus('checking');
                onCheckUpdate()
                  .then((found) => {
                    if (found === null) {
                      setUpdateCheckStatus(prevUpdateCheckStatusRef.current);
                      return;
                    }
                    setUpdateCheckStatus(found ? 'available' : 'up-to-date');
                  })
                  .catch((err) => {
                    setUpdateCheckStatus(err?.message === 'offline' ? 'offline' : 'error');
                    updateResetRef.current = setTimeout(() => setUpdateCheckStatus(prevUpdateCheckStatusRef.current), 3000);
                  });
              }}
              className={`w-full p-4 rounded-[16px] border flex items-center justify-between gap-3 text-left transition-colors cursor-pointer select-none active:scale-[0.99] disabled:cursor-wait disabled:pointer-events-none ${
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

        <section aria-label={txt.dataAndBackup} className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onExportJson}
            className="w-full min-h-[44px] px-3 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer hover:opacity-90 active:scale-[0.98] whitespace-nowrap"
          >
            {txt.exportJson}
          </button>
          <label className="w-full min-h-[44px] px-3 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer hover:opacity-90 active:scale-[0.98] inline-flex items-center justify-center text-center whitespace-nowrap">
            <span>{txt.importJson}</span>
            <input
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) onImportJson(file);
              }}
            />
          </label>
        </section>

        <footer className="py-1 flex items-center justify-center gap-2 text-[12px] text-on-surface-variant">
          <span>© 2026 Salary Tracker</span>
          <span>·</span>
          <a href="https://github.com/aoe1920" target="_blank" rel="noopener noreferrer" className="hover:text-on-surface">
            aoe1920
          </a>
        </footer>
    </motion.main>
  );
});

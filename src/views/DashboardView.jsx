import React from 'react';
import { motion } from 'motion/react';
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Clock, Pencil, Plus, Store, Timer } from 'lucide-react';
import appLogo from '@/assets/logo.png';
import { ThemeToggleButton } from '@/components/ui/primitives';
import {
  formatHoursLong,
  formatMoney,
  formatRate,
  formatShiftShortDate,
  formatShortMoney,
  getDailySeries,
  getShiftEarnings,
  getShiftRate,
  getWeekDateRange,
  getWeekTotals,
  getWorkplaceColor
} from '@/lib/core';
import { DAY_LABELS, SHIFT_TYPE_LABELS, t } from '@/lib/i18n';

export function DashboardView({
  state,
  currentWeek,
  theme,
  syncState,
  onToggleTheme,
  onEditWeek,
  onNewWeek,
  onOpenAllWeeks,
  onJumpCurrentWeek,
  onStepWeek,
  onAddShift,
  onEditShift
}) {
  const lang = state.settings.language;
  const cur = state.settings.currency;
  const txt = t(lang);
  const totals = getWeekTotals(currentWeek, state.settings);
  const daily = getDailySeries(currentWeek, state.settings);
  const peakSalary = Math.max(0, ...daily.map((d) => d.salary));
  const maxDaily = Math.max(1, peakSalary);
  const currentIdx = state.weeks.findIndex((w) => w.id === currentWeek.id);
  const latestIdx = state.weeks.length - 1;
  const isLatest = currentIdx === latestIdx;
  const canPrev = currentIdx > 0;
  const canNext = currentIdx >= 0 && currentIdx < latestIdx;
  const prevWeek = canPrev ? state.weeks[currentIdx - 1] : null;
  const prevTotals = prevWeek ? getWeekTotals(prevWeek, state.settings) : null;
  const deltaPct =
    prevTotals && prevTotals.salary > 0
      ? Math.round(((totals.salary - prevTotals.salary) / prevTotals.salary) * 1000) / 10
      : null;
  const uniqueWorkplaces = new Set(currentWeek.shifts.map((s) => s.workplace)).size;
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

  const weeklyGoalPct =
    state.settings.goalPeriod === 'weekly' && state.settings.goalAmount > 0
      ? Math.min(100, Math.round((totals.salary / state.settings.goalAmount) * 100))
      : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto w-full max-w-[430px] min-h-[100dvh] bg-bg border-x border-outline-variant/40 flex flex-col pb-[80px]"
    >
      <header className="sticky top-0 z-20 bg-bg/90 backdrop-blur-md border-b border-outline-variant/60 px-4 pt-safe pb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <img src={appLogo} alt={txt.appName} className="w-9 h-9 rounded-[10px] shrink-0 object-cover" />
          <div className="min-w-0">
            <h1 className="font-display text-[15px] font-semibold leading-tight truncate">{txt.appName}</h1>
            <div className="flex items-center gap-1.5">
              <p className="text-[12px] text-on-surface-variant tabular-nums truncate">{todayStr}</p>
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${syncColor}`} title={syncState} />
            </div>
          </div>
        </div>
        <ThemeToggleButton theme={theme} onToggle={onToggleTheme} />
      </header>

      <main className="flex-1 px-4 pt-4 flex flex-col gap-5">
        <section aria-label="Week selector" className="rounded-[16px] bg-surface border border-outline-variant overflow-hidden">
          <div className="p-3.5 flex items-start justify-between gap-2">
            <button type="button" onClick={onEditWeek} className="min-w-0 text-left flex flex-col gap-0.5 cursor-pointer">
              <div className="flex items-center gap-1.5">
                <h2 className="font-display text-[18px] font-semibold leading-tight truncate">{currentWeek.name}</h2>
                <Pencil size={14} className="text-on-surface-variant shrink-0" />
              </div>
              <p className="font-mono text-[12px] text-on-surface-variant tabular-nums">{getWeekDateRange(currentWeek)}</p>
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              {!isLatest && (
                <button
                  type="button"
                  onClick={onJumpCurrentWeek}
                  className="inline-flex items-center gap-1 h-9 px-2.5 rounded-full bg-surface-container text-on-surface text-[12px] font-semibold cursor-pointer active:scale-95"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                  <span>{txt.current}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenAllWeeks}
                aria-label={txt.allWeeksTitle}
                className="inline-flex items-center gap-1 h-9 px-2.5 rounded-full bg-surface-low border border-outline-variant text-on-surface text-[12px] font-semibold cursor-pointer hover:bg-surface-container active:scale-95"
              >
                <CalendarDays size={14} />
                <span>{txt.all}</span>
              </button>
              <button
                type="button"
                onClick={onNewWeek}
                className="inline-flex items-center gap-1 h-9 px-2.5 rounded-full bg-surface-low border border-outline-variant text-on-surface text-[12px] font-semibold cursor-pointer hover:bg-surface-container active:scale-95"
              >
                <Plus size={14} />
                <span>{txt.newShort}</span>
              </button>
            </div>
          </div>

          <div className="px-3.5 pb-3 pt-2.5 border-t border-outline-variant/50 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onStepWeek(-1)}
              disabled={!canPrev}
              aria-label="Previous week"
              className="w-10 h-10 rounded-full bg-surface-low border border-outline-variant/70 flex items-center justify-center text-on-surface shrink-0 cursor-pointer hover:bg-surface-container active:scale-95 disabled:opacity-40 disabled:pointer-events-none"
            >
              <ChevronLeft size={19} />
            </button>
            <button
              type="button"
              onClick={onOpenAllWeeks}
              aria-label={txt.allWeeksTitle}
              className="flex-1 h-10 px-3.5 rounded-full bg-surface-low border border-outline-variant/70 flex items-center justify-center gap-2 cursor-pointer hover:bg-surface-container active:scale-[0.98]"
            >
              {isLatest && <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />}
              <span className="text-[12px] font-semibold tabular-nums">W{currentIdx + 1}</span>
              <span className="text-on-surface-variant">·</span>
              <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">{formatShortMoney(totals.salary, cur)}</span>
              <ChevronDown size={15} className="text-on-surface-variant" />
            </button>
            <button
              type="button"
              onClick={() => onStepWeek(1)}
              disabled={!canNext}
              aria-label="Next week"
              className="w-10 h-10 rounded-full bg-surface-low border border-outline-variant/70 flex items-center justify-center text-on-surface shrink-0 cursor-pointer hover:bg-surface-container active:scale-95 disabled:opacity-40 disabled:pointer-events-none"
            >
              <ChevronRight size={19} />
            </button>
          </div>
        </section>

        <section aria-label="Weekly summary" className="flex flex-col gap-3">
          <article className="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-1.5">
            <header className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">{txt.weekIncome}</span>
              {deltaPct !== null && (
                <span className="px-2.5 py-0.5 rounded-full bg-primary-container font-mono text-[12px] text-on-primary-container tabular-nums">
                  {deltaPct >= 0 ? '+' : ''}{deltaPct}% vs W{currentIdx}
                </span>
              )}
            </header>
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-display text-[28px] font-bold leading-tight tabular-nums">{formatMoney(totals.salary, cur)}</p>
              <span className="text-[12px] text-on-surface-variant tabular-nums shrink-0">{txt.netEst}</span>
            </div>
            {state.settings.goalPeriod === 'weekly' && state.settings.goalAmount > 0 && (
              <div className="pt-2 mt-1 border-t border-outline-variant/50 flex flex-col gap-1">
                <div className="flex justify-between font-mono text-[11px] text-on-surface-variant tabular-nums">
                  <span>{txt.incomeGoals}</span>
                  <span>{weeklyGoalPct}% · {formatMoney(state.settings.goalAmount, cur)}</span>
                </div>
                <div className="h-2 rounded-full bg-surface-container overflow-hidden">
                  <motion.div
                    initial={false}
                    animate={{ width: `${weeklyGoalPct}%` }}
                    transition={{ type: 'spring', stiffness: 260, damping: 30 }}
                    className="h-full rounded-full bg-primary"
                  />
                </div>
              </div>
            )}
          </article>

          <div className="grid grid-cols-2 gap-2.5 items-stretch">
            <article className="h-full p-3.5 rounded-[16px] bg-surface border border-outline-variant flex flex-col justify-between gap-1">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">{txt.totalHours}</span>
                <Timer size={16} className="text-on-surface-variant" />
              </div>
              <div>
                <p className="font-display text-[22px] font-semibold leading-tight tabular-nums">{formatHoursLong(totals.hours)}</p>
                <p className="text-[12px] text-on-surface-variant tabular-nums">{totals.avgHours.toFixed(1)}h {txt.avgShift}</p>
              </div>
            </article>

            <article className="h-full p-3.5 rounded-[16px] bg-surface border border-outline-variant flex flex-col justify-between gap-1">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">{txt.shiftsCount}</span>
                <Store size={16} className="text-on-surface-variant" />
              </div>
              <div>
                <p className="font-display text-[22px] font-semibold leading-tight tabular-nums">{totals.shiftCount} {txt.shifts.toLowerCase()}</p>
                <p className="text-[12px] text-on-surface-variant tabular-nums">{uniqueWorkplaces} {txt.workplaces}</p>
              </div>
            </article>
          </div>

          <article className="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-3">
            <header className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold">{txt.trend7d}</span>
              <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">{txt.peak}: {formatMoney(peakSalary, cur)}</span>
            </header>
            <div className="grid grid-cols-7 gap-2 items-end h-24 pt-2" role="img" aria-label="Daily income bar chart">
              {daily.map((d) => {
                const hasData = d.salary > 0;
                const pct = hasData ? Math.max(12, Math.round((d.salary / maxDaily) * 100)) : 0;
                const isPeak = hasData && d.salary === peakSalary;
                return (
                  <div key={d.day} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    {hasData ? (
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${pct}%` }}
                        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                        className="w-full rounded-[10px] bg-primary"
                      />
                    ) : (
                      <div className="w-full rounded-full bg-surface-high" style={{ height: 4 }} />
                    )}
                    <span className={`font-mono text-[12px] ${isPeak ? 'text-on-surface font-semibold' : 'text-on-surface-variant'}`}>
                      {DAY_LABELS[lang][d.day]}
                    </span>
                  </div>
                );
              })}
            </div>
          </article>
        </section>

        <section aria-label="Shifts list" className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-[18px] font-semibold">{txt.shiftsTitle}</h2>
            <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">{totals.shiftCount} {txt.logged}</span>
          </div>

          {currentWeek.shifts.length === 0 ? (
            <div className="rounded-[16px] bg-surface border border-outline-variant py-6 px-4 flex flex-col items-center text-center gap-2">
              <div className="w-10 h-10 rounded-full bg-surface-low text-on-surface-variant flex items-center justify-center">
                <Clock size={19} />
              </div>
              <p className="text-[14px] font-semibold">{txt.emptyShiftsTitle}</p>
              <p className="text-[12px] text-on-surface-variant max-w-[240px]">{txt.emptyShiftsDesc}</p>
              <button
                type="button"
                onClick={onAddShift}
                className="mt-1 h-10 px-4 rounded-full bg-primary text-on-primary text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer active:scale-95"
              >
                <Plus size={16} />
                <span>{txt.addShift}</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {currentWeek.shifts.map((s) => {
                const color = getWorkplaceColor(s.workplace, state.settings);
                const earned = getShiftEarnings(s, state.settings);
                const rate = getShiftRate(s, state.settings);
                const meta = [formatRate(rate, cur)];
                if (s.otRate !== 1) meta.push(`${s.otRate}x OT`);
                if (s.allowance > 0) meta.push(`+${formatMoney(s.allowance, cur)}`);
                if (s.deduction > 0) meta.push(`-${formatMoney(s.deduction, cur)}`);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onEditShift(s)}
                    className="w-full text-left p-3.5 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-2 cursor-pointer hover:bg-surface-low active:scale-[0.99] transition-colors"
                  >
                    <header className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[13px] font-semibold tabular-nums">
                          {DAY_LABELS[lang][s.day]}, {formatShiftShortDate(currentWeek, s.day)}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant text-[12px] font-semibold shrink-0">
                          {SHIFT_TYPE_LABELS[lang][s.type]}
                        </span>
                      </div>
                      <span className="text-[15px] font-semibold tabular-nums shrink-0">{formatMoney(earned, cur)}</span>
                    </header>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[13px] text-on-surface-variant tabular-nums">
                        {s.start} – {s.end} · {Number(s.hours).toFixed(1)}h
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-on-surface-variant shrink-0 max-w-[150px]">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ background: color.hex }} />
                        <span className="truncate">{s.workplace}</span>
                      </span>
                    </div>
                    <footer className="pt-1.5 border-t border-outline-variant/50 flex items-center justify-between gap-2">
                      <span className="font-mono text-[12px] text-on-surface-variant tabular-nums truncate">{meta.join(' · ')}</span>
                      {s.note && <span className="text-[12px] text-on-surface-variant truncate max-w-[45%]">{s.note}</span>}
                    </footer>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </motion.div>
  );
}

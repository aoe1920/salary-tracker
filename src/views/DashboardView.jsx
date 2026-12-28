import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Plus, Store, Timer, Trash2 } from 'lucide-react';
import { ArrowDown, ArrowUp } from 'lucide';
import { MorphIcon } from 'morphicons/react';
import { RollingText } from '@/components/ui/primitives';
import {
  formatHoursLong,
  formatMoney,
  formatRate,
  formatShiftShortDate,
  formatWeekName,
  getDailySeries,
  getShiftEarnings,
  getShiftRate,
  getWeekDateRange,
  getWeekTotals,
  getWorkplaceColor
} from '@/lib/core';
import { DAY_LABELS, SHIFT_TYPE_LABELS, t } from '@/lib/i18n';

function useHoldRepeat(action, enabled) {
  const actionRef = useRef(action);
  const enabledRef = useRef(enabled);
  const delayRef = useRef(null);
  const intervalRef = useRef(null);

  actionRef.current = action;
  enabledRef.current = enabled;

  const stop = () => {
    clearTimeout(delayRef.current);
    clearInterval(intervalRef.current);
    delayRef.current = null;
    intervalRef.current = null;
  };

  useEffect(() => {
    if (!enabled) stop();
  }, [enabled]);

  useEffect(() => stop, []);

  const start = (e) => {
    if (!enabledRef.current) return;
    if (e.button !== undefined && e.button !== 0) return;
    stop();
    actionRef.current();
    delayRef.current = setTimeout(() => {
      intervalRef.current = setInterval(() => {
        if (!enabledRef.current) {
          stop();
          return;
        }
        actionRef.current();
      }, 150);
    }, 380);
  };

  const onKeyDown = (e) => {
    if (!enabledRef.current) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      actionRef.current();
    }
  };

  return {
    onPointerDown: start,
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    onContextMenu: (e) => e.preventDefault(),
    onKeyDown
  };
}

const SwipeableShiftCard = memo(function SwipeableShiftCard({ shift, isOpen, onOpenChange, onEdit, onDelete, deleteLabel, children }) {
  const cardRef = useRef(null);
  const deleteBgRef = useRef(null);
  const dragRef = useRef({
    active: false,
    locked: null,
    pointerId: null,
    startX: 0,
    startY: 0,
    baseOffset: 0,
    currentOffset: 0,
    moved: false
  });
  const revealW = 60;

  useEffect(() => {
    const el = cardRef.current;
    const bg = deleteBgRef.current;
    if (!el || dragRef.current.active) return;
    el.style.transition = 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)';
    el.style.transform = `translate3d(${isOpen ? -revealW : 0}px, 0, 0)`;
    if (bg) {
      bg.style.transition = isOpen ? 'none' : 'opacity 220ms ease';
      bg.style.opacity = isOpen ? '1' : '0';
    }
  }, [isOpen]);

  const handlePointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    const baseOffset = isOpen ? -revealW : 0;
    dragRef.current = {
      active: true,
      locked: null,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      baseOffset,
      currentOffset: baseOffset,
      moved: false
    };
  };

  const handlePointerMove = (e) => {
    const st = dragRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;
    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;
    if (!st.locked) {
      if (Math.abs(dy) > 8 && Math.abs(dy) >= Math.abs(dx)) {
        st.active = false;
        return;
      }
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        st.locked = 'x';
        st.moved = true;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        if (cardRef.current) cardRef.current.style.transition = 'none';
      } else {
        return;
      }
    }
    const raw = st.baseOffset + dx;
    const clamped = raw > 0 ? 0 : raw < -revealW - 10 ? -revealW - 10 + (raw + revealW + 10) * 0.25 : raw;
    st.currentOffset = clamped;
    if (cardRef.current) {
      cardRef.current.style.transform = `translate3d(${clamped}px, 0, 0)`;
    }
    if (deleteBgRef.current) {
      deleteBgRef.current.style.transition = 'none';
      deleteBgRef.current.style.opacity = clamped < -1 ? '1' : '0';
    }
  };

  const finishDrag = (e) => {
    const st = dragRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;
    st.active = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    if (st.locked !== 'x') return;
    const shouldOpen = st.currentOffset < -revealW * 0.45;
    if (cardRef.current) {
      cardRef.current.style.transition = 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)';
      cardRef.current.style.transform = `translate3d(${shouldOpen ? -revealW : 0}px, 0, 0)`;
    }
    if (deleteBgRef.current) {
      deleteBgRef.current.style.transition = shouldOpen ? 'none' : 'opacity 220ms ease';
      deleteBgRef.current.style.opacity = shouldOpen ? '1' : '0';
    }
    onOpenChange(shouldOpen ? shift.id : null);
  };

  return (
    <div style={{ contain: 'layout style paint' }} className="relative rounded-[16px] overflow-hidden">
      <div
        ref={deleteBgRef}
        style={{ opacity: isOpen ? 1 : 0 }}
        className="absolute inset-y-[1px] inset-x-[1px] rounded-[15px] bg-error overflow-hidden flex justify-end"
      >
        <button
          type="button"
          onClick={() => {
            onOpenChange(null);
            onDelete(shift);
          }}
          aria-label={deleteLabel}
          className="w-[60px] h-full text-surface inline-flex items-center justify-center cursor-pointer active:opacity-80"
        >
          <Trash2 size={18} strokeWidth={2.2} />
        </button>
      </div>
      <button
        ref={cardRef}
        type="button"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onClick={() => {
          if (dragRef.current.moved) {
            dragRef.current.moved = false;
            return;
          }
          if (isOpen) {
            onOpenChange(null);
            return;
          }
          onEdit(shift);
        }}
        className="relative z-10 w-full text-left p-3.5 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-2 cursor-pointer hover:bg-surface-low transition-colors touch-pan-y"
      >
        {children}
      </button>
    </div>
  );
});

export const DashboardView = memo(function DashboardView({
  direction = 0,
  state,
  currentWeek,
  onEditWeek,
  onNewWeek,
  onDeleteWeek,
  onOpenAllWeeks,
  onStepWeek,
  onOpenPaySlip,
  onAddShift,
  onEditShift,
  onDeleteShift
}) {
  const [swipedShiftId, setSwipedShiftId] = useState(null);
  const lang = state.settings.language;
  const cur = state.settings.currency;
  const txt = t(lang);
  const totals = useMemo(() => getWeekTotals(currentWeek, state.settings), [currentWeek, state.settings]);
  const daily = useMemo(() => getDailySeries(currentWeek, state.settings), [currentWeek, state.settings]);
  const peakSalary = useMemo(() => Math.max(0, ...daily.map((d) => d.salary)), [daily]);
  const maxDaily = Math.max(1, peakSalary);
  const currentIdx = state.weeks.findIndex((w) => w.id === currentWeek.id);
  const latestIdx = state.weeks.length - 1;
  const isLatest = currentIdx === latestIdx;
  const canPrev = currentIdx > 0;
  const canNext = currentIdx >= 0 && currentIdx < latestIdx;
  const prevHold = useHoldRepeat(() => onStepWeek(-1), canPrev);
  const nextHold = useHoldRepeat(() => onStepWeek(1), canNext);
  const prevWeek = canPrev ? state.weeks[currentIdx - 1] : null;
  const prevTotals = useMemo(
    () => (prevWeek ? getWeekTotals(prevWeek, state.settings) : null),
    [prevWeek, state.settings]
  );
  const deltaPct =
    prevTotals && prevTotals.salary > 0
      ? Math.round(((totals.salary - prevTotals.salary) / prevTotals.salary) * 1000) / 10
      : totals.salary > 0
        ? 100
        : 0;
  const weeklyGoalPct =
    state.settings.goalPeriod === 'weekly' && state.settings.goalAmount > 0
      ? Math.min(100, Math.round((totals.salary / state.settings.goalAmount) * 100))
      : 0;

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
        <section
          aria-label="Week selector"
          className={`rounded-[16px] border overflow-hidden transition-colors ${
            isLatest
              ? 'bg-primary-container/25 border-primary/35'
              : 'bg-surface border-outline-variant'
          }`}
        >
          <div className="p-3.5 flex items-center justify-between gap-2">
            <button
              type="button"
              {...prevHold}
              disabled={!canPrev}
              aria-label="Previous week"
              className="w-10 h-10 rounded-full bg-surface border border-outline/65 flex items-center justify-center text-on-surface shrink-0 cursor-pointer hover:bg-surface-container active:scale-95 disabled:opacity-40 disabled:pointer-events-none touch-none"
            >
              <ChevronLeft size={19} />
            </button>

            <button
              type="button"
              onClick={onEditWeek}
              className="flex-1 min-w-0 text-center flex flex-col items-center gap-0.5 cursor-pointer"
            >
              <div className="flex items-center justify-center max-w-full">
                <h2 className="font-display text-[18px] font-semibold leading-tight truncate">{formatWeekName(currentWeek, lang, state.weeks)}</h2>
              </div>
              <p className="font-mono text-[12px] text-on-surface-variant tabular-nums truncate">{getWeekDateRange(currentWeek)}</p>
            </button>

            <button
              type="button"
              {...nextHold}
              disabled={!canNext}
              aria-label="Next week"
              className="w-10 h-10 rounded-full bg-surface border border-outline/65 flex items-center justify-center text-on-surface shrink-0 cursor-pointer hover:bg-surface-container active:scale-95 disabled:opacity-40 disabled:pointer-events-none touch-none"
            >
              <ChevronRight size={19} />
            </button>
          </div>

          <div className="px-3.5 pb-3 pt-2.5 border-t border-outline-variant/50 grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onOpenAllWeeks}
              aria-label={txt.allWeeksTitle}
              className="inline-flex items-center justify-center h-9 px-2 rounded-full bg-primary text-on-primary text-[12px] font-semibold cursor-pointer hover:opacity-90 active:scale-95 whitespace-nowrap"
            >
              <span>{txt.all}</span>
            </button>
            <button
              type="button"
              onClick={onOpenPaySlip}
              className="inline-flex items-center justify-center h-9 px-2 rounded-full bg-primary text-on-primary text-[12px] font-semibold cursor-pointer hover:opacity-90 active:scale-95 whitespace-nowrap"
            >
              <span>{txt.paySlip}</span>
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onNewWeek}
                aria-label={txt.newShort}
                title={txt.newShort}
                className="inline-flex items-center justify-center h-9 rounded-full bg-primary text-on-primary cursor-pointer hover:opacity-90 active:scale-95"
              >
                <Plus size={16} strokeWidth={2.4} />
              </button>
              <button
                type="button"
                disabled={state.weeks.length <= 1}
                onClick={() => {
                  if (state.weeks.length <= 1) return;
                  onDeleteWeek();
                }}
                aria-label={txt.delete}
                title={txt.delete}
                className="inline-flex items-center justify-center h-9 rounded-full bg-error text-surface cursor-pointer hover:opacity-90 active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed disabled:pointer-events-none"
              >
                <Trash2 size={15} strokeWidth={2.2} />
              </button>
            </div>
          </div>
        </section>

        <section aria-label="Weekly summary" className="flex flex-col gap-3">
          <article className="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-1.5">
            <header className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">{txt.weekIncome}</span>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-mono text-[12px] font-semibold tabular-nums ${
                  deltaPct >= 0
                    ? 'bg-secondary-container text-on-secondary-container'
                    : 'bg-error-container text-on-error-container'
                }`}
              >
                <MorphIcon icon={deltaPct >= 0 ? ArrowUp : ArrowDown} size={13} strokeWidth={2.4} />
                <RollingText value={`${Math.abs(deltaPct)}%`} />
              </span>
            </header>
            <p className="font-display text-[28px] font-bold leading-tight tabular-nums text-secondary">
              <RollingText value={formatMoney(totals.salary, cur)} />
            </p>
            {state.settings.goalPeriod === 'weekly' && state.settings.goalAmount > 0 && (
              <div className="pt-2 mt-1 border-t border-outline-variant/50 flex flex-col gap-1">
                <div className="flex justify-between font-mono text-[11px] text-on-surface-variant tabular-nums">
                  <span>{txt.incomeGoals}</span>
                  <span>{weeklyGoalPct}% · {formatMoney(state.settings.goalAmount, cur)}</span>
                </div>
                <div className="h-2 rounded-full bg-surface-container overflow-hidden">
                  <motion.div
                    initial={false}
                    animate={{ scaleX: weeklyGoalPct / 100 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 32, mass: 0.65 }}
                    className="h-full w-full rounded-full bg-primary origin-left will-change-transform"
                  />
                </div>
              </div>
            )}
          </article>

          <div className="grid grid-cols-2 gap-3 items-stretch">
            <article className="h-full p-3.5 rounded-[16px] bg-surface border border-outline-variant flex flex-col justify-between gap-1">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">{txt.totalHours}</span>
                <Timer size={16} className="text-on-surface-variant" />
              </div>
              <div>
                <p className="font-display text-[22px] font-semibold leading-tight tabular-nums">
                  <RollingText value={formatHoursLong(totals.hours)} />
                </p>
              </div>
            </article>

            <article className="h-full p-3.5 rounded-[16px] bg-surface border border-outline-variant flex flex-col justify-between gap-1">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">{txt.shiftsCount}</span>
                <Store size={16} className="text-on-surface-variant" />
              </div>
              <div>
                <p className="font-display text-[22px] font-semibold leading-tight tabular-nums">
                  <RollingText value={`${totals.shiftCount} ${txt.shifts.toLowerCase()}`} />
                </p>
              </div>
            </article>
          </div>

          <article className="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-3">
            <header className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold">{txt.trend7d}</span>
              <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
                {txt.peak}: <RollingText value={formatMoney(peakSalary, cur)} />
              </span>
            </header>
            <div className="grid grid-cols-7 gap-2 items-end h-24 pt-2" role="img" aria-label="Daily income bar chart">
              {daily.map((d) => {
                const hasData = d.salary > 0;
                const pct = hasData ? Math.max(12, Math.round((d.salary / maxDaily) * 100)) : 0;
                const isPeak = hasData && d.salary === peakSalary;
                return (
                  <div key={d.day} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <div className="relative w-full flex-1 flex items-end">
                      <div
                        style={{ height: hasData ? `${pct}%` : '4px' }}
                        className={`w-full rounded-[8px] transition-[height,background-color] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          hasData ? 'bg-primary' : 'bg-surface-high'
                        }`}
                      />
                    </div>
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
            <button
              type="button"
              onClick={onAddShift}
              aria-label={txt.addShift}
              className="w-9 h-9 rounded-full bg-primary text-on-primary inline-flex items-center justify-center shrink-0 cursor-pointer hover:opacity-90 active:scale-95"
            >
              <Plus size={19} strokeWidth={2.2} />
            </button>
          </div>

          {currentWeek.shifts.length === 0 ? (
            <div className="rounded-[16px] bg-surface border border-outline-variant h-24 flex items-center justify-center">
              <span className="text-[13px] text-on-surface-variant">{txt.emptyLabel}</span>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {currentWeek.shifts.map((s) => {
                const color = getWorkplaceColor(s.workplace, state.settings);
                const earned = getShiftEarnings(s, state.settings);
                const rate = getShiftRate(s, state.settings);
                const meta = [formatRate(rate, cur)];
                if (s.otRate !== 1) meta.push(`x${s.otRate} OT`);
                if (s.allowance > 0) meta.push(`+${formatMoney(s.allowance, cur)}`);
                if (s.deduction > 0) meta.push(`-${formatMoney(s.deduction, cur)}`);
                return (
                  <SwipeableShiftCard
                    key={s.id}
                    shift={s}
                    isOpen={swipedShiftId === s.id}
                    onOpenChange={setSwipedShiftId}
                    onEdit={onEditShift}
                    onDelete={onDeleteShift}
                    deleteLabel={txt.delete}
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
                      <span className="text-[15px] font-semibold tabular-nums shrink-0 text-secondary">{formatMoney(earned, cur)}</span>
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
                  </SwipeableShiftCard>
                );
              })}
            </div>
          )}
        </section>
    </motion.main>
  );
});

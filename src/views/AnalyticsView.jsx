import React, { memo, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Store, Timer } from 'lucide-react';
import { ArrowDown, ArrowUp } from 'lucide';
import { MorphIcon } from 'morphicons/react';
import { GliderTabs, RollingText, SheetModal } from '@/components/ui/primitives';
import {
  DAY_CODES,
  addDaysIso,
  formatHoursLong,
  formatMoney,
  formatWeekName,
  getMondayIso,
  getMonthlySeries,
  getWeekDateRange,
  getWeekTotals,
  getWorkplaceBreakdown,
  getWorkplaceColor
} from '@/lib/core';
import { t } from '@/lib/i18n';

export const AnalyticsView = memo(function AnalyticsView({
  direction = 0,
  state,
  onOpenWeek
}) {
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonthKey, setSelectedMonthKey] = useState('');
  const [detailMonthKey, setDetailMonthKey] = useState('');

  const lang = state.settings.language;
  const cur = state.settings.currency;
  const txt = t(lang);

  const rawMonths = useMemo(() => getMonthlySeries(state), [state]);
  const years = useMemo(() => {
    const yearSet = new Set([currentYear]);
    for (const m of rawMonths) {
      const y = Number(m.monthKey.slice(0, 4));
      if (Number.isFinite(y) && y > 0) yearSet.add(y);
    }
    return Array.from(yearSet).sort((a, b) => a - b);
  }, [rawMonths, currentYear]);
  const activeYear = years.includes(selectedYear) ? selectedYear : currentYear;

  const monthMap = useMemo(() => new Map(rawMonths.map((m) => [m.monthKey, m])), [rawMonths]);
  const chartMonths = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const monthNum = i + 1;
        const key = `${activeYear}-${String(monthNum).padStart(2, '0')}`;
        return monthMap.get(key) || {
          monthKey: key,
          label: `T${monthNum}`,
          salary: 0,
          hours: 0,
          shifts: 0,
          isEmpty: true
        };
      }),
    [activeYear, monthMap]
  );
  const yearActiveMonths = useMemo(
    () => rawMonths.filter((m) => m.monthKey.startsWith(`${activeYear}-`)),
    [rawMonths, activeYear]
  );

  const totalYearSalary = chartMonths.reduce((s, m) => s + (m.salary || 0), 0);
  const totalYearHours = Math.round(chartMonths.reduce((s, m) => s + (m.hours || 0), 0) * 100) / 100;
  const totalYearShifts = chartMonths.reduce((s, m) => s + (m.shifts || 0), 0);
  const prevYearSalary = rawMonths
    .filter((m) => m.monthKey.startsWith(`${activeYear - 1}-`))
    .reduce((s, m) => s + (m.salary || 0), 0);
  const yearDeltaPct =
    prevYearSalary > 0
      ? Math.round(((totalYearSalary - prevYearSalary) / prevYearSalary) * 1000) / 10
      : totalYearSalary > 0
        ? 100
        : 0;

  const activeMonth =
    yearActiveMonths.find((m) => m.monthKey === selectedMonthKey) ||
    yearActiveMonths[yearActiveMonths.length - 1];

  const peakMonthSalary = Math.max(0, ...chartMonths.map((m) => m.salary));
  const maxMonthSalary = Math.max(1, peakMonthSalary);
  const avgMonthSalary = yearActiveMonths.length
    ? yearActiveMonths.reduce((s, m) => s + m.salary, 0) / yearActiveMonths.length
    : 0;
  const avgLinePct = avgMonthSalary > 0 ? Math.min(90, Math.max(10, Math.round((avgMonthSalary / maxMonthSalary) * 100))) : 0;

  const yearPrefix = `${activeYear}-`;
  const wpRows = useMemo(() => {
    const yearWeeks = state.weeks
      .map((w) => {
        const baseIso = w.startDate || getMondayIso();
        const shifts = w.shifts.filter((s) => {
          const idx = Math.max(0, DAY_CODES.indexOf(s.day));
          return addDaysIso(baseIso, idx).startsWith(yearPrefix);
        });
        return { ...w, shifts };
      })
      .filter((w) => w.shifts.length > 0);
    return getWorkplaceBreakdown(yearWeeks, state.settings);
  }, [state.weeks, state.settings, yearPrefix]);

  const detailMonth = detailMonthKey ? monthMap.get(detailMonthKey) || null : null;
  const detailMonthWeeks = detailMonth
    ? state.weeks
        .map((w) => {
          const baseIso = w.startDate || getMondayIso();
          const shifts = w.shifts.filter((s) => {
            const idx = Math.max(0, DAY_CODES.indexOf(s.day));
            return addDaysIso(baseIso, idx).startsWith(`${detailMonth.monthKey}-`);
          });
          return { ...w, shifts };
        })
        .filter((w) => w.shifts.length > 0)
    : [];
  const detailMonthWpRows = detailMonth ? getWorkplaceBreakdown(detailMonthWeeks, state.settings) : [];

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
      <div>
        <GliderTabs
          size="sm"
          value={activeYear}
          onChange={setSelectedYear}
          options={years.map((y) => ({ value: y, label: String(y) }))}
        />
      </div>

      <article className="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-1.5">
        <header className="flex items-center justify-between gap-2">
          <span className="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">{txt.yearIncome}</span>
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-mono text-[12px] font-semibold tabular-nums ${
              yearDeltaPct >= 0
                ? 'bg-secondary-container text-on-secondary-container'
                : 'bg-error-container text-on-error-container'
            }`}
          >
            <MorphIcon icon={yearDeltaPct >= 0 ? ArrowUp : ArrowDown} size={13} strokeWidth={2.4} />
            <RollingText value={`${Math.abs(yearDeltaPct)}%`} />
          </span>
        </header>
        <p className="font-display text-[28px] font-bold leading-tight tabular-nums text-secondary">
          <RollingText value={formatMoney(totalYearSalary, cur)} />
        </p>
      </article>

      <div className="grid grid-cols-2 gap-3 items-stretch">
        <article className="p-3.5 rounded-[16px] bg-surface border border-outline-variant flex flex-col justify-between gap-1">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">{txt.totalHours}</span>
            <Timer size={16} className="text-on-surface-variant" />
          </div>
          <p className="font-display text-[22px] font-semibold tabular-nums">
            <RollingText value={formatHoursLong(totalYearHours)} />
          </p>
        </article>
        <article className="p-3.5 rounded-[16px] bg-surface border border-outline-variant flex flex-col justify-between gap-1">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">{txt.shiftsCount}</span>
            <Store size={16} className="text-on-surface-variant" />
          </div>
          <p className="font-display text-[22px] font-semibold tabular-nums">
            <RollingText value={`${totalYearShifts} ${txt.shifts.toLowerCase()}`} />
          </p>
        </article>
      </div>

      <article className="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-3">
        <header className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-semibold truncate">{txt.monthlyChart}</span>
          <span className="font-mono text-[12px] text-on-surface-variant tabular-nums shrink-0">
            {txt.peak}: <RollingText value={formatMoney(peakMonthSalary, cur)} />
          </span>
        </header>
        <div className="relative pt-4 pb-1">
          {avgLinePct > 0 && (
            <div className="pointer-events-none absolute inset-x-0 top-4 bottom-[25px] z-20">
              <div
                className="absolute inset-x-0 border-t border-dashed border-surface-high transition-[bottom] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{ bottom: `${avgLinePct}%` }}
              />
            </div>
          )}
          <div className="grid grid-cols-12 gap-1 items-end h-44">
            {chartMonths.map((m) => {
              const active = !m.isEmpty && activeMonth && m.monthKey === activeMonth.monthKey;
              const pct = m.salary > 0 ? Math.max(10, Math.round((m.salary / maxMonthSalary) * 100)) : 0;
              const shortLabel = String(Number(m.monthKey.split('-')[1]));
              return (
                <button
                  key={shortLabel}
                  type="button"
                  disabled={Boolean(m.isEmpty)}
                  onClick={() => {
                    if (m.isEmpty) return;
                    setSelectedMonthKey(m.monthKey);
                    setDetailMonthKey(m.monthKey);
                  }}
                  className="flex flex-col items-center gap-1.5 h-full justify-end cursor-pointer disabled:cursor-default"
                >
                  <div className="relative w-full flex-1 flex items-end">
                    <div
                      style={{ height: m.salary > 0 ? `${pct}%` : '4px' }}
                      className={`relative z-10 w-full rounded-[6px] transition-[height,background-color] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        m.salary > 0 ? 'bg-primary' : 'bg-surface-high'
                      }`}
                    />
                  </div>
                  <span className={`font-mono text-[10px] ${active ? 'text-on-surface font-semibold' : 'text-on-surface-variant'}`}>
                    {shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </article>

      <article className="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-3">
        <h2 className="text-[13px] font-semibold">{txt.wpBreakdown}</h2>
        {wpRows.length === 0 ? (
          <p className="text-[13px] text-on-surface-variant text-center py-2">{txt.emptyLabel}</p>
        ) : (
          <div className="flex flex-col gap-3">
            {wpRows.map((r) => {
              const c = getWorkplaceColor(r.workplace, state.settings);
              const pct = totalYearSalary > 0 ? Math.round((r.salary / totalYearSalary) * 100) : 0;
              return (
                <div key={r.workplace} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-[14px] font-medium min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: c.hex }} />
                      <span className="truncate">{r.workplace}</span>
                    </span>
                    <span className="font-mono text-[13px] font-semibold tabular-nums shrink-0 text-secondary">
                      {formatMoney(r.salary, cur)}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-surface-container overflow-hidden">
                    <motion.div
                      initial={false}
                      animate={{ scaleX: Math.max(0.04, pct / 100) }}
                      transition={{ type: 'tween', duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full w-full rounded-full origin-left will-change-transform"
                      style={{ background: c.hex }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-on-surface-variant tabular-nums">
                    <span>{r.shifts} {txt.shifts.toLowerCase()} · {formatHoursLong(r.hours)}</span>
                    <span>{pct}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </article>

      <div className="flex flex-col gap-3">
        <h2 className="font-display text-[18px] font-semibold leading-tight">{txt.monthlyBreakdown}</h2>
        <div className="rounded-[16px] overflow-hidden bg-surface border border-outline-variant divide-y divide-outline-variant/50">
          {yearActiveMonths.length === 0 ? (
            <p className="p-4 text-[13px] text-on-surface-variant text-center">{txt.emptyLabel}</p>
          ) : (
            [...yearActiveMonths]
              .reverse()
              .map((m) => (
                <button
                  key={m.monthKey}
                  type="button"
                  onClick={() => setDetailMonthKey(m.monthKey)}
                  className="w-full p-3.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-surface-low active:bg-surface-container transition-colors"
                >
                  <div>
                    <p className="text-[13px] font-semibold">{m.label}</p>
                    <p className="font-mono text-[12px] text-on-surface-variant tabular-nums">
                      {m.shifts} {txt.shifts.toLowerCase()} · {formatHoursLong(m.hours)}
                    </p>
                  </div>
                  <span className="text-[15px] font-semibold tabular-nums text-secondary">{formatMoney(m.salary, cur)}</span>
                </button>
              ))
          )}
        </div>
      </div>

      <SheetModal
        open={Boolean(detailMonth)}
        onClose={() => setDetailMonthKey('')}
        align="bottom"
        className="p-3 gap-3 max-h-[82dvh] overflow-y-auto no-scrollbar"
      >
        {detailMonth && (
          <div className="flex flex-col gap-3">
            <div className="p-3.5 rounded-[16px] bg-surface-low border border-outline-variant/60 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-display text-[17px] font-semibold leading-tight truncate">{detailMonth.label}</p>
                <p className="font-mono text-[12px] text-on-surface-variant tabular-nums">
                  {detailMonth.shifts} {txt.shifts.toLowerCase()} · {formatHoursLong(detailMonth.hours)}
                </p>
              </div>
              <span className="font-display text-[20px] font-bold tabular-nums text-secondary shrink-0">
                {formatMoney(detailMonth.salary, cur)}
              </span>
            </div>

            <div className="flex flex-col gap-2">
              <h3 className="text-[13px] font-semibold text-on-surface-variant uppercase tracking-wider">{txt.weeksInMonth}</h3>
              <div className="rounded-[16px] overflow-hidden bg-surface-low border border-outline-variant/60 divide-y divide-outline-variant/50">
                {detailMonthWeeks.length === 0 ? (
                  <p className="p-3.5 text-[13px] text-on-surface-variant text-center">{txt.emptyLabel}</p>
                ) : (
                  [...detailMonthWeeks].reverse().map((w) => {
                    const wt = getWeekTotals(w, state.settings);
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => {
                          setDetailMonthKey('');
                          onOpenWeek?.(w.id);
                        }}
                        className="w-full p-3 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-surface-container active:bg-surface-high transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold truncate">{formatWeekName(w, lang, state.weeks)}</p>
                          <p className="font-mono text-[11px] text-on-surface-variant tabular-nums truncate">
                            {getWeekDateRange(w)} · {wt.shiftCount} {txt.shifts.toLowerCase()} · {formatHoursLong(wt.hours)}
                          </p>
                        </div>
                        <span className="font-mono text-[13px] font-semibold tabular-nums text-secondary shrink-0">
                          {formatMoney(wt.salary, cur)}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <h3 className="text-[13px] font-semibold text-on-surface-variant uppercase tracking-wider">{txt.wpBreakdown}</h3>
              <div className="p-3.5 rounded-[16px] bg-surface-low border border-outline-variant/60 flex flex-col gap-3">
                {detailMonthWpRows.length === 0 ? (
                  <p className="text-[13px] text-on-surface-variant text-center">{txt.emptyLabel}</p>
                ) : (
                  detailMonthWpRows.map((r) => {
                    const c = getWorkplaceColor(r.workplace, state.settings);
                    const pct = detailMonth.salary > 0 ? Math.round((r.salary / detailMonth.salary) * 100) : 0;
                    return (
                      <div key={r.workplace} className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2 text-[13px] font-medium min-w-0">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: c.hex }} />
                            <span className="truncate">{r.workplace}</span>
                          </span>
                          <span className="font-mono text-[13px] font-semibold tabular-nums shrink-0 text-secondary">
                            {formatMoney(r.salary, cur)}
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-surface-container overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${Math.max(4, pct)}%`, background: c.hex }}
                          />
                        </div>
                        <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-on-surface-variant tabular-nums">
                          <span>{r.shifts} {txt.shifts.toLowerCase()} · {formatHoursLong(r.hours)}</span>
                          <span>{pct}%</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}
      </SheetModal>
    </motion.main>
  );
});

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Store, Timer, TrendingDown, TrendingUp } from 'lucide-react';
import { GliderTabs } from '@/components/ui/primitives';
import {
  DAY_CODES,
  addDaysIso,
  formatHoursLong,
  formatMoney,
  getMondayIso,
  getMonthlySeries,
  getWorkplaceBreakdown,
  getWorkplaceColor
} from '@/lib/core';
import { t } from '@/lib/i18n';

export function AnalyticsView({
  direction = 0,
  state,
  onExportJson,
  onImportJson,
  onExportCsv
}) {
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonthKey, setSelectedMonthKey] = useState('');

  const lang = state.settings.language;
  const cur = state.settings.currency;
  const txt = t(lang);

  const rawMonths = getMonthlySeries(state);
  const yearSet = new Set([currentYear]);
  for (const m of rawMonths) {
    const y = Number(m.monthKey.slice(0, 4));
    if (Number.isFinite(y) && y > 0) yearSet.add(y);
  }
  const years = Array.from(yearSet).sort((a, b) => a - b);
  const activeYear = years.includes(selectedYear) ? selectedYear : currentYear;

  const monthMap = new Map(rawMonths.map((m) => [m.monthKey, m]));
  const chartMonths = Array.from({ length: 12 }, (_, i) => {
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
  });
  const yearActiveMonths = rawMonths.filter((m) => m.monthKey.startsWith(`${activeYear}-`));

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
  const wpRows = getWorkplaceBreakdown(yearWeeks, state.settings);

  return (
    <motion.main
      initial={{ opacity: 0, x: direction * 12 }}
      animate={{ opacity: 1, x: 0, transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] } }}
      exit={{ opacity: 0, x: direction * -10, transition: { duration: 0.11, ease: [0.4, 0, 1, 1] } }}
      className="mx-auto w-full max-w-[430px] flex-1 bg-bg border-x border-outline-variant/40 px-3 pt-3 pb-[84px] flex flex-col gap-3 will-change-transform"
    >
      <div>
        <GliderTabs
          layoutId="analytics-year-glider"
          variant="primary"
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
            {yearDeltaPct >= 0 ? <TrendingUp size={13} strokeWidth={2.2} /> : <TrendingDown size={13} strokeWidth={2.2} />}
            <span>{Math.abs(yearDeltaPct)}%</span>
          </span>
        </header>
        <p className="font-display text-[28px] font-bold leading-tight tabular-nums text-secondary">{formatMoney(totalYearSalary, cur)}</p>
      </article>

      <div className="grid grid-cols-2 gap-3 items-stretch">
        <article className="p-3.5 rounded-[16px] bg-surface border border-outline-variant flex flex-col justify-between gap-1">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">{txt.totalHours}</span>
            <Timer size={16} className="text-on-surface-variant" />
          </div>
          <p className="font-display text-[22px] font-semibold tabular-nums">{formatHoursLong(totalYearHours)}</p>
        </article>
        <article className="p-3.5 rounded-[16px] bg-surface border border-outline-variant flex flex-col justify-between gap-1">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">{txt.shiftsCount}</span>
            <Store size={16} className="text-on-surface-variant" />
          </div>
          <p className="font-display text-[22px] font-semibold tabular-nums">{totalYearShifts} {txt.shifts.toLowerCase()}</p>
        </article>
      </div>

      <article className="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-3">
        <header className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-semibold truncate">{txt.monthlyChart}</span>
          <span className="font-mono text-[12px] text-on-surface-variant tabular-nums shrink-0">{txt.peak}: {formatMoney(peakMonthSalary, cur)}</span>
        </header>
        <div className="relative pt-4 pb-1">
          {avgLinePct > 0 && (
            <div
              className="absolute left-0 right-0 border-t border-dashed border-outline-variant pointer-events-none"
              style={{ bottom: `calc(${avgLinePct}% * 0.72 + 24px)` }}
            />
          )}
          <div className="grid grid-cols-12 gap-1 items-end h-44">
            {chartMonths.map((m) => {
              const active = !m.isEmpty && activeMonth && m.monthKey === activeMonth.monthKey;
              const pct = m.salary > 0 ? Math.max(10, Math.round((m.salary / maxMonthSalary) * 100)) : 0;
              const shortLabel = String(Number(m.monthKey.split('-')[1]));
              return (
                <button
                  key={m.monthKey}
                  type="button"
                  disabled={Boolean(m.isEmpty)}
                  onClick={() => !m.isEmpty && setSelectedMonthKey(m.monthKey)}
                  className="flex flex-col items-center gap-1.5 h-full justify-end cursor-pointer disabled:cursor-default"
                >
                  <motion.div
                    initial={false}
                    animate={{ height: m.salary > 0 ? `${pct}%` : '4px' }}
                    transition={{ type: 'tween', duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
                    className={`w-full rounded-[4px] transition-colors duration-200 ${
                      m.salary > 0 ? 'bg-primary' : 'bg-surface-high'
                    }`}
                  />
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
                      animate={{ width: `${Math.max(4, pct)}%` }}
                      transition={{ type: 'tween', duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
                      className="h-full rounded-full"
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

      <div className="flex flex-col gap-2">
        <h2 className="text-[15px] font-semibold">{txt.monthlyBreakdown}</h2>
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
                  onClick={() => setSelectedMonthKey(m.monthKey)}
                  className={`w-full p-3.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-surface-low ${activeMonth?.monthKey === m.monthKey ? 'bg-surface-low' : ''}`}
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

      <footer className="mt-auto pt-3 border-t border-outline-variant/60 grid grid-cols-3 gap-3">
        <button
          type="button"
          onClick={onExportJson}
          className="h-[44px] px-2 rounded-full bg-primary text-on-primary text-[12px] font-semibold cursor-pointer hover:opacity-90 active:scale-95 whitespace-nowrap"
        >
          {txt.exportJson}
        </button>
        <label className="h-[44px] px-2 rounded-full bg-primary text-on-primary text-[12px] font-semibold cursor-pointer hover:opacity-90 active:scale-95 inline-flex items-center justify-center text-center whitespace-nowrap">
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
        <button
          type="button"
          onClick={onExportCsv}
          className="h-[44px] px-2 rounded-full bg-primary text-on-primary text-[12px] font-semibold cursor-pointer hover:opacity-90 active:scale-95 whitespace-nowrap"
        >
          {txt.exportCsv}
        </button>
      </footer>
    </motion.main>
  );
}

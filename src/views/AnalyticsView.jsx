import React, { useState } from 'react';
import { motion } from 'motion/react';
import { GliderTabs } from '@/components/ui/primitives';
import {
  formatHoursLong,
  formatMoney,
  formatShortMoney,
  getMonthlySeries
} from '@/lib/core';
import { t } from '@/lib/i18n';

export function AnalyticsView({
  direction = 0,
  state,
  onExportJson,
  onImportJson,
  onExportCsv
}) {
  const [monthlyRange, setMonthlyRange] = useState(6);
  const [selectedMonthKey, setSelectedMonthKey] = useState('');

  const lang = state.settings.language;
  const cur = state.settings.currency;
  const txt = t(lang);
  const year = new Date().getFullYear();

  const rawMonths = getMonthlySeries(state);
  const monthMap = new Map(rawMonths.map((m) => [m.monthKey, m]));
  const months = rawMonths.slice(-monthlyRange);
  const chartMonths =
    monthlyRange === 12
      ? Array.from({ length: 12 }, (_, i) => {
          const monthNum = i + 1;
          const key = `${year}-${String(monthNum).padStart(2, '0')}`;
          return monthMap.get(key) || {
            monthKey: key,
            label: `T${monthNum}`,
            salary: 0,
            hours: 0,
            shifts: 0,
            isEmpty: true
          };
        })
      : months.length > 0
        ? months.slice(-6)
        : Array.from({ length: 6 }, (_, i) => {
            const d = new Date();
            d.setMonth(d.getMonth() - (5 - i));
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            return {
              monthKey: key,
              label: `T${d.getMonth() + 1}`,
              salary: 0,
              hours: 0,
              shifts: 0,
              isEmpty: true
            };
          });
  const rangeMonths = monthlyRange === 12 ? chartMonths : months;
  const totalRangeSalary = rangeMonths.reduce((s, m) => s + (m.salary || 0), 0);
  const totalRangeHours = Math.round(rangeMonths.reduce((s, m) => s + (m.hours || 0), 0) * 100) / 100;
  const totalRangeShifts = rangeMonths.reduce((s, m) => s + (m.shifts || 0), 0);
  const rangeLabel = monthlyRange === 12 ? String(year) : txt.range6m;
  const activeMonth = months.find((m) => m.monthKey === selectedMonthKey) || months[months.length - 1];
  const activeIdx = months.findIndex((m) => m.monthKey === activeMonth?.monthKey);
  const prevMonth = activeIdx > 0 ? months[activeIdx - 1] : null;
  const monthDelta = activeMonth
    ? prevMonth && prevMonth.salary > 0
      ? Math.round(((activeMonth.salary - prevMonth.salary) / prevMonth.salary) * 1000) / 10
      : activeMonth.salary > 0
        ? 100
        : 0
    : null;
  const maxMonthSalary = Math.max(1, ...chartMonths.map((m) => m.salary));
  const avgMonthSalary = months.length ? months.reduce((s, m) => s + m.salary, 0) / months.length : 0;
  const avgLinePct = avgMonthSalary > 0 ? Math.min(90, Math.max(10, Math.round((avgMonthSalary / maxMonthSalary) * 100))) : 0;

  return (
    <motion.main
      initial={{ opacity: 0, x: direction * 12 }}
      animate={{ opacity: 1, x: 0, transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] } }}
      exit={{ opacity: 0, x: direction * -10, transition: { duration: 0.11, ease: [0.4, 0, 1, 1] } }}
      className="mx-auto w-full max-w-[430px] flex-1 bg-bg border-x border-outline-variant/40 px-3 pt-3 pb-[84px] flex flex-col gap-3 will-change-transform"
    >
      <div>
        <GliderTabs
          layoutId="monthly-range-glider"
          variant="primary"
          size="sm"
          value={monthlyRange}
          onChange={setMonthlyRange}
          options={[
            { value: 6, label: txt.range6m },
            { value: 12, label: String(year) }
          ]}
        />
      </div>

      <article className="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-1.5">
        <header className="flex items-center justify-between gap-2">
          <span className="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">{rangeLabel}</span>
          {monthDelta !== null && (
            <span
              className={`px-2.5 py-0.5 rounded-full font-mono text-[12px] font-semibold tabular-nums ${
                monthDelta >= 0
                  ? 'bg-secondary-container text-on-secondary-container'
                  : 'bg-error-container text-on-error-container'
              }`}
            >
              {monthDelta >= 0 ? '+' : ''}{monthDelta}%
            </span>
          )}
        </header>
        <p className="font-display text-[28px] font-bold leading-tight tabular-nums text-secondary">{formatMoney(totalRangeSalary, cur)}</p>
      </article>

      <div className="grid grid-cols-2 gap-3 items-stretch">
        <article className="p-3.5 rounded-[16px] bg-surface border border-outline-variant flex flex-col justify-between gap-1">
          <span className="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">{txt.totalHours}</span>
          <p className="font-display text-[22px] font-semibold tabular-nums">{formatHoursLong(totalRangeHours)}</p>
        </article>
        <article className="p-3.5 rounded-[16px] bg-surface border border-outline-variant flex flex-col justify-between gap-1">
          <span className="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">{txt.shiftsCount}</span>
          <p className="font-display text-[22px] font-semibold tabular-nums">{totalRangeShifts} {txt.shifts.toLowerCase()}</p>
        </article>
      </div>

      <article className="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-3">
        <header className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-semibold truncate">{txt.monthlyChart}</span>
          <span className="font-mono text-[12px] text-on-surface-variant tabular-nums shrink-0">{txt.tapBar}</span>
        </header>
        <div className="relative pt-4 pb-1">
          {avgLinePct > 0 && (
            <div
              className="absolute left-0 right-0 border-t border-dashed border-outline-variant pointer-events-none"
              style={{ bottom: `calc(${avgLinePct}% * 0.72 + 24px)` }}
            />
          )}
          <div className={`grid items-end h-44 ${monthlyRange === 12 ? 'grid-cols-12 gap-1' : 'grid-cols-6 gap-2'}`}>
            {chartMonths.map((m) => {
              const active = !m.isEmpty && activeMonth && m.monthKey === activeMonth.monthKey;
              const pct = m.salary > 0 ? Math.max(10, Math.round((m.salary / maxMonthSalary) * 100)) : 0;
              const shortLabel = monthlyRange === 12 ? String(Number(m.monthKey.split('-')[1])) : m.label.split(' ')[0];
              return (
                <button
                  key={m.monthKey}
                  type="button"
                  disabled={Boolean(m.isEmpty)}
                  onClick={() => !m.isEmpty && setSelectedMonthKey(m.monthKey)}
                  className="flex flex-col items-center gap-1.5 h-full justify-end cursor-pointer disabled:cursor-default"
                >
                  {monthlyRange !== 12 && m.salary > 0 && (
                    <span className={`font-mono text-[11px] tabular-nums ${active ? 'text-on-surface font-semibold' : 'text-on-surface-variant'}`}>
                      {formatShortMoney(m.salary, cur)}
                    </span>
                  )}
                  <motion.div
                    initial={false}
                    animate={{ height: m.salary > 0 ? `${pct}%` : '4px' }}
                    transition={{ type: 'tween', duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
                    className={`w-full transition-colors duration-200 ${
                      monthlyRange === 12 ? 'rounded-[4px]' : 'rounded-[8px]'
                    } ${m.salary > 0 && active ? 'bg-primary' : 'bg-surface-high'}`}
                  />
                  <span className={`font-mono ${monthlyRange === 12 ? 'text-[10px]' : 'text-[11px]'} ${active ? 'text-on-surface font-semibold' : 'text-on-surface-variant'}`}>
                    {shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </article>

      <div className="flex flex-col gap-2">
        <h2 className="text-[15px] font-semibold">{txt.monthlyBreakdown}</h2>
        <div className="rounded-[16px] overflow-hidden bg-surface border border-outline-variant divide-y divide-outline-variant/50">
          {months.length === 0 ? (
            <p className="p-4 text-[13px] text-on-surface-variant text-center">{txt.emptyLabel}</p>
          ) : (
            [...months]
              .reverse()
              .filter((m) => m.shifts > 0 || m.monthKey === activeMonth?.monthKey)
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

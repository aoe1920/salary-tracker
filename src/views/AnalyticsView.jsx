import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { GliderTabs } from '@/components/ui/primitives';
import {
  formatHoursLong,
  formatMoney,
  formatRate,
  formatShortMoney,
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
  const [tab, setTab] = useState('overview');
  const [filter, setFilter] = useState('4w');
  const [monthlyRange, setMonthlyRange] = useState(6);
  const [selectedMonthKey, setSelectedMonthKey] = useState('');

  const lang = state.settings.language;
  const cur = state.settings.currency;
  const txt = t(lang);
  const year = new Date().getFullYear();

  const weeksSlice = filter === '4w' ? state.weeks.slice(-4) : state.weeks;
  const wpRows = getWorkplaceBreakdown(weeksSlice, state.settings);
  const totalOverviewSalary = wpRows.reduce((s, r) => s + r.salary, 0);
  const totalOverviewHours = Math.round(wpRows.reduce((s, r) => s + r.hours, 0) * 100) / 100;
  const totalOverviewShifts = wpRows.reduce((s, r) => s + r.shifts, 0);
  const avgOverviewRate = totalOverviewHours > 0 ? totalOverviewSalary / totalOverviewHours : 0;

  const months = getMonthlySeries(state).slice(-monthlyRange);
  const activeMonth = months.find((m) => m.monthKey === selectedMonthKey) || months[months.length - 1];
  const activeIdx = months.findIndex((m) => m.monthKey === activeMonth?.monthKey);
  const prevMonth = activeIdx > 0 ? months[activeIdx - 1] : null;
  const monthDelta =
    prevMonth && prevMonth.salary > 0
      ? Math.round(((activeMonth.salary - prevMonth.salary) / prevMonth.salary) * 1000) / 10
      : null;
  const maxMonthSalary = Math.max(1, ...months.map((m) => m.salary));
  const avgMonthSalary = months.length ? months.reduce((s, m) => s + m.salary, 0) / months.length : 0;
  const avgLinePct = avgMonthSalary > 0 ? Math.min(90, Math.max(10, Math.round((avgMonthSalary / maxMonthSalary) * 100))) : 0;

  return (
    <motion.main
      initial={{ opacity: 0, x: direction * 12 }}
      animate={{ opacity: 1, x: 0, transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] } }}
      exit={{ opacity: 0, x: direction * -10, transition: { duration: 0.11, ease: [0.4, 0, 1, 1] } }}
      className="mx-auto w-full max-w-[430px] flex-1 bg-bg border-x border-outline-variant/40 px-3 pt-3 pb-[84px] flex flex-col gap-3 will-change-transform"
    >
        <GliderTabs
          layoutId="analytics-tab-glider"
          value={tab}
          onChange={setTab}
          className="w-full"
          options={[
            { value: 'overview', label: txt.tabOverview },
            { value: 'monthly', label: txt.tabMonthly }
          ]}
        />

        <AnimatePresence mode="wait" initial={false}>
        {tab === 'monthly' && (
          <motion.section
            key="monthly"
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <GliderTabs
                layoutId="monthly-range-glider"
                variant="primary"
                size="sm"
                value={monthlyRange}
                onChange={setMonthlyRange}
                options={[
                  { value: 6, label: '6M' },
                  { value: 12, label: String(year) }
                ]}
              />
              <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
                Avg: {formatShortMoney(avgMonthSalary, cur)}
              </span>
            </div>

            {activeMonth && (
              <>
                <article className="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-1.5">
                  <header className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">{activeMonth.label}</span>
                    {monthDelta !== null && (
                      <span className="px-2.5 py-0.5 rounded-full bg-primary-container font-mono text-[12px] text-on-primary-container tabular-nums">
                        {monthDelta >= 0 ? '+' : ''}{monthDelta}%
                      </span>
                    )}
                  </header>
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display text-[28px] font-bold leading-tight tabular-nums text-secondary">{formatMoney(activeMonth.salary, cur)}</p>
                    <span className="font-mono text-[12px] text-on-surface-variant tabular-nums shrink-0">
                      {activeMonth.hours > 0 ? formatRate(activeMonth.salary / activeMonth.hours, cur) : '0/h'}
                    </span>
                  </div>
                </article>

                <div className="grid grid-cols-2 gap-3 items-stretch">
                  <article className="p-3.5 rounded-[16px] bg-surface border border-outline-variant flex flex-col justify-between gap-1">
                    <span className="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">{txt.totalHours}</span>
                    <p className="font-display text-[22px] font-semibold tabular-nums">{formatHoursLong(activeMonth.hours)}</p>
                  </article>
                  <article className="p-3.5 rounded-[16px] bg-surface border border-outline-variant flex flex-col justify-between gap-1">
                    <span className="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">{txt.shiftsCount}</span>
                    <p className="font-display text-[22px] font-semibold tabular-nums">{activeMonth.shifts} {txt.shifts.toLowerCase()}</p>
                  </article>
                </div>
              </>
            )}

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
                <div className="grid grid-cols-6 gap-2 items-end h-44">
                  {(months.length > 0
                    ? months.slice(-6)
                    : Array.from({ length: 6 }, (_, i) => {
                        const d = new Date();
                        d.setMonth(d.getMonth() - (5 - i));
                        return {
                          monthKey: `empty-${i}`,
                          label: `T${d.getMonth() + 1}`,
                          salary: 0,
                          isEmpty: true
                        };
                      })
                  ).map((m) => {
                    const active = !m.isEmpty && activeMonth && m.monthKey === activeMonth.monthKey;
                    const pct = m.salary > 0 ? Math.max(10, Math.round((m.salary / maxMonthSalary) * 100)) : 0;
                    return (
                      <button
                        key={m.monthKey}
                        type="button"
                        disabled={Boolean(m.isEmpty)}
                        onClick={() => !m.isEmpty && setSelectedMonthKey(m.monthKey)}
                        className="flex flex-col items-center gap-1.5 h-full justify-end cursor-pointer disabled:cursor-default"
                      >
                        {m.salary > 0 ? (
                          <>
                            <span className={`font-mono text-[11px] tabular-nums ${active ? 'text-on-surface font-semibold' : 'text-on-surface-variant'}`}>
                              {formatShortMoney(m.salary, cur)}
                            </span>
                            <motion.div
                              initial={{ height: 0 }}
                              animate={{ height: `${pct}%` }}
                              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                              className={`w-full rounded-[10px] transition-colors ${active ? 'bg-primary' : 'bg-surface-high'}`}
                            />
                          </>
                        ) : (
                          <div className="w-full rounded-full bg-surface-high" style={{ height: 4 }} />
                        )}
                        <span className={`font-mono text-[11px] ${active ? 'text-on-surface font-semibold' : 'text-on-surface-variant'}`}>
                          {m.label.split(' ')[0]}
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
          </motion.section>
        )}

        {tab === 'overview' && (
          <motion.section
            key="overview"
            initial={{ opacity: 0, x: -14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 12 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col gap-3"
          >
            <div>
              <GliderTabs
                layoutId="overview-filter-glider"
                variant="primary"
                size="sm"
                value={filter}
                onChange={setFilter}
                options={[
                  { value: '4w', label: txt.filter4w },
                  { value: 'all', label: txt.filterAll }
                ]}
              />
            </div>

            <article className="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-1.5">
              <header className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">
                  {filter === '4w' ? txt.filter4w : txt.filterAll}
                </span>
                <span className="font-mono text-[12px] text-on-surface-variant tabular-nums shrink-0">
                  {avgOverviewRate > 0 ? formatRate(avgOverviewRate, cur) : '0/h'}
                </span>
              </header>
              <p className="font-display text-[28px] font-bold leading-tight tabular-nums text-secondary">
                {formatMoney(totalOverviewSalary, cur)}
              </p>
              <p className="font-mono text-[12px] text-on-surface-variant tabular-nums">
                {weeksSlice.length} {txt.weeks.toLowerCase()} · {totalOverviewShifts} {txt.shifts.toLowerCase()} · {formatHoursLong(totalOverviewHours)}
              </p>
            </article>

            <div className="grid grid-cols-2 gap-2.5 items-stretch">
              <article className="p-3.5 rounded-[16px] bg-surface border border-outline-variant flex flex-col justify-between gap-1">
                <span className="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">{txt.totalHours}</span>
                <p className="font-display text-[22px] font-semibold tabular-nums">{formatHoursLong(totalOverviewHours)}</p>
              </article>
              <article className="p-3.5 rounded-[16px] bg-surface border border-outline-variant flex flex-col justify-between gap-1">
                <span className="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">{txt.shiftsCount}</span>
                <p className="font-display text-[22px] font-semibold tabular-nums">{totalOverviewShifts} {txt.shifts.toLowerCase()}</p>
              </article>
            </div>

            <article className="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-3">
              <h2 className="text-[13px] font-semibold">{txt.wpBreakdown}</h2>
              {wpRows.length === 0 ? (
                <p className="text-[13px] text-on-surface-variant text-center py-2">{txt.emptyLabel}</p>
              ) : (
                <div className="flex flex-col gap-3">
                  {wpRows.map((r) => {
                    const c = getWorkplaceColor(r.workplace, state.settings);
                    const pct = totalOverviewSalary > 0 ? Math.round((r.salary / totalOverviewSalary) * 100) : 0;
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
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.max(4, pct)}%` }}
                            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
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
          </motion.section>
        )}
        </AnimatePresence>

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

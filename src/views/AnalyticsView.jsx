import React, { useState } from 'react';
import { motion } from 'motion/react';
import { GliderTabs, ThemeToggleButton } from '@/components/ui/primitives';
import {
  formatHoursLong,
  formatMoney,
  formatRate,
  formatShortMoney,
  getMonthlySeries,
  getWeekTotals,
  getWorkplaceBreakdown,
  getWorkplaceColor
} from '@/lib/core';
import { t } from '@/lib/i18n';

export function AnalyticsView({
  state,
  theme,
  onToggleTheme,
  onOpenWeek,
  onExportJson,
  onImportJson,
  onExportCsv
}) {
  const [tab, setTab] = useState('monthly');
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

  const months = getMonthlySeries(state).slice(-monthlyRange);
  const activeMonth = months.find((m) => m.key === selectedMonthKey) || months[months.length - 1];
  const activeIdx = months.findIndex((m) => m.key === activeMonth?.key);
  const prevMonth = activeIdx > 0 ? months[activeIdx - 1] : null;
  const monthDelta =
    prevMonth && prevMonth.salary > 0
      ? Math.round(((activeMonth.salary - prevMonth.salary) / prevMonth.salary) * 1000) / 10
      : null;
  const maxMonthSalary = Math.max(1, ...months.map((m) => m.salary));
  const avgMonthSalary = months.length ? months.reduce((s, m) => s + m.salary, 0) / months.length : 0;
  const avgLinePct = avgMonthSalary > 0 ? Math.min(90, Math.max(10, Math.round((avgMonthSalary / maxMonthSalary) * 100))) : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto w-full max-w-[430px] min-h-[100dvh] bg-bg border-x border-outline-variant/40 flex flex-col pb-[80px]"
    >
      <header className="sticky top-0 z-20 bg-bg/90 backdrop-blur-md border-b border-outline-variant/60 px-4 pt-safe pb-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="font-display text-[17px] font-semibold leading-tight truncate">{txt.analytics}</h1>
          <p className="text-[12px] text-on-surface-variant tabular-nums truncate">{year} {txt.analyticsSub}</p>
        </div>
        <ThemeToggleButton theme={theme} onToggle={onToggleTheme} />
      </header>

      <main className="flex-1 px-4 pt-4 pb-4 flex flex-col gap-4">
        <GliderTabs
          layoutId="analytics-tab-glider"
          value={tab}
          onChange={setTab}
          className="w-full"
          options={[
            { value: 'overview', label: txt.tabOverview },
            { value: 'history', label: txt.tabHistory },
            { value: 'monthly', label: txt.tabMonthly }
          ]}
        />

        {tab === 'monthly' && (
          <motion.section
            key="monthly"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.14 }}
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
                    <p className="font-display text-[28px] font-bold leading-tight tabular-nums">{formatMoney(activeMonth.salary, cur)}</p>
                    <span className="font-mono text-[12px] text-on-surface-variant tabular-nums shrink-0">
                      {activeMonth.hours > 0 ? formatRate(activeMonth.salary / activeMonth.hours, cur) : '0/h'}
                    </span>
                  </div>
                </article>

                <div className="grid grid-cols-2 gap-2.5 items-stretch">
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
                  {months.slice(-6).map((m) => {
                    const active = activeMonth && m.key === activeMonth.key;
                    const pct = m.salary > 0 ? Math.max(10, Math.round((m.salary / maxMonthSalary) * 100)) : 4;
                    return (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => setSelectedMonthKey(m.key)}
                        className="flex flex-col items-center gap-1.5 h-full justify-end cursor-pointer"
                      >
                        <span className={`font-mono text-[11px] tabular-nums ${active ? 'text-on-surface font-semibold' : 'text-on-surface-variant'}`}>
                          {formatShortMoney(m.salary, cur)}
                        </span>
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${pct}%` }}
                          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                          className={`w-full rounded-[10px] transition-colors ${active ? 'bg-primary' : 'bg-surface-high'}`}
                        />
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
                  <p className="p-4 text-[13px] text-on-surface-variant text-center">{txt.noData}</p>
                ) : (
                  [...months]
                    .reverse()
                    .filter((m) => m.shifts > 0 || m.key === activeMonth?.key)
                    .map((m) => (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => setSelectedMonthKey(m.key)}
                        className={`w-full p-3.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-surface-low ${activeMonth?.key === m.key ? 'bg-surface-low' : ''}`}
                      >
                        <div>
                          <p className="text-[13px] font-semibold">{m.label}</p>
                          <p className="font-mono text-[12px] text-on-surface-variant tabular-nums">
                            {m.shifts} {txt.shifts.toLowerCase()} · {formatHoursLong(m.hours)}
                          </p>
                        </div>
                        <span className="text-[15px] font-semibold tabular-nums">{formatMoney(m.salary, cur)}</span>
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
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.14 }}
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

            <article className="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-3">
              <h2 className="text-[13px] font-semibold">{txt.wpBreakdown}</h2>
              {wpRows.length === 0 ? (
                <p className="text-[13px] text-on-surface-variant">{txt.noData}</p>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {wpRows.map((r) => {
                    const c = getWorkplaceColor(r.name, state.settings);
                    const pct = totalOverviewSalary > 0 ? Math.round((r.salary / totalOverviewSalary) * 100) : 0;
                    return (
                      <div key={r.name} className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-[14px] min-w-0">
                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: c.hex }} />
                          <span className="truncate">{r.name}</span>
                        </span>
                        <span className="font-mono text-[13px] tabular-nums shrink-0">
                          {formatMoney(r.salary, cur)} ({pct}%)
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </article>
          </motion.section>
        )}

        {tab === 'history' && (
          <motion.section
            key="history"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.14 }}
            className="flex flex-col gap-3"
          >
            <div className="rounded-[16px] overflow-hidden bg-surface border border-outline-variant divide-y divide-outline-variant/50">
              {[...state.weeks].reverse().map((w) => {
                const wt = getWeekTotals(w, state.settings);
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => onOpenWeek(w.id)}
                    className="w-full p-3.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-surface-low"
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold truncate">{w.name}</p>
                      <p className="font-mono text-[12px] text-on-surface-variant tabular-nums">
                        {wt.shiftCount} {txt.shifts.toLowerCase()} · {formatHoursLong(wt.hours)}
                      </p>
                    </div>
                    <span className="text-[15px] font-semibold tabular-nums shrink-0">{formatMoney(wt.salary, cur)}</span>
                  </button>
                );
              })}
            </div>
          </motion.section>
        )}

        <footer className="pt-3 border-t border-outline-variant/60 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onExportJson}
            className="min-h-[44px] px-2 py-2 rounded-full bg-surface border border-outline-variant text-[12px] font-semibold text-on-surface cursor-pointer hover:bg-surface-container active:scale-95"
          >
            {txt.exportJson}
          </button>
          <label className="min-h-[44px] px-2 py-2 rounded-full bg-surface border border-outline-variant text-[12px] font-semibold text-on-surface cursor-pointer hover:bg-surface-container active:scale-95 inline-flex items-center justify-center text-center">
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
            className="min-h-[44px] px-2 py-2 rounded-full bg-primary text-on-primary text-[12px] font-semibold cursor-pointer hover:opacity-90 active:scale-95"
          >
            {txt.exportCsv}
          </button>
        </footer>
      </main>
    </motion.div>
  );
}

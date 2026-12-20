import {
  escapeHtml,
  formatHoursLong,
  formatMoney,
  formatRate,
  formatShortMoney,
  getMonthlySeries,
  getWeekTotals,
  getWorkplaceBreakdown,
  getWorkplaceColor
} from '../lib/core.js';
import { t } from '../lib/i18n.js';
import { icon } from '../lib/icons.js';
import { renderLangSwitcher, renderThemeButton } from './shared.js';

export function renderAnalytics(ctx) {
  const { state, theme, analyticsTab, analyticsFilter, monthlyRange, selectedMonthKey, langMenuOpen } = ctx;
  const lang = state.settings.language;
  const cur = state.settings.currency;
  const txt = t(lang);
  const year = new Date().getFullYear();

  const weeksSlice = analyticsFilter === '4w' ? state.weeks.slice(-4) : state.weeks;
  const wpRows = getWorkplaceBreakdown(weeksSlice, state.settings);
  const totalOverviewSalary = wpRows.reduce((s, r) => s + r.salary, 0);

  const monthsAll = getMonthlySeries(state);
  const months = monthsAll.slice(-monthlyRange);
  const activeMonth = months.find((m) => m.key === selectedMonthKey) || months[months.length - 1];
  const activeIdx = months.findIndex((m) => m.key === activeMonth?.key);
  const prevMonth = activeIdx > 0 ? months[activeIdx - 1] : null;
  const monthDelta =
    prevMonth && prevMonth.salary > 0
      ? Math.round(((activeMonth.salary - prevMonth.salary) / prevMonth.salary) * 1000) / 10
      : null;
  const maxMonthSalary = Math.max(1, ...months.map((m) => m.salary));
  const avgMonthSalary = months.length
    ? months.reduce((s, m) => s + m.salary, 0) / months.length
    : 0;
  const avgLinePct = avgMonthSalary > 0 ? Math.min(90, Math.max(10, Math.round((avgMonthSalary / maxMonthSalary) * 100))) : 0;

  return `
    <div class="mx-auto w-full max-w-[430px] min-h-[100dvh] bg-bg border-x border-outline-variant/40 flex flex-col pb-safe animate-view-enter">
      <header class="sticky top-0 z-20 bg-bg/88 backdrop-blur-md border-b border-outline-variant/60 px-4 pt-safe pb-3 flex items-center justify-between gap-2">
        <div class="flex items-center gap-2.5 min-w-0">
          <button type="button" data-action="nav" data-to="dashboard" aria-label="${escapeHtml(txt.back)}" class="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface border border-outline-variant text-on-surface shrink-0 cursor-pointer hover:bg-surface-container active:scale-95">
            ${icon('arrowLeft', 19)}
          </button>
          <div class="min-w-0">
            <h1 class="font-display text-[15px] font-semibold leading-tight truncate">${escapeHtml(txt.analytics)}</h1>
            <p class="text-[12px] text-on-surface-variant tabular-nums truncate">${year} ${escapeHtml(txt.analyticsSub)}</p>
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0 relative">
          ${renderLangSwitcher(lang, langMenuOpen, 'right-12')}
          ${renderThemeButton(theme)}
        </div>
      </header>

      <main class="flex-1 px-4 pt-4 pb-6 flex flex-col gap-5">
        <div class="p-1 rounded-full bg-surface-container border border-outline-variant/60 grid grid-cols-3 gap-1" role="tablist">
          ${[
            { id: 'overview', label: txt.tabOverview },
            { id: 'history', label: txt.tabHistory },
            { id: 'monthly', label: txt.tabMonthly }
          ]
            .map(
              (tab) => `<button type="button" role="tab" aria-selected="${analyticsTab === tab.id ? 'true' : 'false'}" data-action="set-analytics-tab" data-tab="${tab.id}" class="min-h-9 px-2 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer transition-colors ${analyticsTab === tab.id ? 'bg-surface text-on-surface border border-outline-variant/60' : 'text-on-surface-variant'}">${escapeHtml(tab.label)}</button>`
            )
            .join('')}
        </div>

        ${analyticsTab === 'monthly' ? `
          <section class="flex flex-col gap-3">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-1.5">
                <button type="button" data-action="set-monthly-range" data-range="6" class="min-h-8 px-3 py-1 rounded-full text-[12px] font-semibold cursor-pointer ${monthlyRange === 6 ? 'bg-primary text-on-primary' : 'bg-surface border border-outline-variant text-on-surface-variant'}">6M</button>
                <button type="button" data-action="set-monthly-range" data-range="12" class="min-h-8 px-3 py-1 rounded-full text-[12px] font-semibold cursor-pointer ${monthlyRange === 12 ? 'bg-primary text-on-primary' : 'bg-surface border border-outline-variant text-on-surface-variant'}">${year}</button>
              </div>
              <span class="font-mono text-[12px] text-on-surface-variant tabular-nums">Avg: ${escapeHtml(formatShortMoney(avgMonthSalary, cur))}</span>
            </div>

            ${activeMonth ? `
              <article class="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-1.5">
                <header class="flex items-center justify-between gap-2">
                  <span class="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">${escapeHtml(activeMonth.label)}</span>
                  ${monthDelta !== null ? `
                    <span class="px-2.5 py-0.5 rounded-full bg-primary-container font-mono text-[12px] text-on-primary-container tabular-nums">${monthDelta >= 0 ? '+' : ''}${monthDelta}%</span>
                  ` : ''}
                </header>
                <div class="flex items-center justify-between gap-2">
                  <p class="font-display text-[28px] font-bold leading-tight tabular-nums">${escapeHtml(formatMoney(activeMonth.salary, cur))}</p>
                  <span class="font-mono text-[12px] text-on-surface-variant tabular-nums shrink-0">${activeMonth.hours > 0 ? escapeHtml(formatRate(activeMonth.salary / activeMonth.hours, cur)) : '0/h'}</span>
                </div>
              </article>

              <div class="grid grid-cols-2 gap-2.5 items-stretch">
                <article class="p-3.5 rounded-[16px] bg-surface border border-outline-variant flex flex-col justify-between gap-1">
                  <span class="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">${escapeHtml(txt.totalHours)}</span>
                  <p class="font-display text-[22px] font-semibold tabular-nums">${escapeHtml(formatHoursLong(activeMonth.hours))}</p>
                </article>
                <article class="p-3.5 rounded-[16px] bg-surface border border-outline-variant flex flex-col justify-between gap-1">
                  <span class="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">${escapeHtml(txt.shiftsCount)}</span>
                  <p class="font-display text-[22px] font-semibold tabular-nums">${activeMonth.shifts} ${escapeHtml(txt.shifts.toLowerCase())}</p>
                </article>
              </div>
            ` : ''}

            <article class="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-3">
              <header class="flex items-center justify-between gap-2">
                <span class="text-[13px] font-semibold truncate">${escapeHtml(txt.monthlyChart)}</span>
                <span class="font-mono text-[12px] text-on-surface-variant tabular-nums shrink-0">${escapeHtml(txt.tapBar)}</span>
              </header>
              <div class="relative pt-4 pb-1">
                ${avgLinePct > 0 ? `<div class="absolute left-0 right-0 border-t border-dashed border-outline-variant pointer-events-none" style="bottom: calc(${avgLinePct}% * 0.72 + 24px)"></div>` : ''}
                <div class="grid ${monthlyRange === 12 ? 'grid-cols-6' : 'grid-cols-6'} gap-2 items-end h-44">
                  ${months
                    .slice(monthlyRange === 12 ? -12 : -6)
                    .map((m) => {
                      const active = activeMonth && m.key === activeMonth.key;
                      const pct = m.salary > 0 ? Math.max(10, Math.round((m.salary / maxMonthSalary) * 100)) : 4;
                      return `<button type="button" data-action="select-month" data-month-key="${escapeHtml(m.key)}" class="flex flex-col items-center gap-1.5 h-full justify-end cursor-pointer">
                        <span class="font-mono text-[11px] tabular-nums ${active ? 'text-on-surface font-semibold' : 'text-on-surface-variant'}">${escapeHtml(formatShortMoney(m.salary, cur))}</span>
                        <div class="w-full rounded-[10px] transition-colors ${active ? 'bg-primary' : 'bg-surface-high'}" style="height:${pct}%"></div>
                        <span class="font-mono text-[11px] ${active ? 'text-on-surface font-semibold' : 'text-on-surface-variant'}">${escapeHtml(m.label.split(' ')[0])}</span>
                      </button>`;
                    })
                    .join('')}
                </div>
              </div>
            </article>

            <div class="flex flex-col gap-2">
              <h2 class="text-[15px] font-semibold">${escapeHtml(txt.monthlyBreakdown)}</h2>
              <div class="rounded-[16px] overflow-hidden bg-surface border border-outline-variant divide-y divide-outline-variant/50">
                ${months.length === 0 ? `<p class="p-4 text-[13px] text-on-surface-variant text-center">${escapeHtml(txt.noData)}</p>` : [...months]
                  .reverse()
                  .filter((m) => m.shifts > 0 || m.key === activeMonth?.key)
                  .map(
                    (m) => `<button type="button" data-action="select-month" data-month-key="${escapeHtml(m.key)}" class="w-full p-3.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-surface-low ${activeMonth?.key === m.key ? 'bg-surface-low' : ''}">
                      <div>
                        <p class="text-[13px] font-semibold">${escapeHtml(m.label)}</p>
                        <p class="font-mono text-[12px] text-on-surface-variant tabular-nums">${m.shifts} ${escapeHtml(txt.shifts.toLowerCase())} · ${escapeHtml(formatHoursLong(m.hours))}</p>
                      </div>
                      <span class="text-[15px] font-semibold tabular-nums">${escapeHtml(formatMoney(m.salary, cur))}</span>
                    </button>`
                  )
                  .join('')}
              </div>
            </div>
          </section>
        ` : ''}

        ${analyticsTab === 'overview' ? `
          <section class="flex flex-col gap-3">
            <div class="flex items-center gap-1.5">
              ${[
                { id: '4w', label: txt.filter4w },
                { id: 'all', label: txt.filterAll }
              ]
                .map(
                  (f) => `<button type="button" data-action="set-analytics-filter" data-filter="${f.id}" class="min-h-8 px-3 py-1 rounded-full text-[12px] font-semibold cursor-pointer ${analyticsFilter === f.id ? 'bg-primary text-on-primary' : 'bg-surface border border-outline-variant text-on-surface-variant'}">${escapeHtml(f.label)}</button>`
                )
                .join('')}
            </div>

            <article class="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-3">
              <h2 class="text-[13px] font-semibold">${escapeHtml(txt.wpBreakdown)}</h2>
              ${wpRows.length === 0 ? `<p class="text-[13px] text-on-surface-variant">${escapeHtml(txt.noData)}</p>` : `
                <div class="flex flex-col gap-2.5">
                  ${wpRows
                    .map((r) => {
                      const c = getWorkplaceColor(r.name, state.settings);
                      const pct = totalOverviewSalary > 0 ? Math.round((r.salary / totalOverviewSalary) * 100) : 0;
                      return `<div class="flex items-center justify-between gap-2">
                        <span class="inline-flex items-center gap-2 text-[14px] min-w-0">
                          <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${c.hex}"></span>
                          <span class="truncate">${escapeHtml(r.name)}</span>
                        </span>
                        <span class="font-mono text-[13px] tabular-nums shrink-0">${escapeHtml(formatMoney(r.salary, cur))} (${pct}%)</span>
                      </div>`;
                    })
                    .join('')}
                </div>
              `}
            </article>
          </section>
        ` : ''}

        ${analyticsTab === 'history' ? `
          <section class="flex flex-col gap-3">
            <div class="rounded-[16px] overflow-hidden bg-surface border border-outline-variant divide-y divide-outline-variant/50">
              ${[...state.weeks]
                .reverse()
                .map((w) => {
                  const wt = getWeekTotals(w, state.settings);
                  return `<button type="button" data-action="open-week" data-week-id="${escapeHtml(w.id)}" class="w-full p-3.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-surface-low">
                    <div class="min-w-0">
                      <p class="text-[13px] font-semibold truncate">${escapeHtml(w.name)}</p>
                      <p class="font-mono text-[12px] text-on-surface-variant tabular-nums">${wt.shiftCount} ${escapeHtml(txt.shifts.toLowerCase())} · ${escapeHtml(formatHoursLong(wt.hours))}</p>
                    </div>
                    <span class="text-[15px] font-semibold tabular-nums shrink-0">${escapeHtml(formatMoney(wt.salary, cur))}</span>
                  </button>`;
                })
                .join('')}
            </div>
          </section>
        ` : ''}

        <footer class="pt-3 border-t border-outline-variant/60 grid grid-cols-3 gap-2">
          <button type="button" data-action="export-json" class="min-h-[44px] px-2 py-2 rounded-full bg-surface border border-outline-variant text-[12px] font-semibold text-on-surface cursor-pointer hover:bg-surface-container active:scale-95">
            ${escapeHtml(txt.exportJson)}
          </button>
          <label class="min-h-[44px] px-2 py-2 rounded-full bg-surface border border-outline-variant text-[12px] font-semibold text-on-surface cursor-pointer hover:bg-surface-container active:scale-95 inline-flex items-center justify-center text-center">
            <span>${escapeHtml(txt.importJson)}</span>
            <input id="an-import-json" type="file" accept="application/json,.json" hidden />
          </label>
          <button type="button" data-action="export-csv" class="min-h-[44px] px-2 py-2 rounded-full bg-primary text-on-primary text-[12px] font-semibold cursor-pointer hover:opacity-90 active:scale-95">
            ${escapeHtml(txt.exportCsv)}
          </button>
        </footer>
      </main>
    </div>
  `;
}

import {
  escapeHtml,
  formatMoney,
  formatShortMoney,
  getMonthlySeries,
  getWeekDateRange,
  getWeekTotals,
  getWorkplaceBreakdown,
  getWorkplaceColor
} from '../lib/core.js';
import { t } from '../lib/i18n.js';
import { icon } from '../lib/icons.js';

export function renderAnalytics(ctx) {
  const { state, currentWeek, analyticsTab, analyticsFilter, theme } = ctx;
  const lang = state.settings.language;
  const cur = state.settings.currency;
  const txt = t(lang);

  const filteredWeeks =
    analyticsFilter === 'week' ? [currentWeek] : analyticsFilter === 'recent' ? state.weeks.slice(-4) : state.weeks;
  const totalSalary = filteredWeeks.reduce((acc, w) => acc + getWeekTotals(w, state.settings).salary, 0);
  const totalHours = Math.round(filteredWeeks.reduce((acc, w) => acc + getWeekTotals(w, state.settings).hours, 0) * 100) / 100;
  const totalShifts = filteredWeeks.reduce((acc, w) => acc + w.shifts.length, 0);
  const wpStats = getWorkplaceBreakdown(filteredWeeks, state.settings);
  const monthly = getMonthlySeries(state).slice(-12);
  const maxMonth = Math.max(1, ...monthly.map((m) => m.salary));

  return `
    <div class="min-h-[100dvh] w-full max-w-[430px] mx-auto flex flex-col bg-bg pb-[92px] animate-view-enter">
      <header class="sticky top-0 z-20 px-4 pt-safe pb-3 bg-bg/92 backdrop-blur-md border-b border-outline-variant/60 flex items-center gap-3">
        <button type="button" data-action="nav" data-to="dashboard" aria-label="${escapeHtml(txt.back)}" class="w-10 h-10 rounded-full bg-surface border border-outline-variant inline-flex items-center justify-center cursor-pointer shrink-0">
          ${icon('arrowLeft', 18)}
        </button>
        <h1 class="font-display text-[18px] font-bold flex-1 truncate">${escapeHtml(txt.analytics)}</h1>
      </header>

      <main class="flex-1 px-4 pt-4 flex flex-col gap-4">
        <div class="grid grid-cols-3 gap-1 p-1 rounded-full bg-surface-low border border-outline-variant/60">
          ${[
            ['overview', txt.tabOverview],
            ['history', txt.tabHistory],
            ['monthly', txt.tabMonthly]
          ]
            .map(([id, label]) => `<button type="button" data-action="analytics-tab" data-tab="${id}" class="h-9 rounded-full text-[12px] font-semibold cursor-pointer ${analyticsTab === id ? 'bg-primary text-on-primary' : 'text-on-surface-variant'}">${escapeHtml(label)}</button>`)
            .join('')}
        </div>

        ${analyticsTab === 'overview' ? `
          <div class="flex items-center gap-1.5">
            ${[
              ['week', txt.filterWeek],
              ['recent', txt.filter4w],
              ['all', txt.filterAll]
            ]
              .map(([id, label]) => `<button type="button" data-action="analytics-filter" data-filter="${id}" class="h-8 px-3 rounded-full text-[12px] font-semibold border cursor-pointer ${analyticsFilter === id ? 'bg-primary-container text-on-primary-container border-primary/30' : 'bg-surface text-on-surface-variant border-outline-variant'}">${escapeHtml(label)}</button>`)
              .join('')}
          </div>

          <div class="grid grid-cols-3 gap-2">
            <div class="rounded-[14px] bg-surface border border-outline-variant/80 p-3">
              <p class="text-[10px] text-on-surface-variant truncate">${escapeHtml(txt.weekIncome)}</p>
              <p class="font-mono text-[13px] font-bold tabular-nums mt-1 truncate">${escapeHtml(formatMoney(totalSalary, cur))}</p>
            </div>
            <div class="rounded-[14px] bg-surface border border-outline-variant/80 p-3">
              <p class="text-[10px] text-on-surface-variant truncate">${escapeHtml(txt.hours)}</p>
              <p class="font-mono text-[13px] font-bold tabular-nums mt-1">${totalHours.toFixed(1)}h</p>
            </div>
            <div class="rounded-[14px] bg-surface border border-outline-variant/80 p-3">
              <p class="text-[10px] text-on-surface-variant truncate">${escapeHtml(txt.shifts)}</p>
              <p class="font-mono text-[13px] font-bold tabular-nums mt-1">${totalShifts}</p>
            </div>
          </div>

          <div class="rounded-[16px] bg-surface border border-outline-variant/80 p-4 flex flex-col gap-3">
            <p class="text-[12px] font-semibold text-on-surface-variant">${escapeHtml(txt.workplace)}</p>
            ${wpStats.length === 0 ? `<p class="text-[13px] text-on-surface-variant py-4 text-center">${escapeHtml(txt.noData)}</p>` : wpStats.map((wp) => {
              const color = getWorkplaceColor(wp.workplace, state.settings);
              return `<div class="flex flex-col gap-1">
                <div class="flex items-center justify-between text-[13px] gap-2">
                  <span class="inline-flex items-center gap-2 min-w-0 font-medium">
                    <span class="w-2 h-2 rounded-full shrink-0" style="background:${color.hex}"></span>
                    <span class="truncate">${escapeHtml(wp.workplace)}</span>
                  </span>
                  <span class="font-mono text-[12px] font-semibold tabular-nums shrink-0">${escapeHtml(formatMoney(wp.salary, cur))} (${wp.share}%)</span>
                </div>
                <div class="h-2 rounded-full bg-surface-container overflow-hidden">
                  <div class="h-full rounded-full" style="width:${Math.max(4, wp.share)}%;background:${color.hex}"></div>
                </div>
              </div>`;
            }).join('')}
          </div>
        ` : ''}

        ${analyticsTab === 'history' ? `
          <div class="flex flex-col gap-2">
            ${[...state.weeks].reverse().map((w) => {
              const wt = getWeekTotals(w, state.settings);
              return `<div class="rounded-[16px] bg-surface border border-outline-variant/80 p-3 flex items-center justify-between gap-2">
                <div class="min-w-0">
                  <p class="text-[14px] font-semibold truncate">${escapeHtml(w.name)}</p>
                  <p class="font-mono text-[11px] text-on-surface-variant tabular-nums">${escapeHtml(getWeekDateRange(w))} · ${wt.shiftCount} ${escapeHtml(txt.shifts)} · ${wt.hours.toFixed(1)}h</p>
                </div>
                <div class="flex items-center gap-1 shrink-0">
                  <span class="font-mono text-[13px] font-bold tabular-nums mr-1">${escapeHtml(formatMoney(wt.salary, cur))}</span>
                  <button type="button" data-action="jump-week" data-week-id="${escapeHtml(w.id)}" class="w-8 h-8 rounded-full inline-flex items-center justify-center hover:bg-surface-container cursor-pointer">${icon('arrowUpRight', 16)}</button>
                  <button type="button" data-action="delete-week" data-week-id="${escapeHtml(w.id)}" class="w-8 h-8 rounded-full inline-flex items-center justify-center text-error hover:bg-error-container/50 cursor-pointer">${icon('trash2', 15)}</button>
                </div>
              </div>`;
            }).join('')}
          </div>
        ` : ''}

        ${analyticsTab === 'monthly' ? `
          <div class="rounded-[16px] bg-surface border border-outline-variant/80 p-4">
            ${monthly.length === 0 ? `<p class="text-[13px] text-on-surface-variant py-8 text-center">${escapeHtml(txt.noData)}</p>` : `
              <div class="flex items-end gap-2 h-[140px] overflow-x-auto no-scrollbar pt-4">
                ${monthly.map((m) => {
                  const pct = Math.max(12, Math.round((m.salary / maxMonth) * 100));
                  return `<div class="flex-1 min-w-[40px] flex flex-col items-center justify-end gap-1.5 h-full">
                    <span class="font-mono text-[10px] text-on-surface-variant tabular-nums">${escapeHtml(formatShortMoney(m.salary, cur))}</span>
                    <div class="w-full max-w-[30px] rounded-t-[6px] bg-primary" style="height:${pct}%"></div>
                    <span class="font-mono text-[10px] text-on-surface-variant">${escapeHtml(m.label)}</span>
                  </div>`;
                }).join('')}
              </div>
            `}
          </div>
          <div class="flex flex-col gap-2">
            ${[...monthly].reverse().map((m) => `
              <div class="rounded-[14px] bg-surface border border-outline-variant/80 p-3.5 flex items-center justify-between">
                <div>
                  <p class="font-mono text-[14px] font-bold tabular-nums">${escapeHtml(m.label)}</p>
                  <p class="font-mono text-[11px] text-on-surface-variant tabular-nums">${m.shifts} ${escapeHtml(txt.shifts)} · ${m.hours.toFixed(1)}h</p>
                </div>
                <span class="font-mono text-[15px] font-bold tabular-nums" style="color:${theme === 'dark' ? '#8ab4f8' : '#1a73e8'}">${escapeHtml(formatMoney(m.salary, cur))}</span>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </main>

      <div class="fixed bottom-0 left-0 right-0 z-30 flex justify-center px-4 pb-safe bg-bg/92 backdrop-blur-md border-t border-outline-variant/60 pt-2.5">
        <div class="w-full max-w-[398px] flex items-center justify-between gap-2">
          <div class="flex items-center gap-1.5">
            <button type="button" data-action="export-json" class="h-9 px-3 rounded-full bg-surface border border-outline-variant text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer">${icon('download', 14)}<span>JSON</span></button>
            <label class="h-9 px-3 rounded-full bg-surface border border-outline-variant text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer">
              ${icon('upload', 14)}<span>Restore</span>
              <input type="file" accept=".json" id="an-import-json" hidden />
            </label>
          </div>
          <button type="button" data-action="export-csv" class="h-9 px-4 rounded-full bg-primary text-on-primary text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer">${icon('fileSpreadsheet', 14)}<span>CSV</span></button>
        </div>
      </div>
    </div>
  `;
}

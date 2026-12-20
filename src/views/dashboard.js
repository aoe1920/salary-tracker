import {
  escapeHtml,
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
} from '../lib/core.js';
import { DAY_LABELS, SHIFT_TYPE_LABELS, t } from '../lib/i18n.js';
import { icon } from '../lib/icons.js';
import { renderLangSwitcher, renderThemeButton } from './shared.js';

export function renderDashboard(ctx) {
  const { state, currentWeek, theme, user, syncState, langMenuOpen } = ctx;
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

  return `
    <div class="mx-auto w-full max-w-[430px] min-h-[100dvh] bg-bg border-x border-outline-variant/40 flex flex-col relative pb-[104px] animate-view-enter">
      <header class="sticky top-0 z-20 bg-bg/88 backdrop-blur-md border-b border-outline-variant/60 px-4 pt-safe pb-3 flex items-center justify-between gap-2">
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="w-9 h-9 rounded-[12px] bg-primary text-on-primary flex items-center justify-center shrink-0">
            ${icon('clock', 19)}
          </div>
          <div class="min-w-0">
            <h1 class="font-display text-[15px] font-semibold leading-tight truncate">${escapeHtml(txt.appName)}</h1>
            <div class="flex items-center gap-1.5">
              <p class="text-[12px] text-on-surface-variant tabular-nums truncate">${escapeHtml(todayStr)}</p>
              <span class="w-1.5 h-1.5 rounded-full shrink-0 ${syncColor}" title="${escapeHtml(syncState)}"></span>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-1.5 shrink-0 relative">
          ${renderLangSwitcher(lang, langMenuOpen, 'right-12')}
          ${renderThemeButton(theme)}
          <button type="button" data-action="nav" data-to="profile" aria-label="${escapeHtml(txt.profile)}" class="inline-flex items-center justify-center w-10 h-10 rounded-full border shrink-0 cursor-pointer hover:bg-surface-container active:scale-95 transition-transform ${user ? 'bg-primary-container text-on-primary-container border-primary/40' : 'bg-surface text-on-surface border-outline-variant'}">
            ${user ? `<span class="font-display text-[14px] font-bold">${escapeHtml(user.username.charAt(0).toUpperCase())}</span>` : icon('user', 19)}
          </button>
        </div>
      </header>

      <main class="flex-1 px-4 pt-4 flex flex-col gap-5">
        <section aria-label="Week selector" class="rounded-[16px] bg-surface border border-outline-variant overflow-hidden">
          <div class="p-3.5 flex items-start justify-between gap-2">
            <button type="button" data-action="edit-week" class="min-w-0 text-left flex flex-col gap-0.5 cursor-pointer">
              <div class="flex items-center gap-1.5">
                <h2 class="font-display text-[18px] font-semibold leading-tight truncate">${escapeHtml(currentWeek.name)}</h2>
                <span class="text-on-surface-variant shrink-0">${icon('pencil', 14)}</span>
              </div>
              <p class="font-mono text-[12px] text-on-surface-variant tabular-nums">${escapeHtml(getWeekDateRange(currentWeek))}</p>
            </button>

            <div class="flex items-center gap-1.5 shrink-0">
              ${!isLatest ? `
                <button type="button" data-action="jump-current-week" class="inline-flex items-center gap-1 h-9 px-2.5 rounded-full bg-surface-container text-on-surface text-[12px] font-semibold cursor-pointer active:scale-95">
                  <span class="w-1.5 h-1.5 rounded-full bg-primary shrink-0"></span>
                  <span>${escapeHtml(txt.current)}</span>
                </button>
              ` : ''}
              <button type="button" data-action="open-all-weeks" aria-label="${escapeHtml(txt.allWeeksTitle)}" class="inline-flex items-center gap-1 h-9 px-2.5 rounded-full bg-surface-low border border-outline-variant text-on-surface text-[12px] font-semibold cursor-pointer hover:bg-surface-container active:scale-95">
                ${icon('calendarDays', 14)}
                <span>${escapeHtml(txt.all)}</span>
              </button>
              <button type="button" data-action="new-week" class="inline-flex items-center gap-1 h-9 px-2.5 rounded-full bg-surface-low border border-outline-variant text-on-surface text-[12px] font-semibold cursor-pointer hover:bg-surface-container active:scale-95">
                ${icon('plus', 14)}
                <span>${escapeHtml(txt.newShort)}</span>
              </button>
            </div>
          </div>

          <div class="px-3.5 pb-3 pt-2.5 border-t border-outline-variant/50 flex items-center justify-between gap-2">
            <button type="button" data-action="step-week" data-delta="-1" ${canPrev ? '' : 'disabled'} aria-label="Previous week" class="w-10 h-10 rounded-full bg-surface-low border border-outline-variant/70 flex items-center justify-center text-on-surface shrink-0 cursor-pointer hover:bg-surface-container active:scale-95 disabled:opacity-40 disabled:pointer-events-none">
              ${icon('chevronLeft', 19)}
            </button>
            <button type="button" data-action="open-all-weeks" aria-label="${escapeHtml(txt.allWeeksTitle)}" class="flex-1 h-10 px-3.5 rounded-full bg-surface-low border border-outline-variant/70 flex items-center justify-center gap-2 cursor-pointer hover:bg-surface-container active:scale-[0.98]">
              ${isLatest ? '<span class="w-1.5 h-1.5 rounded-full bg-primary shrink-0"></span>' : ''}
              <span class="text-[12px] font-semibold tabular-nums">W${currentIdx + 1}</span>
              <span class="text-on-surface-variant">·</span>
              <span class="font-mono text-[12px] text-on-surface-variant tabular-nums">${escapeHtml(formatShortMoney(totals.salary, cur))}</span>
              <span class="text-on-surface-variant">${icon('chevronDown', 15)}</span>
            </button>
            <button type="button" data-action="step-week" data-delta="1" ${canNext ? '' : 'disabled'} aria-label="Next week" class="w-10 h-10 rounded-full bg-surface-low border border-outline-variant/70 flex items-center justify-center text-on-surface shrink-0 cursor-pointer hover:bg-surface-container active:scale-95 disabled:opacity-40 disabled:pointer-events-none">
              ${icon('chevronRight', 19)}
            </button>
          </div>
        </section>

        <section aria-label="Weekly summary" class="flex flex-col gap-3">
          <article class="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-1.5">
            <header class="flex items-center justify-between gap-2">
              <span class="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">${escapeHtml(txt.weekIncome)}</span>
              ${deltaPct !== null ? `
                <span class="px-2.5 py-0.5 rounded-full bg-primary-container font-mono text-[12px] text-on-primary-container tabular-nums">${deltaPct >= 0 ? '+' : ''}${deltaPct}% vs W${currentIdx}</span>
              ` : ''}
            </header>
            <div class="flex items-baseline justify-between gap-2">
              <p class="font-display text-[28px] font-bold leading-tight tabular-nums">${escapeHtml(formatMoney(totals.salary, cur))}</p>
              <span class="text-[12px] text-on-surface-variant tabular-nums shrink-0">${escapeHtml(txt.netEst)}</span>
            </div>
            ${state.settings.goalPeriod === 'weekly' && state.settings.goalAmount > 0 ? `
              <div class="pt-2 mt-1 border-t border-outline-variant/50 flex flex-col gap-1">
                <div class="flex justify-between font-mono text-[11px] text-on-surface-variant tabular-nums">
                  <span>${escapeHtml(txt.incomeGoals)}</span>
                  <span>${weeklyGoalPct}% · ${escapeHtml(formatMoney(state.settings.goalAmount, cur))}</span>
                </div>
                <div class="h-2 rounded-full bg-surface-container overflow-hidden">
                  <div class="h-full rounded-full bg-primary transition-all" style="width:${weeklyGoalPct}%"></div>
                </div>
              </div>
            ` : ''}
          </article>

          <div class="grid grid-cols-2 gap-2.5 items-stretch">
            <article class="h-full p-3.5 rounded-[16px] bg-surface border border-outline-variant flex flex-col justify-between gap-1">
              <div class="flex items-center justify-between gap-1">
                <span class="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">${escapeHtml(txt.totalHours)}</span>
                <span class="text-on-surface-variant">${icon('timer', 16)}</span>
              </div>
              <div>
                <p class="font-display text-[22px] font-semibold leading-tight tabular-nums">${escapeHtml(formatHoursLong(totals.hours))}</p>
                <p class="text-[12px] text-on-surface-variant tabular-nums">${totals.avgHours.toFixed(1)}h ${escapeHtml(txt.avgShift)}</p>
              </div>
            </article>

            <article class="h-full p-3.5 rounded-[16px] bg-surface border border-outline-variant flex flex-col justify-between gap-1">
              <div class="flex items-center justify-between gap-1">
                <span class="text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">${escapeHtml(txt.shiftsCount)}</span>
                <span class="text-on-surface-variant">${icon('store', 16)}</span>
              </div>
              <div>
                <p class="font-display text-[22px] font-semibold leading-tight tabular-nums">${totals.shiftCount} ${escapeHtml(txt.shifts.toLowerCase())}</p>
                <p class="text-[12px] text-on-surface-variant tabular-nums">${uniqueWorkplaces} ${escapeHtml(txt.workplaces)}</p>
              </div>
            </article>
          </div>

          <article class="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-3">
            <header class="flex items-center justify-between gap-2">
              <span class="text-[13px] font-semibold">${escapeHtml(txt.trend7d)}</span>
              <span class="font-mono text-[12px] text-on-surface-variant tabular-nums">${escapeHtml(txt.peak)}: ${escapeHtml(formatMoney(peakSalary, cur))}</span>
            </header>
            <div class="grid grid-cols-7 gap-2 items-end h-24 pt-2" role="img" aria-label="Daily income bar chart">
              ${daily
                .map((d) => {
                  const hasData = d.salary > 0;
                  const pct = hasData ? Math.max(12, Math.round((d.salary / maxDaily) * 100)) : 0;
                  const isPeak = hasData && d.salary === peakSalary;
                  return `<div class="flex flex-col items-center gap-1.5 h-full justify-end">
                    ${hasData
                      ? `<div class="w-full rounded-[10px] bg-primary" style="height:${pct}%"></div>`
                      : `<div class="w-full rounded-full bg-surface-high" style="height:4px"></div>`}
                    <span class="font-mono text-[12px] ${isPeak ? 'text-on-surface font-semibold' : 'text-on-surface-variant'}">${DAY_LABELS[lang][d.day]}</span>
                  </div>`;
                })
                .join('')}
            </div>
          </article>
        </section>

        <section aria-label="Shifts list" class="flex flex-col gap-3">
          <div class="flex items-center justify-between gap-2">
            <h2 class="font-display text-[18px] font-semibold">${escapeHtml(txt.shiftsTitle)}</h2>
            <span class="font-mono text-[12px] text-on-surface-variant tabular-nums">${totals.shiftCount} ${escapeHtml(txt.logged)}</span>
          </div>

          ${currentWeek.shifts.length === 0 ? `
            <div class="rounded-[16px] bg-surface border border-outline-variant py-6 px-4 flex flex-col items-center text-center gap-2">
              <div class="w-10 h-10 rounded-full bg-surface-low text-on-surface-variant flex items-center justify-center">${icon('clock', 19)}</div>
              <p class="text-[14px] font-semibold">${escapeHtml(txt.emptyShiftsTitle)}</p>
              <p class="text-[12px] text-on-surface-variant max-w-[240px]">${escapeHtml(txt.emptyShiftsDesc)}</p>
              <button type="button" data-action="add-shift" class="mt-1 h-10 px-4 rounded-full bg-primary text-on-primary text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer active:scale-95">
                ${icon('plus', 16)}
                <span>${escapeHtml(txt.addShift)}</span>
              </button>
            </div>
          ` : `
            <div class="flex flex-col gap-2.5">
              ${currentWeek.shifts
                .map((s) => {
                  const color = getWorkplaceColor(s.workplace, state.settings);
                  const earned = getShiftEarnings(s, state.settings);
                  const rate = getShiftRate(s, state.settings);
                  const meta = [formatRate(rate, cur)];
                  if (s.otRate !== 1) meta.push(`${s.otRate}x OT`);
                  if (s.allowance > 0) meta.push(`+${formatMoney(s.allowance, cur)}`);
                  if (s.deduction > 0) meta.push(`-${formatMoney(s.deduction, cur)}`);
                  return `<button type="button" data-action="edit-shift" data-shift-id="${escapeHtml(s.id)}" class="w-full text-left p-3.5 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-2 cursor-pointer hover:bg-surface-low active:scale-[0.99] transition-colors">
                    <header class="flex items-center justify-between gap-2">
                      <div class="flex items-center gap-2 min-w-0">
                        <span class="text-[13px] font-semibold tabular-nums">${DAY_LABELS[lang][s.day]}, ${escapeHtml(formatShiftShortDate(currentWeek, s.day))}</span>
                        <span class="px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant text-[12px] font-semibold shrink-0">${escapeHtml(SHIFT_TYPE_LABELS[lang][s.type])}</span>
                      </div>
                      <span class="text-[15px] font-semibold tabular-nums shrink-0">${escapeHtml(formatMoney(earned, cur))}</span>
                    </header>
                    <div class="flex items-center justify-between gap-2">
                      <span class="font-mono text-[13px] text-on-surface-variant tabular-nums">${escapeHtml(s.start)} – ${escapeHtml(s.end)} · ${Number(s.hours).toFixed(1)}h</span>
                      <span class="inline-flex items-center gap-1.5 text-[12px] font-semibold text-on-surface-variant shrink-0 max-w-[150px]">
                        <span class="w-2 h-2 rounded-full shrink-0" style="background:${color.hex}"></span>
                        <span class="truncate">${escapeHtml(s.workplace)}</span>
                      </span>
                    </div>
                    <footer class="pt-1.5 border-t border-outline-variant/50 flex items-center justify-between gap-2">
                      <span class="font-mono text-[12px] text-on-surface-variant tabular-nums truncate">${escapeHtml(meta.join(' · '))}</span>
                      ${s.note ? `<span class="text-[12px] text-on-surface-variant truncate max-w-[45%]">${escapeHtml(s.note)}</span>` : ''}
                    </footer>
                  </button>`;
                })
                .join('')}
            </div>
          `}
        </section>
      </main>

      <nav aria-label="Primary actions" class="fixed bottom-0 left-1/2 -translate-x-1/2 w-[calc(100%-32px)] max-w-[398px] z-30 mb-safe p-1.5 rounded-full bg-surface border border-outline-variant shadow-lg flex items-center justify-between gap-1">
        <button type="button" data-action="step-week" data-delta="-1" ${canPrev ? '' : 'disabled'} aria-label="Previous week" class="inline-flex items-center justify-center w-11 h-11 rounded-full text-on-surface hover:bg-surface-container cursor-pointer active:scale-95 disabled:opacity-35">
          ${icon('chevronLeft', 20)}
        </button>
        <button type="button" data-action="nav" data-to="slip" aria-label="${escapeHtml(txt.paySlip)}" class="inline-flex items-center justify-center w-11 h-11 rounded-full text-on-surface hover:bg-surface-container cursor-pointer active:scale-95">
          ${icon('receiptText', 20)}
        </button>
        <button type="button" data-action="add-shift" class="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 py-2.5 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer hover:opacity-90 active:scale-[0.98]">
          ${icon('plus', 18)}
          <span>${escapeHtml(txt.addShift)}</span>
        </button>
        <button type="button" data-action="nav" data-to="analytics" aria-label="${escapeHtml(txt.analytics)}" class="inline-flex items-center justify-center w-11 h-11 rounded-full text-on-surface hover:bg-surface-container cursor-pointer active:scale-95">
          ${icon('barChart3', 20)}
        </button>
        <button type="button" data-action="step-week" data-delta="1" ${canNext ? '' : 'disabled'} aria-label="Next week" class="inline-flex items-center justify-center w-11 h-11 rounded-full text-on-surface hover:bg-surface-container cursor-pointer active:scale-95 disabled:opacity-35">
          ${icon('chevronRight', 20)}
        </button>
      </nav>
    </div>
  `;
}

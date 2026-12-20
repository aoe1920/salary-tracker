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

export function renderDashboard(ctx) {
  const { state, currentWeek, theme, user, syncState } = ctx;
  const lang = state.settings.language;
  const cur = state.settings.currency;
  const txt = t(lang);
  const totals = getWeekTotals(currentWeek, state.settings);
  const daily = getDailySeries(currentWeek, state.settings);
  const maxDaily = Math.max(1, ...daily.map((d) => d.salary));
  const currentIdx = state.weeks.findIndex((w) => w.id === currentWeek.id);
  const canPrev = currentIdx > 0;
  const canNext = currentIdx >= 0 && currentIdx < state.weeks.length - 1;
  const todayStr = new Date().toLocaleDateString(lang === 'en' ? 'en-US' : lang === 'ja' ? 'ja-JP' : 'vi-VN', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit'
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
    <div class="min-h-[100dvh] w-full max-w-[430px] mx-auto flex flex-col bg-bg pb-[120px] animate-view-enter">
      <header class="sticky top-0 z-20 px-4 pt-safe pb-3 bg-bg/92 backdrop-blur-md border-b border-outline-variant/60">
        <div class="flex items-center justify-between gap-3">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="w-9 h-9 rounded-[12px] bg-primary text-on-primary flex items-center justify-center shrink-0">
              ${icon('wallet', 19)}
            </div>
            <div class="min-w-0">
              <h1 class="font-display text-[17px] font-bold leading-tight truncate">${escapeHtml(txt.appName)}</h1>
              <div class="flex items-center gap-1.5 mt-0.5">
                <span class="font-mono text-[11px] text-on-surface-variant tabular-nums">${escapeHtml(todayStr)}</span>
                <span class="w-1.5 h-1.5 rounded-full ${syncColor}" title="${escapeHtml(syncState)}"></span>
              </div>
            </div>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <button type="button" data-action="toggle-theme" aria-label="Toggle theme" class="w-10 h-10 rounded-full bg-surface border border-outline-variant inline-flex items-center justify-center cursor-pointer active:scale-95 transition-transform">
              ${icon(theme === 'dark' ? 'sun' : 'moon', 18)}
            </button>
            <button type="button" data-action="nav" data-to="profile" aria-label="${escapeHtml(txt.profile)}" class="w-10 h-10 rounded-full bg-surface border border-outline-variant inline-flex items-center justify-center cursor-pointer active:scale-95 transition-transform ${user ? 'bg-primary-container text-on-primary-container border-primary/40' : ''}">
              ${user ? `<span class="font-display text-[14px] font-bold">${escapeHtml(user.username.charAt(0).toUpperCase())}</span>` : icon('user', 18)}
            </button>
          </div>
        </div>
      </header>

      <main class="flex-1 px-4 pt-3 flex flex-col gap-3">
        <section class="flex flex-col gap-3">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <div class="flex items-center gap-1">
                <h2 class="font-display text-[22px] font-bold leading-tight truncate">${escapeHtml(currentWeek.name)}</h2>
                <button type="button" data-action="edit-week" aria-label="${escapeHtml(txt.editWeek)}" class="w-8 h-8 rounded-full inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container cursor-pointer">
                  ${icon('pencil', 15)}
                </button>
              </div>
              <p class="font-mono text-[12px] text-on-surface-variant tabular-nums mt-0.5">${escapeHtml(getWeekDateRange(currentWeek))}</p>
            </div>
            <button type="button" data-action="new-week" class="h-9 px-3.5 rounded-full bg-surface border border-outline-variant inline-flex items-center gap-1.5 text-[12px] font-semibold cursor-pointer active:scale-95 shrink-0">
              ${icon('plus', 15)}
              <span>${escapeHtml(txt.newWeek)}</span>
            </button>
          </div>

          <div class="flex items-center gap-1.5">
            <button type="button" data-action="step-week" data-delta="-1" ${canPrev ? '' : 'disabled'} aria-label="Prev week" class="w-9 h-9 rounded-full bg-surface border border-outline-variant inline-flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-35">
              ${icon('chevronLeft', 16)}
            </button>
            <div class="flex-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar mask-edges-x px-1 py-0.5">
              ${state.weeks
                .map((w, idx) => {
                  const active = w.id === currentWeek.id;
                  const wt = getWeekTotals(w, state.settings);
                  return `<button type="button" data-action="select-week" data-week-id="${escapeHtml(w.id)}" class="min-w-[74px] shrink-0 h-11 px-3 rounded-full border flex flex-col items-center justify-center leading-tight cursor-pointer transition-colors ${active ? 'bg-primary text-on-primary border-primary' : 'bg-surface-low text-on-surface-variant border-outline-variant/60'}">
                    <span class="font-mono text-[11px] font-semibold tabular-nums">W${idx + 1}</span>
                    <span class="font-mono text-[10px] opacity-80 tabular-nums">${escapeHtml(formatShortMoney(wt.salary, cur))}</span>
                  </button>`;
                })
                .join('')}
            </div>
            <button type="button" data-action="step-week" data-delta="1" ${canNext ? '' : 'disabled'} aria-label="Next week" class="w-9 h-9 rounded-full bg-surface border border-outline-variant inline-flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-35">
              ${icon('chevronRight', 16)}
            </button>
          </div>
        </section>

        <section class="flex flex-col gap-2.5">
          <div class="rounded-[16px] bg-surface border border-outline-variant/80 p-4 flex flex-col gap-3">
            <div class="flex items-start justify-between gap-3">
              <div>
                <p class="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">${escapeHtml(txt.weekIncome)}</p>
                <p class="font-display text-[30px] font-bold leading-tight tabular-nums mt-0.5">${escapeHtml(formatMoney(totals.salary, cur))}</p>
              </div>
              <span class="px-2.5 py-1 rounded-full bg-primary-container text-on-primary-container font-mono text-[11px] font-semibold tabular-nums">${totals.shiftCount} ${escapeHtml(txt.shifts)}</span>
            </div>

            ${state.settings.goalPeriod === 'weekly' && state.settings.goalAmount > 0 ? `
              <div class="flex flex-col gap-1">
                <div class="flex justify-between font-mono text-[11px] text-on-surface-variant tabular-nums">
                  <span>${escapeHtml(txt.incomeGoals)}</span>
                  <span>${weeklyGoalPct}% · ${escapeHtml(formatMoney(state.settings.goalAmount, cur))}</span>
                </div>
                <div class="h-2 rounded-full bg-surface-container overflow-hidden">
                  <div class="h-full rounded-full bg-primary transition-all" style="width:${weeklyGoalPct}%"></div>
                </div>
              </div>
            ` : ''}

            <div class="grid grid-cols-2 gap-2 pt-2 border-t border-outline-variant/50">
              <div class="flex items-center gap-2">
                <div class="w-8 h-8 rounded-[10px] bg-surface-low text-primary flex items-center justify-center shrink-0">${icon('clock', 16)}</div>
                <div class="min-w-0">
                  <p class="text-[11px] text-on-surface-variant truncate">${escapeHtml(txt.totalHours)}</p>
                  <p class="font-mono text-[13px] font-semibold tabular-nums">${escapeHtml(formatHoursLong(totals.hours))}</p>
                </div>
              </div>
              <div class="flex items-center gap-2">
                <div class="w-8 h-8 rounded-[10px] bg-surface-low text-secondary flex items-center justify-center shrink-0">${icon('briefcase', 16)}</div>
                <div class="min-w-0">
                  <p class="text-[11px] text-on-surface-variant truncate">${escapeHtml(txt.shiftsCount)}</p>
                  <p class="font-mono text-[13px] font-semibold tabular-nums">${totals.avgHours.toFixed(1)}h/ca</p>
                </div>
              </div>
            </div>
          </div>

          <div class="rounded-[16px] bg-surface border border-outline-variant/80 p-3.5">
            <div class="flex items-center justify-between mb-2.5">
              <span class="text-[12px] font-semibold text-on-surface-variant">${escapeHtml(txt.trend7d)}</span>
              <span class="font-mono text-[11px] text-on-surface-variant">${DAY_LABELS[lang].Mon} – ${DAY_LABELS[lang].Sun}</span>
            </div>
            <div class="grid grid-cols-7 gap-1.5 items-end h-[52px]">
              ${daily
                .map((d) => {
                  const pct = d.salary > 0 ? Math.max(14, Math.round((d.salary / maxDaily) * 100)) : 7;
                  return `<div class="flex flex-col items-center justify-end gap-1.5 h-full">
                    <div class="w-full max-w-[26px] rounded-[6px] ${d.salary > 0 ? 'bg-primary' : 'bg-surface-container'}" style="height:${pct}%"></div>
                    <span class="font-mono text-[10px] text-on-surface-variant">${DAY_LABELS[lang][d.day]}</span>
                  </div>`;
                })
                .join('')}
            </div>
          </div>
        </section>

        <section class="flex flex-col gap-2.5">
          <div class="flex items-center justify-between px-0.5">
            <h3 class="font-display text-[16px] font-semibold">${escapeHtml(txt.shiftsTitle)}</h3>
            <span class="font-mono text-[12px] text-on-surface-variant tabular-nums">${totals.shiftCount}</span>
          </div>

          ${currentWeek.shifts.length === 0 ? `
            <div class="rounded-[16px] bg-surface border border-outline-variant/80 py-5 px-4 flex flex-col items-center text-center gap-1.5">
              <div class="w-9 h-9 rounded-full bg-surface-low text-on-surface-variant flex items-center justify-center">${icon('clock', 18)}</div>
              <p class="text-[13px] font-semibold">${escapeHtml(txt.emptyShiftsTitle)}</p>
              <p class="text-[12px] text-on-surface-variant max-w-[230px]">${escapeHtml(txt.emptyShiftsDesc)}</p>
              <button type="button" data-action="add-shift" class="mt-1 h-9 px-4 rounded-full bg-primary text-on-primary text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer active:scale-95">
                ${icon('plus', 15)}
                <span>${escapeHtml(txt.addShift)}</span>
              </button>
            </div>
          ` : `
            <div class="flex flex-col gap-2">
              ${currentWeek.shifts
                .map((s) => {
                  const color = getWorkplaceColor(s.workplace, state.settings);
                  const earned = getShiftEarnings(s, state.settings);
                  const rate = getShiftRate(s, state.settings);
                  const bg = ctx.theme === 'dark' ? color.bgDark : color.bgLight;
                  const fg = ctx.theme === 'dark' ? color.fgDark : color.fgLight;
                  return `<button type="button" data-action="edit-shift" data-shift-id="${escapeHtml(s.id)}" class="w-full text-left rounded-[16px] bg-surface border border-outline-variant/80 p-3.5 hover:bg-surface-low active:scale-[0.99] transition-all flex flex-col gap-2 cursor-pointer">
                    <div class="flex items-start justify-between gap-2">
                      <div class="flex items-center gap-2 min-w-0">
                        <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold truncate" style="background:${bg};color:${fg}">
                          <span class="w-1.5 h-1.5 rounded-full shrink-0" style="background:${color.hex}"></span>
                          <span class="truncate max-w-[140px]">${escapeHtml(s.workplace)}</span>
                        </span>
                        <span class="text-[12px] text-on-surface-variant shrink-0">${escapeHtml(SHIFT_TYPE_LABELS[lang][s.type])}</span>
                      </div>
                      <span class="font-mono text-[14px] font-semibold tabular-nums shrink-0">${escapeHtml(formatMoney(earned, cur))}</span>
                    </div>
                    <div class="flex items-center justify-between gap-2 font-mono text-[12px] text-on-surface-variant tabular-nums">
                      <span><strong class="text-on-surface">${DAY_LABELS[lang][s.day]} ${escapeHtml(formatShiftShortDate(currentWeek, s.day))}</strong> · ${escapeHtml(s.start)} – ${escapeHtml(s.end)}</span>
                      <span>${Number(s.hours).toFixed(1)}h · ${escapeHtml(formatRate(rate, cur))}</span>
                    </div>
                    ${s.otRate !== 1 || s.allowance > 0 || s.deduction > 0 || s.note ? `
                      <div class="flex items-center flex-wrap gap-1.5 pt-1 border-t border-outline-variant/45 text-[11px] font-mono tabular-nums">
                        ${s.otRate !== 1 ? `<span class="px-2 py-0.5 rounded-full bg-tertiary-container text-on-tertiary-container">OT x${s.otRate}</span>` : ''}
                        ${s.allowance > 0 ? `<span class="px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container">+${escapeHtml(formatMoney(s.allowance, cur))}</span>` : ''}
                        ${s.deduction > 0 ? `<span class="px-2 py-0.5 rounded-full bg-error-container text-on-error-container">-${escapeHtml(formatMoney(s.deduction, cur))}</span>` : ''}
                        ${s.note ? `<span class="font-sans text-on-surface-variant truncate max-w-full">${escapeHtml(s.note)}</span>` : ''}
                      </div>
                    ` : ''}
                  </button>`;
                })
                .join('')}
            </div>
          `}
        </section>
      </main>

      <div class="fixed bottom-0 left-0 right-0 z-30 flex justify-center pointer-events-none px-4 pb-safe">
        <nav aria-label="Primary actions" class="pointer-events-auto flex items-center gap-1 px-2 py-1.5 rounded-full bg-surface/95 backdrop-blur-md border border-outline-variant shadow-lg">
          <button type="button" data-action="step-week" data-delta="-1" ${canPrev ? '' : 'disabled'} aria-label="Prev week" class="w-11 h-11 rounded-full inline-flex items-center justify-center hover:bg-surface-container cursor-pointer disabled:opacity-35">${icon('chevronLeft', 20)}</button>
          <button type="button" data-action="nav" data-to="slip" aria-label="${escapeHtml(txt.paySlip)}" class="w-11 h-11 rounded-full inline-flex items-center justify-center hover:bg-surface-container cursor-pointer">${icon('receiptText', 20)}</button>
          <button type="button" data-action="add-shift" aria-label="${escapeHtml(txt.addShift)}" class="w-12 h-12 mx-1 rounded-full bg-primary text-on-primary inline-flex items-center justify-center shadow-sm cursor-pointer active:scale-95">${icon('plus', 22)}</button>
          <button type="button" data-action="nav" data-to="analytics" aria-label="${escapeHtml(txt.analytics)}" class="w-11 h-11 rounded-full inline-flex items-center justify-center hover:bg-surface-container cursor-pointer">${icon('barChart3', 20)}</button>
          <button type="button" data-action="step-week" data-delta="1" ${canNext ? '' : 'disabled'} aria-label="Next week" class="w-11 h-11 rounded-full inline-flex items-center justify-center hover:bg-surface-container cursor-pointer disabled:opacity-35">${icon('chevronRight', 20)}</button>
        </nav>
      </div>
    </div>
  `;
}

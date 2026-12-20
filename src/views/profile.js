import {
  CURRENCIES,
  escapeHtml,
  formatMoney,
  formatNumberInput,
  formatRate,
  getMonthlySeries,
  getWeekTotals,
  getWorkplaceColor,
  LANGUAGES
} from '../lib/core.js';
import { t } from '../lib/i18n.js';
import { icon } from '../lib/icons.js';

export function renderProfile(ctx) {
  const { state, currentWeek, user, theme } = ctx;
  const lang = state.settings.language;
  const cur = state.settings.currency;
  const txt = t(lang);

  const totalShifts = state.weeks.reduce((sum, w) => sum + w.shifts.length, 0);
  const totalHours = Math.round(state.weeks.reduce((sum, w) => sum + getWeekTotals(w, state.settings).hours, 0) * 100) / 100;
  const monthly = getMonthlySeries(state);
  const currentMonthEarned = monthly[monthly.length - 1]?.salary || 0;
  const currentWeekEarned = getWeekTotals(currentWeek, state.settings).salary;
  const goalAmt = state.settings.goalAmount;
  const earned = state.settings.goalPeriod === 'weekly' ? currentWeekEarned : currentMonthEarned;
  const goalPct = goalAmt > 0 ? Math.min(100, Math.round((earned / goalAmt) * 100)) : 0;

  return `
    <div class="min-h-[100dvh] w-full max-w-[430px] mx-auto flex flex-col bg-bg pb-[40px] animate-view-enter">
      <header class="sticky top-0 z-20 px-4 pt-safe pb-3 bg-bg/92 backdrop-blur-md border-b border-outline-variant/60 flex items-center gap-3">
        <button type="button" data-action="nav" data-to="dashboard" aria-label="${escapeHtml(txt.back)}" class="w-10 h-10 rounded-full bg-surface border border-outline-variant inline-flex items-center justify-center cursor-pointer shrink-0">
          ${icon('arrowLeft', 18)}
        </button>
        <h1 class="font-display text-[18px] font-bold flex-1 truncate">${escapeHtml(txt.profile)}</h1>
        <button type="button" data-action="toggle-theme" aria-label="Toggle theme" class="w-10 h-10 rounded-full bg-surface border border-outline-variant inline-flex items-center justify-center cursor-pointer shrink-0">
          ${icon(theme === 'dark' ? 'sun' : 'moon', 18)}
        </button>
      </header>

      <main class="flex-1 px-4 pt-4 flex flex-col gap-3.5">
        <div class="rounded-[16px] bg-surface border border-outline-variant/80 p-4 flex items-center gap-3">
          <div class="w-13 h-13 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0 font-display text-[20px] font-bold">
            ${user ? escapeHtml(user.username.charAt(0).toUpperCase()) : icon('user', 22)}
          </div>
          <div class="min-w-0 flex-1">
            <p class="font-mono text-[15px] font-bold truncate">${user ? `@${escapeHtml(user.username)}` : 'Guest'}</p>
            <p class="text-[12px] text-on-surface-variant truncate mt-0.5">${user ? escapeHtml(user.email) : escapeHtml(txt.guestMode)}</p>
          </div>
          ${user ? `
            <button type="button" data-action="sign-out" class="h-9 px-3 rounded-full bg-surface-low border border-outline-variant text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0">
              ${icon('logOut', 14)}<span>${escapeHtml(txt.signOut)}</span>
            </button>
          ` : `
            <button type="button" data-action="nav" data-to="auth" class="h-9 px-3.5 rounded-full bg-primary text-on-primary text-[12px] font-semibold cursor-pointer shrink-0">
              ${escapeHtml(txt.signIn)}
            </button>
          `}
        </div>

        <div class="grid grid-cols-3 gap-2">
          <div class="rounded-[14px] bg-surface border border-outline-variant/80 p-3 text-center">
            <p class="text-[10px] text-on-surface-variant">${escapeHtml(txt.weeks)}</p>
            <p class="font-mono text-[16px] font-bold tabular-nums mt-0.5">${state.weeks.length}</p>
          </div>
          <div class="rounded-[14px] bg-surface border border-outline-variant/80 p-3 text-center">
            <p class="text-[10px] text-on-surface-variant">${escapeHtml(txt.shifts)}</p>
            <p class="font-mono text-[16px] font-bold tabular-nums mt-0.5">${totalShifts}</p>
          </div>
          <div class="rounded-[14px] bg-surface border border-outline-variant/80 p-3 text-center">
            <p class="text-[10px] text-on-surface-variant">${escapeHtml(txt.hours)}</p>
            <p class="font-mono text-[16px] font-bold tabular-nums mt-0.5">${totalHours.toFixed(1)}h</p>
          </div>
        </div>

        <div class="rounded-[16px] bg-surface border border-outline-variant/80 p-4 flex flex-col gap-3">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[13px] font-semibold">${escapeHtml(txt.incomeGoals)}</span>
            <span class="font-mono text-[12px] font-semibold tabular-nums text-primary">${goalAmt > 0 ? `${goalPct}%` : '--'}</span>
          </div>
          <div class="h-2 rounded-full bg-surface-container overflow-hidden">
            <div class="h-full rounded-full bg-secondary transition-all" style="width:${goalPct}%"></div>
          </div>
          <form id="pf-goal-form" class="grid grid-cols-3 gap-2">
            <select id="pf-goal-period" class="h-10 rounded-[12px] bg-surface-low border border-outline-variant px-2 text-[12px] outline-none">
              <option value="monthly" ${state.settings.goalPeriod === 'monthly' ? 'selected' : ''}>${escapeHtml(txt.monthly)}</option>
              <option value="weekly" ${state.settings.goalPeriod === 'weekly' ? 'selected' : ''}>${escapeHtml(txt.weekly)}</option>
            </select>
            <input id="pf-goal-amount" inputmode="numeric" value="${escapeHtml(formatNumberInput(goalAmt))}" placeholder="5.000.000" class="h-10 rounded-[12px] bg-surface-low border border-outline-variant px-3 font-mono text-[12px] tabular-nums outline-none" />
            <button type="submit" class="h-10 rounded-full bg-primary text-on-primary text-[12px] font-semibold cursor-pointer">${escapeHtml(txt.save)}</button>
          </form>
        </div>

        <div class="rounded-[16px] bg-surface border border-outline-variant/80 p-4 flex flex-col gap-3">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[13px] font-semibold">${escapeHtml(txt.language)}</span>
            <div class="inline-flex p-1 rounded-full bg-surface-low border border-outline-variant/60 gap-0.5">
              ${LANGUAGES.map((l) => `<button type="button" data-action="set-lang" data-lang="${l}" class="h-7 px-2.5 rounded-full font-mono text-[11px] font-semibold uppercase cursor-pointer ${lang === l ? 'bg-primary text-on-primary' : 'text-on-surface-variant'}">${l}</button>`).join('')}
            </div>
          </div>
          <div class="flex items-center justify-between gap-2">
            <span class="text-[13px] font-semibold">${escapeHtml(txt.currency)}</span>
            <div class="inline-flex p-1 rounded-full bg-surface-low border border-outline-variant/60 gap-0.5">
              ${CURRENCIES.map((c) => `<button type="button" data-action="set-currency" data-currency="${c}" class="h-7 px-2.5 rounded-full font-mono text-[11px] font-semibold cursor-pointer ${cur === c ? 'bg-primary text-on-primary' : 'text-on-surface-variant'}">${c}</button>`).join('')}
            </div>
          </div>
        </div>

        <div class="rounded-[16px] bg-surface border border-outline-variant/80 p-4 flex flex-col gap-3">
          <span class="text-[13px] font-semibold">${escapeHtml(txt.workplaceManager)} (${state.settings.workplaces.length})</span>
          <form id="pf-wp-form" class="flex items-center gap-1.5">
            <input id="pf-wp-name" type="text" placeholder="${escapeHtml(txt.wpNamePh)}" class="flex-1 min-w-0 h-10 rounded-[12px] bg-surface-low border border-outline-variant px-3 text-[13px] outline-none focus:border-primary" required />
            <input id="pf-wp-rate" inputmode="numeric" placeholder="25.000" class="w-[96px] h-10 rounded-[12px] bg-surface-low border border-outline-variant px-2.5 font-mono text-[12px] tabular-nums outline-none focus:border-primary" />
            <button type="submit" aria-label="Add workplace" class="w-10 h-10 rounded-full bg-primary text-on-primary inline-flex items-center justify-center shrink-0 cursor-pointer">${icon('plus', 18)}</button>
          </form>

          <div class="flex flex-col gap-1.5">
            ${state.settings.workplaces.length === 0 ? `<p class="text-[12px] text-on-surface-variant text-center py-3">${escapeHtml(txt.noData)}</p>` : state.settings.workplaces.map((wp) => {
              const color = getWorkplaceColor(wp, state.settings);
              const isDef = wp === state.settings.defaultWorkplace;
              return `<div class="rounded-[12px] bg-surface-low border border-outline-variant/60 px-3 py-2 flex items-center justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="w-2 h-2 rounded-full shrink-0" style="background:${color.hex}"></span>
                  <span class="text-[13px] font-semibold truncate">${escapeHtml(wp)}</span>
                  ${isDef ? `<span class="px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container text-[10px] font-semibold shrink-0">${escapeHtml(txt.defaultTag)}</span>` : ''}
                </div>
                <div class="flex items-center gap-1 shrink-0">
                  <span class="font-mono text-[11px] font-semibold text-on-surface-variant tabular-nums mr-1">${escapeHtml(formatRate(state.settings.workplaceRates[wp] || 0, cur))}</span>
                  ${!isDef ? `<button type="button" data-action="default-wp" data-wp="${escapeHtml(wp)}" aria-label="${escapeHtml(txt.setDefault)}" class="w-7 h-7 rounded-full inline-flex items-center justify-center hover:bg-surface-container cursor-pointer">${icon('star', 14)}</button>` : ''}
                  <button type="button" data-action="delete-wp" data-wp="${escapeHtml(wp)}" aria-label="${escapeHtml(txt.delete)}" class="w-7 h-7 rounded-full inline-flex items-center justify-center text-error hover:bg-error-container/50 cursor-pointer">${icon('trash2', 14)}</button>
                </div>
              </div>`;
            }).join('')}
          </div>
        </div>

        ${user ? `
          <div class="rounded-[16px] bg-surface border border-outline-variant/80 p-4 flex flex-col gap-2.5">
            <span class="text-[13px] font-semibold">${escapeHtml(txt.changePassword)}</span>
            <form id="pf-pw-form" class="flex flex-col gap-2">
              <input id="pf-pw1" type="password" placeholder="${escapeHtml(txt.newPw)}" class="h-10 rounded-[12px] bg-surface-low border border-outline-variant px-3 text-[13px] outline-none focus:border-primary" minlength="6" required />
              <input id="pf-pw2" type="password" placeholder="${escapeHtml(txt.confirmPw)}" class="h-10 rounded-[12px] bg-surface-low border border-outline-variant px-3 text-[13px] outline-none focus:border-primary" minlength="6" required />
              <button type="submit" class="h-10 rounded-full bg-surface-container text-on-surface text-[13px] font-semibold cursor-pointer">${escapeHtml(txt.save)}</button>
            </form>
          </div>

          <button type="button" data-action="delete-account" class="h-11 rounded-full bg-error-container text-on-error-container text-[13px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer">
            ${icon('trash2', 16)}<span>${escapeHtml(txt.deleteAccount)}</span>
          </button>
        ` : ''}
      </main>
    </div>
  `;
}

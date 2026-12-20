import {
  escapeHtml,
  formatMoney,
  formatRate,
  getMonthlySeries,
  getWeekTotals,
  getWorkplaceColor
} from '../lib/core.js';
import { t } from '../lib/i18n.js';
import { icon } from '../lib/icons.js';
import { renderThemeButton } from './shared.js';

export function renderProfile(ctx) {
  const { state, user, theme, syncState, avatarIcon, editingUsername, pwOpen } = ctx;
  const lang = state.settings.language;
  const cur = state.settings.currency;
  const txt = t(lang);
  const totalsAll = state.weeks.reduce(
    (acc, w) => {
      const wt = getWeekTotals(w, state.settings);
      return { shifts: acc.shifts + wt.shiftCount, hours: acc.hours + wt.hours, salary: acc.salary + wt.salary };
    },
    { shifts: 0, hours: 0, salary: 0 }
  );
  const months = getMonthlySeries(state);
  const currentMonth = months[months.length - 1];
  const currentWeek = state.weeks[state.weeks.length - 1];
  const currentWeekSalary = currentWeek ? getWeekTotals(currentWeek, state.settings).salary : 0;
  const isWeeklyGoal = state.settings.goalPeriod === 'weekly';
  const goalAmount = Number(state.settings.goalAmount) || 0;
  const goalCurrent = isWeeklyGoal ? currentWeekSalary : currentMonth?.salary || 0;
  const goalPct = goalAmount > 0 ? Math.min(100, Math.round((goalCurrent / goalAmount) * 100)) : 0;
  const goalRemaining = Math.max(0, goalAmount - goalCurrent);
  const displayName = user?.username || 'guest';

  const syncLabel =
    syncState === 'synced'
      ? txt.synced
      : syncState === 'syncing'
        ? txt.syncing
        : syncState === 'pending'
          ? txt.pending
          : syncState === 'offline'
            ? txt.offline
            : txt.guestMode;

  return `
    <div class="mx-auto w-full max-w-[430px] min-h-[100dvh] bg-bg border-x border-outline-variant/40 flex flex-col pb-safe animate-view-enter">
      <header class="sticky top-0 z-20 bg-bg/88 backdrop-blur-md border-b border-outline-variant/60 px-4 pt-safe pb-3 flex items-center justify-between gap-2">
        <div class="flex items-center gap-2.5 min-w-0">
          <button type="button" data-action="nav" data-to="dashboard" aria-label="${escapeHtml(txt.back)}" class="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface border border-outline-variant text-on-surface shrink-0 cursor-pointer hover:bg-surface-container active:scale-95">
            ${icon('arrowLeft', 19)}
          </button>
          <div class="min-w-0">
            <h1 class="font-display text-[15px] font-semibold leading-tight truncate">${escapeHtml(txt.profile)}</h1>
            <p class="text-[12px] text-on-surface-variant truncate">${escapeHtml(txt.profileSub)}</p>
          </div>
        </div>
        ${renderThemeButton(theme)}
      </header>

      <main class="flex-1 px-4 pt-4 pb-6 flex flex-col gap-4">
        <section class="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-4">
          <div class="flex items-center gap-3.5">
            <button type="button" data-action="open-avatar-picker" aria-label="${escapeHtml(txt.chooseAvatar)}" class="relative w-14 h-14 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0 cursor-pointer hover:opacity-90 active:scale-95">
              ${icon(avatarIcon || 'user', 26)}
              <span class="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-surface border border-outline-variant text-on-surface flex items-center justify-center">
                ${icon('pencil', 12)}
              </span>
            </button>
            <div class="flex-1 min-w-0">
              ${editingUsername ? `
                <form id="username-form" class="flex items-center gap-1.5">
                  <input id="pf-username-input" name="username" type="text" required value="${escapeHtml(displayName)}" class="w-full min-h-9 px-2.5 py-1 rounded-[10px] bg-surface-low border border-outline-variant font-mono text-[13px] text-on-surface">
                  <button type="submit" class="min-h-9 px-3 rounded-full bg-primary text-on-primary text-[12px] font-semibold shrink-0 cursor-pointer">${escapeHtml(txt.save)}</button>
                </form>
              ` : `
                <div class="flex items-center gap-1">
                  <span class="font-display text-[18px] font-semibold truncate">@${escapeHtml(displayName)}</span>
                  <button type="button" data-action="toggle-username-edit" aria-label="${escapeHtml(txt.edit)}" class="w-8 h-8 rounded-full inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container cursor-pointer">
                    ${icon('pencil', 14)}
                  </button>
                </div>
              `}
              <p class="text-[12px] text-on-surface-variant truncate">${escapeHtml(syncLabel)}</p>
            </div>
          </div>

          <div class="pt-3 border-t border-outline-variant/50 flex items-center justify-between gap-2">
            <div class="flex items-center gap-2 min-w-0">
              <span class="text-on-surface-variant shrink-0">${icon('shieldCheck', 18)}</span>
              <span class="text-[12px] truncate">${user ? escapeHtml(user.email || 'Cloud linked') : escapeHtml(txt.guestMode)}</span>
            </div>
            ${!user ? `
              <button type="button" data-action="nav" data-to="auth" class="min-h-8 px-3 py-1 rounded-full bg-primary text-on-primary text-[12px] font-semibold shrink-0 cursor-pointer">${escapeHtml(txt.signIn)}</button>
            ` : `
              <button type="button" data-action="sync-now" class="min-h-8 px-3 py-1 rounded-full bg-surface-container text-on-surface text-[12px] font-semibold shrink-0 cursor-pointer">Sync</button>
            `}
          </div>
        </section>

        <section aria-label="${escapeHtml(txt.accountStats)}" class="grid grid-cols-3 gap-2">
          <article class="p-3 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-0.5">
            <span class="text-[12px] font-semibold text-on-surface-variant">${escapeHtml(txt.weeks)}</span>
            <span class="font-display text-[18px] font-semibold tabular-nums">${state.weeks.length}</span>
          </article>
          <article class="p-3 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-0.5">
            <span class="text-[12px] font-semibold text-on-surface-variant">${escapeHtml(txt.shifts)}</span>
            <span class="font-display text-[18px] font-semibold tabular-nums">${totalsAll.shifts}</span>
          </article>
          <article class="p-3 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-0.5">
            <span class="text-[12px] font-semibold text-on-surface-variant">${escapeHtml(txt.hours)}</span>
            <span class="font-display text-[18px] font-semibold tabular-nums">${Math.round(totalsAll.hours)}h</span>
          </article>
        </section>

        <section aria-label="${escapeHtml(txt.incomeGoals)}" class="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-3">
          <header class="flex items-center justify-between gap-2">
            <div>
              <h2 class="text-[15px] font-semibold">${escapeHtml(txt.incomeGoals)}</h2>
              <p class="text-[12px] text-on-surface-variant">${escapeHtml(isWeeklyGoal ? txt.weekly : txt.monthly)}</p>
            </div>
            <button type="button" data-action="open-goal-modal" class="inline-flex items-center gap-1 min-h-9 px-3 py-1.5 rounded-full bg-surface-container border border-outline-variant text-on-surface text-[12px] font-semibold shrink-0 cursor-pointer active:scale-95">
              ${icon('flag', 14)}
              <span>${escapeHtml(txt.setGoal)}</span>
            </button>
          </header>

          ${goalAmount > 0 ? `
            <div class="p-3 rounded-[12px] bg-surface-low border border-outline-variant/60 flex flex-col gap-2">
              <div class="flex items-center justify-between gap-2">
                <span class="font-mono text-[12px] tabular-nums">${escapeHtml(formatMoney(goalCurrent, cur))} / ${escapeHtml(formatMoney(goalAmount, cur))}</span>
                <span class="px-2 py-0.5 rounded-full bg-primary-container font-mono text-[12px] text-on-primary-container tabular-nums">${goalPct}%</span>
              </div>
              <div class="h-2.5 w-full rounded-full bg-surface-high overflow-hidden">
                <div class="h-full rounded-full bg-primary transition-all" style="width:${goalPct}%"></div>
              </div>
              <div class="flex items-center justify-between gap-2">
                <span class="text-[12px] text-on-surface-variant tabular-nums">${goalRemaining > 0 ? `${escapeHtml(formatMoney(goalRemaining, cur))} ${escapeHtml(txt.toGo)}` : escapeHtml(txt.goalHit)}</span>
                <span class="inline-flex items-center gap-1.5 text-[12px] font-semibold text-on-secondary-container">
                  <span class="w-1.5 h-1.5 rounded-full bg-secondary shrink-0"></span>
                  <span>${escapeHtml(goalPct >= 100 ? txt.goalHit : txt.onTrack)}</span>
                </span>
              </div>
            </div>
          ` : `
            <p class="text-[12px] text-on-surface-variant">${escapeHtml(txt.noData)}</p>
          `}
        </section>

        <section class="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-3">
          <div class="flex items-center justify-between gap-3">
            <div class="min-w-0">
              <h2 class="text-[13px] font-semibold">${escapeHtml(txt.language)}</h2>
            </div>
            <div class="p-1 rounded-full bg-surface-low border border-outline-variant/60 inline-flex items-center gap-0.5 shrink-0">
              ${['en', 'vi', 'ja']
                .map(
                  (l) => `<button type="button" data-action="set-lang" data-lang="${l}" class="min-h-8 px-2.5 rounded-full font-mono text-[12px] uppercase cursor-pointer transition-colors ${lang === l ? 'bg-primary text-on-primary' : 'text-on-surface-variant'}">${l}</button>`
                )
                .join('')}
            </div>
          </div>
          <div class="pt-3 border-t border-outline-variant/50 flex items-center justify-between gap-3">
            <span class="text-[13px] font-semibold">${escapeHtml(txt.currency)}</span>
            <div class="p-1 rounded-full bg-surface-low border border-outline-variant/60 inline-flex items-center gap-0.5 shrink-0">
              ${[
                { id: 'VND', sym: 'đ' },
                { id: 'JPY', sym: '¥' },
                { id: 'USD', sym: '$' }
              ]
                .map(
                  (c) => `<button type="button" data-action="set-currency" data-currency="${c.id}" class="min-h-8 px-2.5 rounded-full font-mono text-[12px] cursor-pointer transition-colors ${cur === c.id ? 'bg-primary text-on-primary' : 'text-on-surface-variant'}">${c.sym}</button>`
                )
                .join('')}
            </div>
          </div>
        </section>

        <section class="p-4 rounded-[16px] bg-surface border border-outline-variant flex flex-col gap-3">
          <header class="flex items-center justify-between gap-2">
            <div>
              <h2 class="text-[15px] font-semibold">${escapeHtml(txt.workplaceManager)}</h2>
              <p class="text-[12px] text-on-surface-variant">${escapeHtml(txt.wpSub)}</p>
            </div>
            <button type="button" data-action="open-wp-modal" class="inline-flex items-center gap-1 min-h-9 px-3 py-1.5 rounded-full bg-surface-container border border-outline-variant text-on-surface text-[12px] font-semibold shrink-0 cursor-pointer active:scale-95">
              ${icon('plus', 15)}
              <span>${escapeHtml(txt.add)}</span>
            </button>
          </header>

          <div class="flex flex-col gap-2">
            ${state.settings.workplaces.length === 0 ? `<p class="text-[12px] text-on-surface-variant text-center py-2">${escapeHtml(txt.noWpHint)}</p>` : state.settings.workplaces
              .map((wp) => {
                const c = getWorkplaceColor(wp, state.settings);
                const isDef = state.settings.defaultWorkplace === wp;
                const rate = state.settings.workplaceRates[wp] || 0;
                return `<div class="p-3 rounded-[12px] bg-surface-low border border-outline-variant/60 flex items-center justify-between gap-2">
                  <div class="min-w-0">
                    <div class="flex items-center gap-2">
                      <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${c.hex}"></span>
                      <span class="text-[13px] font-semibold truncate">${escapeHtml(wp)}</span>
                      ${isDef ? `<span class="px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container text-[11px] font-semibold shrink-0">${escapeHtml(txt.defaultTag)}</span>` : ''}
                    </div>
                    <p class="font-mono text-[12px] text-on-surface-variant tabular-nums mt-0.5 pl-4">${escapeHtml(formatRate(rate, cur))}</p>
                  </div>
                  <div class="flex items-center gap-1 shrink-0">
                    ${!isDef ? `<button type="button" data-action="default-wp" data-wp="${escapeHtml(wp)}" class="min-h-8 px-2.5 rounded-full bg-surface border border-outline-variant text-[11px] font-semibold cursor-pointer">${escapeHtml(txt.setDefault)}</button>` : ''}
                    <button type="button" data-action="open-wp-modal" data-wp="${escapeHtml(wp)}" aria-label="${escapeHtml(txt.edit)}" class="w-9 h-9 rounded-full inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container cursor-pointer">${icon('pencil', 16)}</button>
                    <button type="button" data-action="delete-wp" data-wp="${escapeHtml(wp)}" aria-label="${escapeHtml(txt.delete)}" class="w-9 h-9 rounded-full inline-flex items-center justify-center text-error hover:bg-surface-container cursor-pointer">${icon('trash2', 16)}</button>
                  </div>
                </div>`;
              })
              .join('')}
          </div>
        </section>

        ${user ? `
          <section class="rounded-[16px] bg-surface border border-outline-variant overflow-hidden">
            <button type="button" data-action="toggle-pw-section" aria-expanded="${pwOpen ? 'true' : 'false'}" class="w-full p-4 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-surface-low">
              <div>
                <h2 class="text-[15px] font-semibold">${escapeHtml(txt.changePassword)}</h2>
                <p class="text-[12px] text-on-surface-variant">${escapeHtml(txt.pwSub)}</p>
              </div>
              <span class="text-on-surface-variant transition-transform ${pwOpen ? 'rotate-180' : ''}">${icon('chevronDown', 20)}</span>
            </button>
            <form id="pf-pw-form" ${pwOpen ? '' : 'hidden'} class="px-4 pb-4 pt-3 border-t border-outline-variant/50 flex flex-col gap-2.5">
              <input id="pf-pw1" type="password" minlength="6" required placeholder="${escapeHtml(txt.newPw)}" class="min-h-[44px] px-3.5 py-2 rounded-[12px] bg-surface-low border border-outline-variant text-[14px]">
              <input id="pf-pw2" type="password" minlength="6" required placeholder="${escapeHtml(txt.confirmPw)}" class="min-h-[44px] px-3.5 py-2 rounded-[12px] bg-surface-low border border-outline-variant text-[14px]">
              <button type="submit" class="min-h-[44px] px-4 py-2 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer">${escapeHtml(txt.save)}</button>
            </form>
          </section>

          <section class="pt-1 flex flex-col gap-2.5">
            <button type="button" data-action="sign-out" class="w-full min-h-[44px] px-5 py-2.5 rounded-full bg-surface border border-outline-variant text-on-surface text-[13px] font-semibold cursor-pointer hover:bg-surface-container active:scale-[0.98]">
              ${escapeHtml(txt.signOut)}
            </button>
            <button type="button" data-action="delete-account" class="w-full min-h-[44px] px-5 py-2.5 rounded-full border border-error/40 text-error text-[13px] font-semibold cursor-pointer active:scale-[0.98]">
              ${escapeHtml(txt.deleteAccount)}
            </button>
          </section>
        ` : ''}

        <footer class="pt-2 pb-1 flex items-center justify-center gap-2 text-[12px] text-on-surface-variant">
          <span>© 2026 Salary Tracker</span>
          <span>·</span>
          <a href="https://github.com/aoe1920" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 hover:text-on-surface">
            <span>aoe1920</span>
          </a>
        </footer>
      </main>
    </div>
  `;
}

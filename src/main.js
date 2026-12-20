import './styles.css';
import {
  WORKPLACE_PALETTES,
  addDaysIso,
  buildCsvContent,
  calculateHoursDiff,
  createId,
  detectShiftType,
  escapeHtml,
  formatHoursLong,
  formatIsoToDisplay,
  formatMoney,
  formatNumberInput,
  getLatestWeek,
  getMondayIso,
  getTodayDayCode,
  getWeekTotals,
  normalizeState,
  parseNumericInput,
  parseSmartDate,
  parseSmartTime,
  slugify,
  sortShifts,
  validateBackupJson
} from './lib/core.js';
import { t } from './lib/i18n.js';
import { icon } from './lib/icons.js';
import { bindAppUrlOpen, bindBackButton, hapticNotify, hapticTap, sharePngDataUrl, shareTextFile, syncStatusBar } from './lib/native.js';
import {
  isPendingSync,
  loadAppState,
  loadCurrentWeekId,
  loadLang,
  loadTheme,
  saveAppState,
  saveCurrentWeekId,
  saveLang,
  saveTheme
} from './lib/storage.js';
import {
  changeUserPassword,
  deleteAccountAndData,
  handleAuthCallbackUrl,
  isSupabaseReady,
  mapAuthUser,
  pullCloudState,
  pushCloudState,
  registerCredentials,
  restoreSession,
  sendPasswordReset,
  signInCredentials,
  signInGoogle,
  signOutAccount,
  supabase
} from './lib/supabase.js';
import { renderAnalytics } from './views/analytics.js';
import { renderAuth } from './views/auth.js';
import { renderDashboard } from './views/dashboard.js';
import { renderPaySlip, renderPaySlipCanvas } from './views/pay-slip.js';
import { renderProfile } from './views/profile.js';
import { renderShiftForm } from './views/shift-form.js';

const AVATAR_ICONS = ['user', 'smile', 'zap', 'coffee', 'briefcase', 'star'];

const root = document.getElementById('app');

const ctx = {
  view: 'dashboard',
  theme: 'light',
  user: null,
  syncState: 'guest',
  state: normalizeState(null, 'vi'),
  currentWeekId: '',
  editingShift: null,
  extrasOpen: false,
  analyticsTab: 'monthly',
  analyticsFilter: '4w',
  monthlyRange: 6,
  selectedMonthKey: '',
  slipMode: 'detailed',
  slipHideMoney: false,
  authTab: 'login',
  authShowPw: false,
  langMenuOpen: false,
  avatarIcon: 'user',
  editingUsername: false,
  pwOpen: false,
  dialog: null,
  editWeekOpen: false,
  allWeeksOpen: false,
  avatarModalOpen: false,
  wpModal: null,
  goalModalOpen: false,
  resetModalOpen: false,
  legalModalOpen: false,
  toast: null
};

let sfDay = getTodayDayCode();
let sfType = 'Evening';
let toastTimer = null;

function currentWeek() {
  return ctx.state.weeks.find((w) => w.id === ctx.currentWeekId) || getLatestWeek(ctx.state.weeks) || ctx.state.weeks[0];
}

function showToast(message, actionLabel = '', onAction = null, tone = 'default') {
  clearTimeout(toastTimer);
  ctx.toast = { message, actionLabel, onAction, tone };
  renderToast();
  toastTimer = setTimeout(() => {
    ctx.toast = null;
    renderToast();
  }, actionLabel ? 4500 : 2500);
}

function renderToast() {
  const existing = document.getElementById('spa-toast');
  if (!ctx.toast) {
    if (existing) existing.remove();
    return;
  }
  const el = existing || document.createElement('div');
  el.id = 'spa-toast';
  const toneCls =
    ctx.toast.tone === 'error'
      ? 'bg-error-container text-on-error-container border-error/30'
      : 'bg-surface text-on-surface border-outline-variant';
  el.className = `fixed top-safe left-1/2 -translate-x-1/2 z-[70] max-w-[calc(100%-32px)] px-3.5 py-2 rounded-full border shadow-md inline-flex items-center gap-2.5 text-[13px] font-medium animate-pill-drop ${toneCls}`;
  el.innerHTML = `<span class="w-5 h-5 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">${icon('check', 13)}</span><span class="truncate">${escapeHtml(ctx.toast.message)}</span>${ctx.toast.actionLabel ? `<button type="button" id="spa-toast-action" class="px-2.5 py-0.5 rounded-full bg-surface-low border border-outline-variant/60 text-[12px] font-semibold text-primary shrink-0 cursor-pointer">${escapeHtml(ctx.toast.actionLabel)}</button>` : ''}`;
  if (!existing) document.body.appendChild(el);
  if (ctx.toast.actionLabel && typeof ctx.toast.onAction === 'function') {
    const fn = ctx.toast.onAction;
    el.querySelector('#spa-toast-action')?.addEventListener('click', () => {
      fn();
      ctx.toast = null;
      renderToast();
    });
  }
}

function renderOverlays() {
  let host = document.getElementById('spa-overlays');
  if (!host) {
    host = document.createElement('div');
    host.id = 'spa-overlays';
    document.body.appendChild(host);
  }
  const txt = t(ctx.state.settings.language);
  const cur = ctx.state.settings.currency;
  const week = currentWeek();

  if (ctx.dialog) {
    host.innerHTML = `
      <div class="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-[var(--scrim)] px-4 pb-safe">
        <div class="w-full max-w-[390px] rounded-[24px] bg-surface border border-outline-variant shadow-xl p-5 flex flex-col gap-3 animate-sheet-up">
          <div class="flex items-center justify-between gap-2">
            <h2 class="font-display text-[18px] font-semibold">${escapeHtml(ctx.dialog.title)}</h2>
            <button type="button" data-action="dialog-cancel" class="w-9 h-9 rounded-full inline-flex items-center justify-center hover:bg-surface-container cursor-pointer">${icon('x', 18)}</button>
          </div>
          <p class="text-[14px] text-on-surface-variant">${escapeHtml(ctx.dialog.message)}</p>
          <footer class="flex items-center justify-end gap-2 pt-2">
            <button type="button" data-action="dialog-cancel" class="min-h-[44px] px-4 py-2 rounded-full border border-outline-variant text-[13px] font-semibold cursor-pointer">${escapeHtml(txt.cancel)}</button>
            <button type="button" data-action="dialog-confirm" class="min-h-[44px] px-5 py-2 rounded-full ${ctx.dialog.danger ? 'bg-error text-surface' : 'bg-primary text-on-primary'} text-[13px] font-semibold cursor-pointer">${escapeHtml(ctx.dialog.confirmLabel || txt.save)}</button>
          </footer>
        </div>
      </div>`;
    return;
  }

  if (ctx.allWeeksOpen) {
    host.innerHTML = `
      <div class="fixed inset-0 z-[55] flex items-end sm:items-center justify-center bg-[var(--scrim)]">
        <div class="w-full max-w-[430px] max-h-[82dvh] rounded-t-[24px] sm:rounded-[24px] bg-surface border border-outline-variant shadow-xl p-5 pb-safe flex flex-col gap-3 animate-sheet-up">
          <header class="flex items-center justify-between gap-2">
            <h2 class="font-display text-[18px] font-semibold">${escapeHtml(txt.allWeeksTitle)}</h2>
            <button type="button" data-action="close-overlays" aria-label="Close" class="w-9 h-9 rounded-full inline-flex items-center justify-center hover:bg-surface-container cursor-pointer">${icon('x', 18)}</button>
          </header>
          <div class="overflow-y-auto flex flex-col gap-2 no-scrollbar">
            ${[...ctx.state.weeks]
              .reverse()
              .map((w) => {
                const wt = getWeekTotals(w, ctx.state.settings);
                const active = w.id === ctx.currentWeekId;
                return `<button type="button" data-action="select-week" data-week-id="${escapeHtml(w.id)}" class="w-full p-3.5 rounded-[14px] border flex items-center justify-between gap-2 text-left cursor-pointer ${active ? 'bg-primary-container/50 border-primary/50' : 'bg-surface-low border-outline-variant/60 hover:bg-surface-container'}">
                  <div class="min-w-0">
                    <p class="text-[14px] font-semibold truncate">${escapeHtml(w.name)}</p>
                    <p class="font-mono text-[12px] text-on-surface-variant tabular-nums">${wt.shiftCount} ${escapeHtml(txt.shifts.toLowerCase())} · ${escapeHtml(formatHoursLong(wt.hours))}</p>
                  </div>
                  <span class="font-mono text-[13px] font-semibold tabular-nums shrink-0">${escapeHtml(formatMoney(wt.salary, cur))}</span>
                </button>`;
              })
              .join('')}
          </div>
        </div>
      </div>`;
    return;
  }

  if (ctx.editWeekOpen && week) {
    host.innerHTML = `
      <div class="fixed inset-0 z-[55] flex items-end sm:items-center justify-center bg-[var(--scrim)]">
        <form id="spa-edit-week-form" class="w-full max-w-[430px] rounded-t-[24px] sm:rounded-[24px] bg-surface border border-outline-variant shadow-xl p-5 pb-safe flex flex-col gap-3.5 animate-sheet-up">
          <div class="flex items-center justify-between">
            <h2 class="font-display text-[18px] font-semibold">${escapeHtml(txt.editWeek)}</h2>
            <button type="button" data-action="close-overlays" class="w-9 h-9 rounded-full inline-flex items-center justify-center hover:bg-surface-container cursor-pointer">${icon('x', 18)}</button>
          </div>
          <label class="flex flex-col gap-1">
            <span class="text-[12px] font-semibold text-on-surface-variant">${escapeHtml(txt.weekName)}</span>
            <input id="ew-name" type="text" value="${escapeHtml(week.name)}" class="min-h-[44px] rounded-[12px] bg-surface-low border border-outline-variant px-3.5 text-[14px] outline-none focus:ring-2 focus:ring-primary" required />
          </label>
          <label class="flex flex-col gap-1">
            <span class="text-[12px] font-semibold text-on-surface-variant">${escapeHtml(txt.weekStart)}</span>
            <input id="ew-start" inputmode="numeric" value="${escapeHtml(formatIsoToDisplay(week.startDate))}" placeholder="14/12/2026" class="min-h-[44px] rounded-[12px] bg-surface-low border border-outline-variant px-3.5 font-mono text-[14px] tabular-nums outline-none focus:ring-2 focus:ring-primary" required />
          </label>
          <footer class="flex items-center gap-2 pt-1">
            <button type="button" data-action="delete-week" data-week-id="${escapeHtml(week.id)}" aria-label="${escapeHtml(txt.delete)}" class="w-11 h-11 rounded-full border border-error/40 text-error inline-flex items-center justify-center shrink-0 cursor-pointer">${icon('trash2', 17)}</button>
            <button type="submit" class="flex-1 min-h-[44px] rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer">${escapeHtml(txt.save)}</button>
          </footer>
        </form>
      </div>`;
    return;
  }

  if (ctx.avatarModalOpen) {
    host.innerHTML = `
      <div class="fixed inset-0 z-[55] flex items-center justify-center bg-[var(--scrim)] px-4">
        <div class="w-full max-w-[390px] rounded-[24px] bg-surface border border-outline-variant shadow-xl p-5 flex flex-col gap-4 animate-sheet-up">
          <header class="flex items-center justify-between gap-2">
            <h2 class="font-display text-[18px] font-semibold">${escapeHtml(txt.chooseAvatar)}</h2>
            <button type="button" data-action="random-avatar" class="inline-flex items-center gap-1 min-h-8 px-3 rounded-full bg-surface-container text-[12px] font-semibold cursor-pointer">
              ${icon('shuffle', 14)}
              <span>${escapeHtml(txt.random)}</span>
            </button>
          </header>
          <div class="grid grid-cols-3 gap-2.5">
            ${AVATAR_ICONS.map(
              (ic) => `<button type="button" data-action="pick-avatar" data-icon="${ic}" class="h-14 rounded-full border flex items-center justify-center cursor-pointer ${ctx.avatarIcon === ic ? 'bg-primary text-on-primary border-primary' : 'bg-surface-low border-outline-variant text-on-surface'}">${icon(ic, 24)}</button>`
            ).join('')}
          </div>
          <footer class="flex justify-end">
            <button type="button" data-action="close-overlays" class="min-h-10 px-4 rounded-full border border-outline-variant text-[13px] font-semibold cursor-pointer">${escapeHtml(txt.done)}</button>
          </footer>
        </div>
      </div>`;
    return;
  }

  if (ctx.wpModal) {
    const isEditWp = Boolean(ctx.wpModal.origName);
    const chosenColor = ctx.wpModal.color || WORKPLACE_PALETTES[0].id;
    host.innerHTML = `
      <div class="fixed inset-0 z-[55] flex items-center justify-center bg-[var(--scrim)] px-4">
        <form id="spa-wp-modal-form" class="w-full max-w-[390px] rounded-[24px] bg-surface border border-outline-variant shadow-xl p-5 flex flex-col gap-3 animate-sheet-up">
          <header class="flex items-center justify-between gap-2 mb-1">
            <h2 class="font-display text-[18px] font-semibold">${escapeHtml(isEditWp ? txt.editWp : txt.addWp)}</h2>
            <button type="button" data-action="close-overlays" class="w-8 h-8 rounded-full inline-flex items-center justify-center hover:bg-surface-container cursor-pointer">${icon('x', 18)}</button>
          </header>
          <label class="flex flex-col gap-1">
            <span class="text-[12px] font-semibold text-on-surface-variant">${escapeHtml(txt.wpNamePh)}</span>
            <input id="wp-m-name" type="text" required value="${escapeHtml(ctx.wpModal.name || '')}" placeholder="e.g. Highlands Coffee" class="min-h-[44px] px-3.5 py-2 rounded-[12px] bg-surface-low border border-outline-variant text-[14px]">
          </label>
          <label class="flex flex-col gap-1">
            <span class="text-[12px] font-semibold text-on-surface-variant">${escapeHtml(txt.rate)}</span>
            <input id="wp-m-rate" inputmode="numeric" required value="${escapeHtml(formatNumberInput(ctx.wpModal.rate || 0))}" class="min-h-[44px] px-3.5 py-2 rounded-[12px] bg-surface-low border border-outline-variant font-mono text-[13px] tabular-nums">
          </label>
          <div class="flex flex-col gap-1.5">
            <span class="text-[12px] font-semibold text-on-surface-variant">${escapeHtml(txt.colorTag)}</span>
            <div class="flex items-center gap-2.5">
              ${WORKPLACE_PALETTES.map(
                (p) => `<button type="button" data-action="pick-wp-color" data-color="${p.id}" aria-label="${p.id}" class="w-8 h-8 rounded-full cursor-pointer ${chosenColor === p.id ? 'ring-2 ring-offset-2 ring-primary' : ''}" style="background:${p.hex}"></button>`
              ).join('')}
            </div>
          </div>
          <footer class="flex items-center justify-end gap-2 pt-2">
            <button type="button" data-action="close-overlays" class="min-h-[44px] px-4 py-2 rounded-full border border-outline-variant text-[13px] font-semibold cursor-pointer">${escapeHtml(txt.cancel)}</button>
            <button type="submit" class="min-h-[44px] px-5 py-2 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer">${escapeHtml(txt.save)}</button>
          </footer>
        </form>
      </div>`;
    return;
  }

  if (ctx.goalModalOpen) {
    host.innerHTML = `
      <div class="fixed inset-0 z-[55] flex items-center justify-center bg-[var(--scrim)] px-4">
        <form id="spa-goal-modal-form" class="w-full max-w-[390px] rounded-[24px] bg-surface border border-outline-variant shadow-xl p-5 flex flex-col gap-3 animate-sheet-up">
          <header class="flex items-center justify-between gap-2 mb-1">
            <h2 class="font-display text-[18px] font-semibold">${escapeHtml(txt.setGoal)}</h2>
            <button type="button" data-action="close-overlays" class="w-8 h-8 rounded-full inline-flex items-center justify-center hover:bg-surface-container cursor-pointer">${icon('x', 18)}</button>
          </header>
          <label class="flex flex-col gap-1">
            <span class="text-[12px] font-semibold text-on-surface-variant">${escapeHtml(txt.period)}</span>
            <select id="gm-period" class="min-h-[44px] px-3.5 py-2 rounded-[12px] bg-surface-low border border-outline-variant text-[14px]">
              <option value="monthly" ${ctx.state.settings.goalPeriod !== 'weekly' ? 'selected' : ''}>${escapeHtml(txt.monthly)}</option>
              <option value="weekly" ${ctx.state.settings.goalPeriod === 'weekly' ? 'selected' : ''}>${escapeHtml(txt.weekly)}</option>
            </select>
          </label>
          <label class="flex flex-col gap-1">
            <span class="text-[12px] font-semibold text-on-surface-variant">${escapeHtml(txt.targetAmount)}</span>
            <input id="gm-amount" inputmode="numeric" required value="${escapeHtml(formatNumberInput(ctx.state.settings.goalAmount || 0))}" class="min-h-[44px] px-3.5 py-2 rounded-[12px] bg-surface-low border border-outline-variant font-mono text-[13px] tabular-nums">
          </label>
          <footer class="flex items-center justify-end gap-2 pt-2">
            <button type="button" data-action="close-overlays" class="min-h-[44px] px-4 py-2 rounded-full border border-outline-variant text-[13px] font-semibold cursor-pointer">${escapeHtml(txt.cancel)}</button>
            <button type="submit" class="min-h-[44px] px-5 py-2 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer">${escapeHtml(txt.saveGoal)}</button>
          </footer>
        </form>
      </div>`;
    return;
  }

  if (ctx.resetModalOpen) {
    host.innerHTML = `
      <div class="fixed inset-0 z-[55] flex items-center justify-center bg-[var(--scrim)] px-4">
        <form id="spa-reset-form" class="w-full max-w-[390px] rounded-[24px] bg-surface border border-outline-variant shadow-xl p-5 flex flex-col gap-3 animate-sheet-up">
          <header class="flex items-start justify-between gap-2">
            <div>
              <h2 class="font-display text-[18px] font-semibold">${escapeHtml(txt.resetPassword)}</h2>
              <p class="text-[12px] text-on-surface-variant">${escapeHtml(txt.resetDesc)}</p>
            </div>
            <button type="button" data-action="close-overlays" class="w-9 h-9 rounded-full inline-flex items-center justify-center hover:bg-surface-container cursor-pointer">${icon('x', 18)}</button>
          </header>
          <input id="reset-email" type="email" inputmode="email" required placeholder="you@gmail.com" class="min-h-[44px] px-3.5 py-2 rounded-[12px] bg-surface-low border border-outline-variant text-[14px]">
          <footer class="flex items-center justify-end gap-2 pt-1">
            <button type="button" data-action="close-overlays" class="min-h-[44px] px-4 py-2 rounded-full border border-outline-variant text-[13px] font-semibold cursor-pointer">${escapeHtml(txt.cancel)}</button>
            <button type="submit" class="min-h-[44px] px-5 py-2 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer">${escapeHtml(txt.sendResetLink)}</button>
          </footer>
        </form>
      </div>`;
    return;
  }

  if (ctx.legalModalOpen) {
    host.innerHTML = `
      <div class="fixed inset-0 z-[55] flex items-center justify-center bg-[var(--scrim)] px-4">
        <div class="w-full max-w-[390px] rounded-[24px] bg-surface border border-outline-variant shadow-xl p-5 flex flex-col gap-3 animate-sheet-up">
          <header class="flex items-center justify-between gap-2">
            <h2 class="font-display text-[18px] font-semibold">${escapeHtml(txt.legalTitle)}</h2>
            <button type="button" data-action="close-overlays" class="w-9 h-9 rounded-full inline-flex items-center justify-center hover:bg-surface-container cursor-pointer">${icon('x', 18)}</button>
          </header>
          <p class="text-[13px] text-on-surface-variant leading-relaxed">Data is stored locally on your device first and synced securely to your Supabase account when signed in. You can export or delete your account and data at any time from Profile.</p>
          <footer class="flex justify-end pt-1">
            <button type="button" data-action="close-overlays" class="min-h-10 px-4 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer">${escapeHtml(txt.done)}</button>
          </footer>
        </div>
      </div>`;
    return;
  }

  host.innerHTML = '';
}

function closeAllOverlays() {
  ctx.dialog = null;
  ctx.editWeekOpen = false;
  ctx.allWeeksOpen = false;
  ctx.avatarModalOpen = false;
  ctx.wpModal = null;
  ctx.goalModalOpen = false;
  ctx.resetModalOpen = false;
  ctx.legalModalOpen = false;
}

async function persist() {
  ctx.state = await saveAppState(ctx.state, ctx.user?.id);
  if (!ctx.user?.id || !isSupabaseReady) {
    ctx.syncState = 'guest';
    return;
  }
  if (!navigator.onLine) {
    ctx.syncState = 'offline';
    return;
  }
  ctx.syncState = 'syncing';
  const ok = await pushCloudState(ctx.state, ctx.user);
  ctx.syncState = ok ? 'synced' : 'pending';
}

function render() {
  const viewCtx = { ...ctx, currentWeek: currentWeek() };
  if (ctx.view === 'shift-form') root.innerHTML = renderShiftForm(viewCtx);
  else if (ctx.view === 'analytics') root.innerHTML = renderAnalytics(viewCtx);
  else if (ctx.view === 'slip') root.innerHTML = renderPaySlip(viewCtx);
  else if (ctx.view === 'profile') root.innerHTML = renderProfile(viewCtx);
  else if (ctx.view === 'auth') root.innerHTML = renderAuth(viewCtx);
  else root.innerHTML = renderDashboard(viewCtx);

  bindViewForms();
  renderOverlays();
  renderToast();
}

function navigate(nextView) {
  ctx.langMenuOpen = false;
  ctx.view = nextView;
  window.scrollTo({ top: 0, behavior: 'instant' });
  render();
}

function updateShiftPreview() {
  const start = parseSmartTime(document.getElementById('sf-start')?.value || '17:00') || '17:00';
  const end = parseSmartTime(document.getElementById('sf-end')?.value || '21:00') || '21:00';
  const rate = parseNumericInput(document.getElementById('sf-rate')?.value || '');
  const allowance = parseNumericInput(document.getElementById('sf-allowance')?.value || '');
  const deduction = parseNumericInput(document.getElementById('sf-deduction')?.value || '');
  const otRate = Math.max(0.1, Math.min(10, Number(String(document.getElementById('sf-ot')?.value || '1').replace(',', '.')) || 1));
  const { hours, overnight } = calculateHoursDiff(start, end, 0);
  const ovBadge = document.getElementById('sf-overnight');
  if (ovBadge) ovBadge.hidden = !overnight;
  const total = Math.max(0, Math.round(hours * rate * otRate + allowance - deduction));
  const hrsEl = document.getElementById('sf-preview-hours');
  const totEl = document.getElementById('sf-preview-total');
  if (hrsEl) hrsEl.textContent = formatHoursLong(hours);
  if (totEl) totEl.textContent = formatMoney(total, ctx.state.settings.currency);
}

function bindViewForms() {
  const txt = t(ctx.state.settings.language);

  if (ctx.view === 'shift-form') {
    sfDay = ctx.editingShift?.day || getTodayDayCode();
    sfType = ctx.editingShift?.type || 'Evening';

    const wpSel = document.getElementById('sf-workplace');
    if (wpSel && wpSel.tagName === 'SELECT') {
      wpSel.addEventListener('change', () => {
        const rateInput = document.getElementById('sf-rate');
        if (rateInput) rateInput.value = formatNumberInput(ctx.state.settings.workplaceRates[wpSel.value] || 0);
        updateShiftPreview();
      });
    }

    ['sf-rate', 'sf-allowance', 'sf-deduction'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', () => {
          el.value = formatNumberInput(parseNumericInput(el.value));
          updateShiftPreview();
        });
      }
    });

    ['sf-start', 'sf-end'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', updateShiftPreview);
    });

    const startEl = document.getElementById('sf-start');
    if (startEl) {
      startEl.addEventListener('blur', () => {
        const p = parseSmartTime(startEl.value);
        if (p) {
          startEl.value = p;
          sfType = detectShiftType(p);
          document.querySelectorAll('[data-sf-type]').forEach((b) => {
            const active = b.getAttribute('data-sf-type') === sfType;
            b.className = `min-h-[40px] rounded-full border text-[12px] font-semibold cursor-pointer transition-colors ${active ? 'bg-primary text-on-primary border-primary' : 'bg-surface-low text-on-surface-variant border-outline-variant/60'}`;
          });
          updateShiftPreview();
        }
      });
    }

    const endEl = document.getElementById('sf-end');
    if (endEl) {
      endEl.addEventListener('blur', () => {
        const p = parseSmartTime(endEl.value);
        if (p) {
          endEl.value = p;
          updateShiftPreview();
        }
      });
    }

    document.querySelectorAll('[data-sf-day]').forEach((btn) => {
      btn.addEventListener('click', () => {
        void hapticTap('light');
        sfDay = btn.getAttribute('data-sf-day');
        document.querySelectorAll('[data-sf-day]').forEach((b) => {
          const active = b.getAttribute('data-sf-day') === sfDay;
          b.className = `min-h-[40px] rounded-full border text-[12px] font-semibold cursor-pointer transition-colors ${active ? 'bg-primary text-on-primary border-primary' : 'bg-surface-low text-on-surface-variant border-outline-variant/60'}`;
        });
      });
    });

    document.querySelectorAll('[data-sf-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        void hapticTap('light');
        sfType = btn.getAttribute('data-sf-type');
        document.querySelectorAll('[data-sf-type]').forEach((b) => {
          const active = b.getAttribute('data-sf-type') === sfType;
          b.className = `min-h-[40px] rounded-full border text-[12px] font-semibold cursor-pointer transition-colors ${active ? 'bg-primary text-on-primary border-primary' : 'bg-surface-low text-on-surface-variant border-outline-variant/60'}`;
        });
      });
    });

    document.querySelectorAll('[data-sf-ot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        void hapticTap('light');
        const val = btn.getAttribute('data-sf-ot');
        const hidden = document.getElementById('sf-ot');
        if (hidden) hidden.value = val;
        document.querySelectorAll('[data-sf-ot]').forEach((b) => {
          const active = b.getAttribute('data-sf-ot') === val;
          b.className = `min-h-10 rounded-full border font-mono text-[12px] tabular-nums cursor-pointer ${active ? 'bg-primary text-on-primary border-primary' : 'bg-surface-low text-on-surface-variant border-outline-variant/60'}`;
        });
        updateShiftPreview();
      });
    });

    const exBtn = document.getElementById('sf-extras-toggle');
    const exBody = document.getElementById('sf-extras-body');
    const exChev = document.getElementById('sf-extras-chevron');
    if (exBtn && exBody) {
      exBtn.addEventListener('click', () => {
        ctx.extrasOpen = exBody.hidden;
        exBody.hidden = !ctx.extrasOpen;
        exBtn.setAttribute('aria-expanded', ctx.extrasOpen ? 'true' : 'false');
        if (exChev) exChev.classList.toggle('rotate-180', ctx.extrasOpen);
      });
    }

    document.getElementById('spa-shift-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const week = currentWeek();
      const wpVal = String(document.getElementById('sf-workplace')?.value || '').trim() || 'General';
      const rate = parseNumericInput(document.getElementById('sf-rate')?.value || '');
      const start = parseSmartTime(document.getElementById('sf-start')?.value || '17:00') || '17:00';
      const end = parseSmartTime(document.getElementById('sf-end')?.value || '21:00') || '21:00';
      const allowance = parseNumericInput(document.getElementById('sf-allowance')?.value || '');
      const deduction = parseNumericInput(document.getElementById('sf-deduction')?.value || '');
      const otRate = Math.max(0.1, Math.min(10, Number(String(document.getElementById('sf-ot')?.value || '1').replace(',', '.')) || 1));
      const note = String(document.getElementById('sf-note')?.value || '').trim().slice(0, 240);
      const { hours } = calculateHoursDiff(start, end, 0);

      if (!ctx.state.settings.workplaces.includes(wpVal)) {
        ctx.state.settings.workplaces.push(wpVal);
        ctx.state.settings.workplaceRates[wpVal] = rate;
        if (!ctx.state.settings.defaultWorkplace) ctx.state.settings.defaultWorkplace = wpVal;
      }

      const shift = {
        id: ctx.editingShift?.id || createId('shift'),
        day: sfDay,
        type: sfType,
        workplace: wpVal,
        start,
        end,
        breakMinutes: 0,
        hours,
        rate,
        otRate,
        allowance,
        deduction,
        note
      };

      week.shifts = sortShifts(
        ctx.editingShift ? week.shifts.map((s) => (s.id === ctx.editingShift.id ? shift : s)) : [...week.shifts, shift]
      );
      ctx.editingShift = null;
      ctx.extrasOpen = false;
      void persist();
      void hapticNotify('success');
      showToast(txt.savedToast, '', null, 'success');
      navigate('dashboard');
    });
  }

  if (ctx.view === 'analytics') {
    document.getElementById('an-import-json')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const parsed = validateBackupJson(await file.text(), ctx.state.settings.language);
      e.target.value = '';
      if (!parsed) {
        showToast(txt.invalidJson, '', null, 'error');
        return;
      }
      ctx.dialog = {
        title: txt.importJson,
        message: txt.confirmRestore,
        confirmLabel: txt.save,
        onConfirm: () => {
          ctx.state = parsed;
          ctx.currentWeekId = (getLatestWeek(ctx.state.weeks) || ctx.state.weeks[0]).id;
          void saveCurrentWeekId(ctx.currentWeekId);
          void persist();
          ctx.dialog = null;
          showToast(txt.restoredToast, '', null, 'success');
          render();
        }
      };
      renderOverlays();
    });
  }

  if (ctx.view === 'profile') {
    document.getElementById('username-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = String(document.getElementById('pf-username-input')?.value || '').trim().replace(/^@+/, '');
      if (val && ctx.user) ctx.user.username = val;
      ctx.editingUsername = false;
      showToast(txt.savedToast, '', null, 'success');
      render();
    });

    document.getElementById('pf-pw-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const p1 = document.getElementById('pf-pw1').value;
      const p2 = document.getElementById('pf-pw2').value;
      if (p1.length < 6 || p1 !== p2) {
        showToast('Password mismatch', '', null, 'error');
        return;
      }
      try {
        await changeUserPassword(p1);
        void hapticNotify('success');
        ctx.pwOpen = false;
        showToast(txt.savedToast, '', null, 'success');
        render();
      } catch (err) {
        showToast(err.message || 'Error', '', null, 'error');
      }
    });
  }

  if (ctx.view === 'auth') {
    document.getElementById('auth-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const email = String(fd.get('email') || '').trim();
      const pwVal = String(fd.get('password') || '');
      try {
        if (ctx.authTab === 'register') {
          const created = await registerCredentials(email, pwVal);
          if (created) {
            ctx.user = created;
            ctx.state = await loadAppState(created.id, ctx.state.settings.language);
            ctx.currentWeekId = (getLatestWeek(ctx.state.weeks) || ctx.state.weeks[0]).id;
            navigate('dashboard');
          } else {
            showToast('Check email to confirm account', '', null, 'success');
          }
          return;
        }
        const signed = await signInCredentials(email, pwVal);
        if (signed) {
          ctx.user = signed;
          const cloud = await pullCloudState(signed, ctx.state.settings.language);
          ctx.state = cloud || (await loadAppState(signed.id, ctx.state.settings.language));
          ctx.currentWeekId = (getLatestWeek(ctx.state.weeks) || ctx.state.weeks[0]).id;
          ctx.syncState = navigator.onLine ? 'synced' : 'offline';
          navigate('dashboard');
        }
      } catch (err) {
        showToast(err.message || 'Auth error', '', null, 'error');
      }
    });
  }
}

document.addEventListener('click', (e) => {
  const target = e.target.closest('[data-action]');
  if (!target) return;
  const action = target.getAttribute('data-action');
  const txt = t(ctx.state.settings.language);

  if (action === 'toggle-theme') {
    void hapticTap('light');
    ctx.theme = ctx.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.classList.toggle('dark', ctx.theme === 'dark');
    void saveTheme(ctx.theme);
    void syncStatusBar(ctx.theme);
    render();
  } else if (action === 'toggle-lang-menu') {
    ctx.langMenuOpen = !ctx.langMenuOpen;
    render();
  } else if (action === 'set-lang') {
    const lang = target.getAttribute('data-lang');
    ctx.state.settings.language = lang;
    ctx.langMenuOpen = false;
    void saveLang(lang);
    void persist();
    render();
  } else if (action === 'nav') {
    void hapticTap('light');
    const to = target.getAttribute('data-to');
    if (to === 'auth') ctx.authTab = 'login';
    navigate(to);
  } else if (action === 'close-overlays') {
    closeAllOverlays();
    renderOverlays();
  } else if (action === 'open-all-weeks') {
    ctx.allWeeksOpen = true;
    renderOverlays();
  } else if (action === 'jump-current-week') {
    const latest = getLatestWeek(ctx.state.weeks);
    if (latest) {
      ctx.currentWeekId = latest.id;
      void saveCurrentWeekId(latest.id);
      render();
    }
  } else if (action === 'select-week' || action === 'open-week') {
    void hapticTap('light');
    ctx.currentWeekId = target.getAttribute('data-week-id');
    ctx.allWeeksOpen = false;
    void saveCurrentWeekId(ctx.currentWeekId);
    navigate('dashboard');
  } else if (action === 'step-week') {
    const delta = Number(target.getAttribute('data-delta'));
    const idx = ctx.state.weeks.findIndex((w) => w.id === ctx.currentWeekId);
    const next = ctx.state.weeks[idx + delta];
    if (next) {
      void hapticTap('light');
      ctx.currentWeekId = next.id;
      void saveCurrentWeekId(next.id);
      render();
    }
  } else if (action === 'new-week') {
    void hapticTap('medium');
    const last = ctx.state.weeks[ctx.state.weeks.length - 1];
    const startDate = last?.startDate ? addDaysIso(last.startDate, 7) : getMondayIso();
    const w = { id: createId('week'), name: `Week ${ctx.state.weeks.length + 1}`, startDate, shifts: [] };
    ctx.state.weeks.push(w);
    ctx.currentWeekId = w.id;
    void saveCurrentWeekId(w.id);
    void persist();
    showToast(w.name, '', null, 'success');
    render();
  } else if (action === 'edit-week') {
    ctx.editWeekOpen = true;
    renderOverlays();
  } else if (action === 'add-shift') {
    void hapticTap('medium');
    ctx.editingShift = null;
    ctx.extrasOpen = false;
    navigate('shift-form');
  } else if (action === 'edit-shift') {
    void hapticTap('light');
    const sid = target.getAttribute('data-shift-id');
    ctx.editingShift = currentWeek()?.shifts.find((s) => s.id === sid) || null;
    ctx.extrasOpen = false;
    navigate('shift-form');
  } else if (action === 'delete-shift') {
    const sid = target.getAttribute('data-shift-id');
    const week = currentWeek();
    const shift = week?.shifts.find((s) => s.id === sid);
    if (!shift) return;
    ctx.dialog = {
      title: txt.deleteShift,
      message: txt.confirmDeleteShift,
      confirmLabel: txt.delete,
      danger: true,
      onConfirm: () => {
        const weekId = week.id;
        const snapshot = [...week.shifts];
        week.shifts = week.shifts.filter((s) => s.id !== sid);
        ctx.dialog = null;
        ctx.editingShift = null;
        void persist();
        void hapticNotify('warning');
        navigate('dashboard');
        showToast(txt.deletedToast, txt.undo, () => {
          const liveWeek = ctx.state.weeks.find((w) => w.id === weekId);
          if (liveWeek) {
            liveWeek.shifts = sortShifts(snapshot);
            void persist().then(() => render());
            render();
          }
        });
      }
    };
    renderOverlays();
  } else if (action === 'delete-week') {
    const wid = target.getAttribute('data-week-id');
    const found = ctx.state.weeks.find((w) => w.id === wid);
    if (!found) return;
    ctx.editWeekOpen = false;
    ctx.dialog = {
      title: txt.delete,
      message: txt.confirmDeleteWeek,
      confirmLabel: txt.delete,
      danger: true,
      onConfirm: () => {
        const snapshot = ctx.state.weeks.map((w) => ({ ...w, shifts: [...w.shifts] }));
        ctx.state.weeks = normalizeState({ ...ctx.state, weeks: ctx.state.weeks.filter((w) => w.id !== wid) }, ctx.state.settings.language).weeks;
        ctx.currentWeekId = (getLatestWeek(ctx.state.weeks) || ctx.state.weeks[0]).id;
        ctx.dialog = null;
        void saveCurrentWeekId(ctx.currentWeekId);
        void persist();
        void hapticNotify('warning');
        render();
        showToast(txt.deletedToast, txt.undo, () => {
          ctx.state.weeks = snapshot;
          ctx.currentWeekId = found.id;
          void saveCurrentWeekId(found.id);
          void persist().then(() => render());
          render();
        });
      }
    };
    renderOverlays();
  } else if (action === 'set-analytics-tab') {
    ctx.analyticsTab = target.getAttribute('data-tab');
    render();
  } else if (action === 'set-analytics-filter') {
    ctx.analyticsFilter = target.getAttribute('data-filter');
    render();
  } else if (action === 'set-monthly-range') {
    ctx.monthlyRange = Number(target.getAttribute('data-range')) || 6;
    render();
  } else if (action === 'select-month') {
    ctx.selectedMonthKey = target.getAttribute('data-month-key');
    render();
  } else if (action === 'export-json') {
    const name = `SalaryTracker_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    void shareTextFile(name, JSON.stringify({ version: '3.2', ...ctx.state }, null, 2), 'application/json');
    showToast(name, '', null, 'success');
  } else if (action === 'export-csv') {
    const name = `SalaryTracker_Export_${new Date().toISOString().slice(0, 10)}.csv`;
    void shareTextFile(name, buildCsvContent(ctx.state), 'text/csv;charset=utf-8;');
    showToast(name, '', null, 'success');
  } else if (action === 'set-slip-mode') {
    ctx.slipMode = target.getAttribute('data-mode') === 'compact' ? 'compact' : 'detailed';
    render();
  } else if (action === 'toggle-slip-hide') {
    ctx.slipHideMoney = !ctx.slipHideMoney;
    render();
  } else if (action === 'share-slip') {
    const canvas = renderPaySlipCanvas(ctx.state, currentWeek(), {
      mode: ctx.slipMode,
      hideMoney: ctx.slipHideMoney,
      theme: ctx.theme,
      username: ctx.user?.username || 'guest'
    });
    const fname = `PaySlip_${slugify(currentWeek()?.name)}.png`;
    void sharePngDataUrl(fname, canvas.toDataURL('image/png'));
    showToast(fname, '', null, 'success');
  } else if (action === 'copy-slip') {
    if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
      showToast('Clipboard unavailable', '', null, 'error');
      return;
    }
    const canvas = renderPaySlipCanvas(ctx.state, currentWeek(), {
      mode: ctx.slipMode,
      hideMoney: ctx.slipHideMoney,
      theme: ctx.theme,
      username: ctx.user?.username || 'guest'
    });
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        showToast(txt.copyPng, '', null, 'success');
      } catch {
        showToast('Clipboard unavailable', '', null, 'error');
      }
    }, 'image/png');
  } else if (action === 'set-currency') {
    ctx.state.settings.currency = target.getAttribute('data-currency');
    void persist();
    render();
  } else if (action === 'toggle-username-edit') {
    ctx.editingUsername = !ctx.editingUsername;
    render();
  } else if (action === 'open-avatar-picker') {
    ctx.avatarModalOpen = true;
    renderOverlays();
  } else if (action === 'pick-avatar') {
    ctx.avatarIcon = target.getAttribute('data-icon');
    ctx.avatarModalOpen = false;
    render();
  } else if (action === 'random-avatar') {
    ctx.avatarIcon = AVATAR_ICONS[Math.floor(Math.random() * AVATAR_ICONS.length)];
    renderOverlays();
  } else if (action === 'open-goal-modal') {
    ctx.goalModalOpen = true;
    renderOverlays();
  } else if (action === 'open-wp-modal') {
    const wpName = target.getAttribute('data-wp');
    if (wpName) {
      ctx.wpModal = {
        origName: wpName,
        name: wpName,
        rate: ctx.state.settings.workplaceRates[wpName] || 0,
        color: ctx.state.settings.workplaceColors?.[wpName] || WORKPLACE_PALETTES[0].id
      };
    } else {
      ctx.wpModal = { origName: '', name: '', rate: 0, color: WORKPLACE_PALETTES[0].id };
    }
    renderOverlays();
  } else if (action === 'pick-wp-color') {
    if (ctx.wpModal) {
      ctx.wpModal.color = target.getAttribute('data-color');
      renderOverlays();
    }
  } else if (action === 'default-wp') {
    ctx.state.settings.defaultWorkplace = target.getAttribute('data-wp');
    void persist();
    render();
  } else if (action === 'delete-wp') {
    const wp = target.getAttribute('data-wp');
    ctx.state.settings.workplaces = ctx.state.settings.workplaces.filter((x) => x !== wp);
    delete ctx.state.settings.workplaceRates[wp];
    if (ctx.state.settings.workplaceColors) delete ctx.state.settings.workplaceColors[wp];
    if (ctx.state.settings.defaultWorkplace === wp) ctx.state.settings.defaultWorkplace = ctx.state.settings.workplaces[0] || '';
    void persist();
    render();
  } else if (action === 'toggle-pw-section') {
    ctx.pwOpen = !ctx.pwOpen;
    render();
  } else if (action === 'sync-now') {
    void (async () => {
      await persist();
      render();
      showToast(txt.synced, '', null, 'success');
    })();
  } else if (action === 'set-auth-tab') {
    ctx.authTab = target.getAttribute('data-tab');
    render();
  } else if (action === 'toggle-auth-pw') {
    ctx.authShowPw = !ctx.authShowPw;
    render();
  } else if (action === 'forgot-password') {
    ctx.resetModalOpen = true;
    renderOverlays();
  } else if (action === 'open-legal') {
    ctx.legalModalOpen = true;
    renderOverlays();
  } else if (action === 'google-auth') {
    void signInGoogle().catch((err) => showToast(err.message || 'Error', '', null, 'error'));
  } else if (action === 'sign-out') {
    void (async () => {
      await signOutAccount();
      ctx.user = null;
      ctx.syncState = 'guest';
      ctx.state = await loadAppState(null, ctx.state.settings.language);
      ctx.currentWeekId = (getLatestWeek(ctx.state.weeks) || ctx.state.weeks[0]).id;
      navigate('dashboard');
    })();
  } else if (action === 'delete-account') {
    ctx.dialog = {
      title: txt.deleteAccount,
      message: txt.confirmDeleteAccount,
      confirmLabel: txt.delete,
      danger: true,
      onConfirm: () => {
        const uid = ctx.user?.id;
        ctx.dialog = null;
        void (async () => {
          try {
            await deleteAccountAndData(uid);
            ctx.user = null;
            ctx.syncState = 'guest';
            ctx.state = await loadAppState(null, ctx.state.settings.language);
            ctx.currentWeekId = (getLatestWeek(ctx.state.weeks) || ctx.state.weeks[0]).id;
            navigate('dashboard');
          } catch (err) {
            showToast(err.message || 'Error', '', null, 'error');
          }
        })();
      }
    };
    renderOverlays();
  } else if (action === 'dialog-cancel') {
    ctx.dialog = null;
    renderOverlays();
  } else if (action === 'dialog-confirm') {
    const fn = ctx.dialog?.onConfirm;
    if (typeof fn === 'function') fn();
  }
});

document.addEventListener('submit', (e) => {
  const id = e.target?.id;
  const txt = t(ctx.state.settings.language);

  if (id === 'spa-edit-week-form') {
    e.preventDefault();
    const name = String(document.getElementById('ew-name')?.value || '').trim();
    const parsed = parseSmartDate(document.getElementById('ew-start')?.value || '');
    if (!name) return;
    if (!parsed) {
      showToast(txt.invalidDate, '', null, 'error');
      return;
    }
    const week = currentWeek();
    week.name = name;
    week.startDate = parsed;
    ctx.editWeekOpen = false;
    void persist();
    showToast(txt.savedToast, '', null, 'success');
    render();
  } else if (id === 'spa-wp-modal-form') {
    e.preventDefault();
    const name = String(document.getElementById('wp-m-name')?.value || '').trim().slice(0, 60);
    if (!name) return;
    const rate = parseNumericInput(document.getElementById('wp-m-rate')?.value || '');
    const orig = ctx.wpModal?.origName;
    if (orig && orig !== name) {
      ctx.state.settings.workplaces = ctx.state.settings.workplaces.map((x) => (x === orig ? name : x));
      delete ctx.state.settings.workplaceRates[orig];
      if (ctx.state.settings.defaultWorkplace === orig) ctx.state.settings.defaultWorkplace = name;
      ctx.state.weeks.forEach((w) => {
        w.shifts.forEach((s) => {
          if (s.workplace === orig) s.workplace = name;
        });
      });
    } else if (!ctx.state.settings.workplaces.includes(name)) {
      ctx.state.settings.workplaces.push(name);
    }
    ctx.state.settings.workplaceRates[name] = rate;
    if (!ctx.state.settings.workplaceColors) ctx.state.settings.workplaceColors = {};
    ctx.state.settings.workplaceColors[name] = ctx.wpModal?.color || WORKPLACE_PALETTES[0].id;
    if (!ctx.state.settings.defaultWorkplace) ctx.state.settings.defaultWorkplace = name;
    ctx.wpModal = null;
    void persist();
    void hapticNotify('success');
    showToast(txt.savedToast, '', null, 'success');
    render();
  } else if (id === 'spa-goal-modal-form') {
    e.preventDefault();
    ctx.state.settings.goalPeriod = document.getElementById('gm-period')?.value === 'weekly' ? 'weekly' : 'monthly';
    ctx.state.settings.goalAmount = parseNumericInput(document.getElementById('gm-amount')?.value || '');
    ctx.goalModalOpen = false;
    void persist();
    void hapticNotify('success');
    showToast(txt.savedToast, '', null, 'success');
    render();
  } else if (id === 'spa-reset-form') {
    e.preventDefault();
    const email = String(document.getElementById('reset-email')?.value || '').trim();
    ctx.resetModalOpen = false;
    void sendPasswordReset(email)
      .then(() => showToast(txt.savedToast, '', null, 'success'))
      .catch((err) => showToast(err.message || 'Error', '', null, 'error'));
    renderOverlays();
  }
});

window.addEventListener('online', () => {
  if (!ctx.user?.id) return;
  void (async () => {
    if (await isPendingSync(ctx.user.id)) {
      ctx.syncState = 'syncing';
      render();
      const ok = await pushCloudState(ctx.state, ctx.user);
      ctx.syncState = ok ? 'synced' : 'pending';
      render();
    } else {
      ctx.syncState = 'synced';
      render();
    }
  })();
});

window.addEventListener('offline', () => {
  if (ctx.user?.id) {
    ctx.syncState = 'offline';
    render();
  }
});

bindBackButton(() => {
  if (ctx.dialog || ctx.editWeekOpen || ctx.allWeeksOpen || ctx.avatarModalOpen || ctx.wpModal || ctx.goalModalOpen || ctx.resetModalOpen || ctx.legalModalOpen) {
    closeAllOverlays();
    renderOverlays();
    return true;
  }
  if (ctx.langMenuOpen) {
    ctx.langMenuOpen = false;
    render();
    return true;
  }
  if (ctx.view === 'auth') {
    navigate('profile');
    return true;
  }
  if (ctx.view !== 'dashboard') {
    navigate('dashboard');
    return true;
  }
  return false;
});

(async () => {
  const [theme, lang, savedWeekId] = await Promise.all([loadTheme(), loadLang(), loadCurrentWeekId()]);
  ctx.theme = theme;
  document.documentElement.classList.toggle('dark', theme === 'dark');
  void syncStatusBar(theme);

  const user = await restoreSession();
  ctx.user = user;
  ctx.state = await loadAppState(user?.id, lang);
  ctx.state.settings.language = lang;

  if (user?.id) {
    ctx.syncState = navigator.onLine ? 'syncing' : 'offline';
    const cloud = await pullCloudState(user, lang);
    if (cloud) {
      ctx.state = cloud;
      ctx.syncState = 'synced';
    } else if (navigator.onLine) {
      ctx.syncState = 'synced';
    }
  }

  const matched = savedWeekId && ctx.state.weeks.find((w) => w.id === savedWeekId);
  ctx.currentWeekId = (user ? getLatestWeek(ctx.state.weeks) : matched || getLatestWeek(ctx.state.weeks) || ctx.state.weeks[0]).id;

  if (supabase) {
    supabase.auth.onAuthStateChange((_ev, session) => {
      ctx.user = mapAuthUser(session?.user || null);
    });
  }

  bindAppUrlOpen((rawUrl) => {
    void (async () => {
      try {
        const signed = await handleAuthCallbackUrl(rawUrl);
        if (!signed) return;
        ctx.user = signed;
        ctx.syncState = navigator.onLine ? 'syncing' : 'offline';
        const cloud = await pullCloudState(signed, ctx.state.settings.language);
        ctx.state = cloud || (await loadAppState(signed.id, ctx.state.settings.language));
        ctx.currentWeekId = (getLatestWeek(ctx.state.weeks) || ctx.state.weeks[0]).id;
        ctx.syncState = navigator.onLine ? 'synced' : 'offline';
        showToast(t(ctx.state.settings.language).synced, '', null, 'success');
        navigate('dashboard');
      } catch (err) {
        showToast(err.message || 'Auth error', '', null, 'error');
      }
    })();
  });

  render();
})();

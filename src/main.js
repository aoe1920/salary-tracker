import './styles.css';
import {
  addDaysIso,
  buildCsvContent,
  calculateHoursDiff,
  createId,
  detectShiftType,
  escapeHtml,
  formatIsoToDisplay,
  formatMoney,
  formatNumberInput,
  getLatestWeek,
  getMondayIso,
  getTodayDayCode,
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
import { bindBackButton, hapticNotify, hapticTap, sharePngDataUrl, shareTextFile, syncStatusBar } from './lib/native.js';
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
import { drawSlipCanvas, renderPaySlip } from './views/pay-slip.js';
import { renderProfile } from './views/profile.js';
import { renderShiftForm } from './views/shift-form.js';

const root = document.getElementById('app');

const ctx = {
  view: 'dashboard',
  theme: 'light',
  user: null,
  syncState: 'guest',
  state: normalizeState(null, 'vi'),
  currentWeekId: '',
  editingShift: null,
  analyticsTab: 'overview',
  analyticsFilter: 'week',
  slipCompact: false,
  slipHideMoney: false,
  authTab: 'login',
  dialog: null,
  editWeekOpen: false,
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
      : ctx.toast.tone === 'success'
        ? 'bg-secondary-container text-on-secondary-container border-secondary/30'
        : 'bg-on-surface text-bg border-transparent';
  el.className = `fixed top-safe left-1/2 -translate-x-1/2 z-[70] max-w-[calc(100%-32px)] px-4 py-2.5 rounded-full border shadow-lg flex items-center gap-3 text-[13px] font-medium animate-pill-drop ${toneCls}`;
  el.innerHTML = `<span class="truncate">${escapeHtml(ctx.toast.message)}</span>${ctx.toast.actionLabel ? `<button type="button" id="spa-toast-action" class="font-bold underline shrink-0 cursor-pointer">${escapeHtml(ctx.toast.actionLabel)}</button>` : ''}`;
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
  const week = currentWeek();

  if (ctx.dialog) {
    host.innerHTML = `
      <div class="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-[var(--scrim)] px-4 pb-safe">
        <div class="w-full max-w-[398px] rounded-[24px] bg-surface border border-outline-variant shadow-xl p-5 flex flex-col gap-3 animate-sheet-up">
          <div class="flex items-center justify-between">
            <h2 class="font-display text-[18px] font-bold">${escapeHtml(ctx.dialog.title)}</h2>
            <button type="button" data-action="dialog-cancel" class="w-8 h-8 rounded-full inline-flex items-center justify-center hover:bg-surface-container cursor-pointer">${icon('x', 16)}</button>
          </div>
          <p class="text-[14px] text-on-surface-variant">${escapeHtml(ctx.dialog.message)}</p>
          <div class="flex items-center gap-2 pt-2">
            <button type="button" data-action="dialog-cancel" class="flex-1 h-11 rounded-full bg-surface-low border border-outline-variant text-[14px] font-semibold cursor-pointer">${escapeHtml(txt.cancel)}</button>
            <button type="button" data-action="dialog-confirm" class="flex-1 h-11 rounded-full ${ctx.dialog.danger ? 'bg-error-container text-on-error-container' : 'bg-primary text-on-primary'} text-[14px] font-semibold cursor-pointer">${escapeHtml(ctx.dialog.confirmLabel || txt.save)}</button>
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
            <h2 class="font-display text-[18px] font-bold">${escapeHtml(txt.editWeek)}</h2>
            <button type="button" data-action="close-edit-week" class="w-9 h-9 rounded-full inline-flex items-center justify-center hover:bg-surface-container cursor-pointer">${icon('x', 17)}</button>
          </div>
          <div class="flex flex-col gap-1">
            <label for="ew-name" class="text-[12px] font-semibold text-on-surface-variant">${escapeHtml(txt.weekName)}</label>
            <input id="ew-name" type="text" value="${escapeHtml(week.name)}" class="h-11 rounded-[12px] bg-surface-low border border-outline-variant px-3.5 text-[14px] outline-none focus:border-primary" required />
          </div>
          <div class="flex flex-col gap-1">
            <label for="ew-start" class="text-[12px] font-semibold text-on-surface-variant">${escapeHtml(txt.weekStart)}</label>
            <input id="ew-start" inputmode="numeric" value="${escapeHtml(formatIsoToDisplay(week.startDate))}" placeholder="14/12/2026" class="h-11 rounded-[12px] bg-surface-low border border-outline-variant px-3.5 font-mono text-[14px] tabular-nums outline-none focus:border-primary" required />
          </div>
          <div class="flex items-center gap-2 pt-1">
            <button type="button" data-action="delete-week" data-week-id="${escapeHtml(week.id)}" aria-label="${escapeHtml(txt.delete)}" class="w-11 h-11 rounded-full bg-error-container text-on-error-container inline-flex items-center justify-center shrink-0 cursor-pointer">${icon('trash2', 17)}</button>
            <button type="submit" class="flex-1 h-11 rounded-full bg-primary text-on-primary text-[14px] font-semibold cursor-pointer">${escapeHtml(txt.save)}</button>
          </div>
        </form>
      </div>`;
    return;
  }

  host.innerHTML = '';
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

  if (ctx.view === 'slip') {
    const canvas = document.getElementById('slip-canvas');
    drawSlipCanvas(canvas, viewCtx.currentWeek, ctx.state.settings, ctx.slipCompact, ctx.slipHideMoney);
  }
  bindViewForms();
  renderOverlays();
  renderToast();
}

function navigate(nextView) {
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
  if (hrsEl) hrsEl.textContent = `${hours.toFixed(1)}h`;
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

    ['sf-start', 'sf-end', 'sf-ot'].forEach((id) => {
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
            b.className = `h-9 rounded-full text-[12px] font-semibold border cursor-pointer transition-colors ${active ? 'bg-primary-container text-on-primary-container border-primary/40' : 'bg-surface-low text-on-surface-variant border-outline-variant/60'}`;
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
          b.className = `h-10 rounded-full text-[12px] font-semibold border cursor-pointer transition-colors ${active ? 'bg-primary text-on-primary border-primary' : 'bg-surface-low text-on-surface-variant border-outline-variant/60'}`;
        });
      });
    });

    document.querySelectorAll('[data-sf-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        void hapticTap('light');
        sfType = btn.getAttribute('data-sf-type');
        document.querySelectorAll('[data-sf-type]').forEach((b) => {
          const active = b.getAttribute('data-sf-type') === sfType;
          b.className = `h-9 rounded-full text-[12px] font-semibold border cursor-pointer transition-colors ${active ? 'bg-primary-container text-on-primary-container border-primary/40' : 'bg-surface-low text-on-surface-variant border-outline-variant/60'}`;
        });
      });
    });

    const exBtn = document.getElementById('sf-extras-toggle');
    const exBody = document.getElementById('sf-extras-body');
    const exChev = document.getElementById('sf-extras-chevron');
    if (exBtn && exBody) {
      exBtn.addEventListener('click', () => {
        exBody.hidden = !exBody.hidden;
        if (exChev) exChev.classList.toggle('rotate-180', !exBody.hidden);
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
    document.getElementById('pf-goal-amount')?.addEventListener('input', (e) => {
      e.target.value = formatNumberInput(parseNumericInput(e.target.value));
    });
    document.getElementById('pf-wp-rate')?.addEventListener('input', (e) => {
      e.target.value = formatNumberInput(parseNumericInput(e.target.value));
    });

    document.getElementById('pf-goal-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      ctx.state.settings.goalPeriod = document.getElementById('pf-goal-period').value === 'weekly' ? 'weekly' : 'monthly';
      ctx.state.settings.goalAmount = parseNumericInput(document.getElementById('pf-goal-amount').value);
      void persist();
      void hapticNotify('success');
      showToast(txt.savedToast, '', null, 'success');
      render();
    });

    document.getElementById('pf-wp-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = String(document.getElementById('pf-wp-name').value || '').trim().slice(0, 60);
      if (!name) return;
      const rate = parseNumericInput(document.getElementById('pf-wp-rate').value);
      if (!ctx.state.settings.workplaces.includes(name)) ctx.state.settings.workplaces.push(name);
      ctx.state.settings.workplaceRates[name] = rate;
      if (!ctx.state.settings.defaultWorkplace) ctx.state.settings.defaultWorkplace = name;
      void persist();
      void hapticNotify('success');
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
      const idVal = document.getElementById('auth-id').value.trim();
      const pwVal = document.getElementById('auth-pw')?.value || '';
      try {
        if (ctx.authTab === 'forgot') {
          await sendPasswordReset(idVal);
          showToast(txt.savedToast, '', null, 'success');
          ctx.authTab = 'login';
          render();
          return;
        }
        if (ctx.authTab === 'register') {
          const pw2 = document.getElementById('auth-pw2')?.value || '';
          const agreed = document.getElementById('auth-terms')?.checked;
          if (pwVal !== pw2) {
            showToast('Password mismatch', '', null, 'error');
            return;
          }
          if (!agreed) {
            showToast(txt.agreeTerms, '', null, 'error');
            return;
          }
          const created = await registerCredentials(idVal, pwVal);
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
        const signed = await signInCredentials(idVal, pwVal);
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
  } else if (action === 'nav') {
    void hapticTap('light');
    const to = target.getAttribute('data-to');
    if (to === 'auth') ctx.authTab = 'login';
    navigate(to);
  } else if (action === 'select-week') {
    void hapticTap('light');
    ctx.currentWeekId = target.getAttribute('data-week-id');
    void saveCurrentWeekId(ctx.currentWeekId);
    render();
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
  } else if (action === 'close-edit-week') {
    ctx.editWeekOpen = false;
    renderOverlays();
  } else if (action === 'add-shift') {
    void hapticTap('medium');
    ctx.editingShift = null;
    navigate('shift-form');
  } else if (action === 'edit-shift') {
    void hapticTap('light');
    const sid = target.getAttribute('data-shift-id');
    ctx.editingShift = currentWeek()?.shifts.find((s) => s.id === sid) || null;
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
  } else if (action === 'jump-week') {
    ctx.currentWeekId = target.getAttribute('data-week-id');
    void saveCurrentWeekId(ctx.currentWeekId);
    navigate('dashboard');
  } else if (action === 'analytics-tab') {
    ctx.analyticsTab = target.getAttribute('data-tab');
    render();
  } else if (action === 'analytics-filter') {
    ctx.analyticsFilter = target.getAttribute('data-filter');
    render();
  } else if (action === 'export-json') {
    const name = `SalaryTracker_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    void shareTextFile(name, JSON.stringify({ version: '3.1', ...ctx.state }, null, 2), 'application/json');
    showToast(name, '', null, 'success');
  } else if (action === 'export-csv') {
    const name = `SalaryTracker_Export_${new Date().toISOString().slice(0, 10)}.csv`;
    void shareTextFile(name, buildCsvContent(ctx.state), 'text/csv;charset=utf-8;');
    showToast(name, '', null, 'success');
  } else if (action === 'slip-mode') {
    ctx.slipCompact = target.getAttribute('data-compact') === '1';
    render();
  } else if (action === 'slip-privacy') {
    ctx.slipHideMoney = !ctx.slipHideMoney;
    render();
  } else if (action === 'slip-share') {
    const canvas = document.getElementById('slip-canvas');
    if (canvas) {
      const fname = `PaySlip_${slugify(currentWeek()?.name)}.png`;
      void sharePngDataUrl(fname, canvas.toDataURL('image/png'));
      showToast(fname, '', null, 'success');
    }
  } else if (action === 'slip-copy') {
    const canvas = document.getElementById('slip-canvas');
    if (!canvas || !navigator.clipboard || typeof ClipboardItem === 'undefined') {
      showToast('Clipboard unavailable', '', null, 'error');
      return;
    }
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        showToast(txt.copyPng, '', null, 'success');
      } catch {
        showToast('Clipboard unavailable', '', null, 'error');
      }
    }, 'image/png');
  } else if (action === 'set-lang') {
    const lang = target.getAttribute('data-lang');
    ctx.state.settings.language = lang;
    void saveLang(lang);
    void persist();
    render();
  } else if (action === 'set-currency') {
    ctx.state.settings.currency = target.getAttribute('data-currency');
    void persist();
    render();
  } else if (action === 'default-wp') {
    ctx.state.settings.defaultWorkplace = target.getAttribute('data-wp');
    void persist();
    render();
  } else if (action === 'delete-wp') {
    const wp = target.getAttribute('data-wp');
    ctx.state.settings.workplaces = ctx.state.settings.workplaces.filter((x) => x !== wp);
    delete ctx.state.settings.workplaceRates[wp];
    if (ctx.state.settings.defaultWorkplace === wp) ctx.state.settings.defaultWorkplace = ctx.state.settings.workplaces[0] || '';
    void persist();
    render();
  } else if (action === 'auth-tab') {
    ctx.authTab = target.getAttribute('data-tab');
    render();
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
  if (e.target?.id !== 'spa-edit-week-form') return;
  e.preventDefault();
  const txt = t(ctx.state.settings.language);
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
  if (ctx.dialog) {
    ctx.dialog = null;
    renderOverlays();
    return true;
  }
  if (ctx.editWeekOpen) {
    ctx.editWeekOpen = false;
    renderOverlays();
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

  render();
})();

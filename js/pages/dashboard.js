import {
  addDaysIso,
  applySavedTheme,
  calculateHoursDiff,
  createId,
  DAY_LABELS,
  detectShiftType,
  escapeHtml,
  formatHoursLong,
  formatMoney,
  formatRate,
  formatShortMoney,
  getCurrentWeekId,
  getSessionUser,
  getShiftEarnings,
  getShiftRate,
  getWeekDateRange,
  getWeekTotals,
  getWorkplaceColor,
  loadState,
  parseSmartTime,
  saveState,
  setCurrentWeekId,
  SHIFT_TYPE_LABELS,
  sortShifts,
  toggleTheme
} from '../core.js';
import { pullCloudState, pushCloudState } from '../supabase.js';

let appState = loadState();
let currentWeekId = getCurrentWeekId(appState);
let editingShiftId = null;
let toastTimer = null;

function currentWeek() {
  return appState.weeks.find((w) => w.id === currentWeekId) || appState.weeks[appState.weeks.length - 1];
}

function showToast(msg, actionLabel, onAction) {
  const banner = document.getElementById('toast-banner');
  const msgEl = document.getElementById('toast-message');
  if (!banner || !msgEl) return;
  msgEl.textContent = msg;
  const oldBtn = banner.querySelector('[data-undo-btn]');
  if (oldBtn) oldBtn.remove();
  if (actionLabel && typeof onAction === 'function') {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('data-undo-btn', '1');
    btn.className = 'font-label text-label-sm text-light-primary dark:text-dark-primary underline ml-1';
    btn.textContent = actionLabel;
    btn.addEventListener('click', () => {
      onAction();
      banner.hidden = true;
    });
    banner.appendChild(btn);
  }
  banner.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    banner.hidden = true;
  }, actionLabel ? 4500 : 2800);
}

function persist() {
  appState = saveState(appState);
  const user = getSessionUser();
  if (user?.id) void pushCloudState(appState, user);
}

function renderWeekPills() {
  const container = document.getElementById('week-pills');
  if (!container) return;
  container.innerHTML = appState.weeks.map((w, idx) => {
    const active = w.id === currentWeekId;
    const totals = getWeekTotals(w, appState.settings);
    const cls = active
      ? 'week-pill min-w-[76px] shrink-0 snap-start min-h-[44px] px-2.5 py-1.5 rounded-full border border-light-primary dark:border-dark-primary bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex flex-col items-center justify-center gap-0.5 transition-colors duration-state-change'
      : 'week-pill min-w-[76px] shrink-0 snap-start min-h-[44px] px-2.5 py-1.5 rounded-full border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant flex flex-col items-center justify-center gap-0.5 transition-colors duration-state-change';
    return `<button type="button" data-week-id="${escapeHtml(w.id)}" aria-selected="${active}" class="${cls}">
      <span class="font-mono text-mono-sm font-semibold tabular-nums">W${idx + 1}</span>
      <span class="font-mono text-[10px] opacity-80 tabular-nums">${escapeHtml(formatShortMoney(totals.salary, appState.settings.currency))}</span>
    </button>`;
  }).join('');
  container.querySelectorAll('[data-week-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentWeekId = btn.getAttribute('data-week-id');
      setCurrentWeekId(currentWeekId);
      render();
    });
  });
}

function renderShiftsList(week) {
  const listEl = document.getElementById('shifts-list');
  const badgeEl = document.getElementById('shifts-count-badge');
  const shifts = week?.shifts || [];
  if (badgeEl) badgeEl.textContent = `${shifts.length}`;
  if (!listEl) return;

  if (shifts.length === 0) {
    listEl.innerHTML = `<div class="p-8 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col items-center text-center gap-2">
      <span class="material-symbols-outlined text-[28px] text-light-on-surface-variant dark:text-dark-on-surface-variant">schedule</span>
      <p class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Chưa có ca làm nào</p>
      <p class="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Chạm Add Shift bên dưới để thêm ca đầu tiên.</p>
    </div>`;
    return;
  }

  const lang = appState.settings.language || 'vi';
  listEl.innerHTML = shifts.map((s) => {
    const color = getWorkplaceColor(s.workplace, appState.settings);
    const earned = getShiftEarnings(s, appState.settings);
    const rate = getShiftRate(s, appState.settings);
    return `<button type="button" data-shift-id="${escapeHtml(s.id)}" class="w-full text-left p-3.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low hover:bg-light-surface-container dark:hover:bg-dark-surface-container flex flex-col gap-2 transition-colors duration-state-change">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-label text-label-sm ${color.bg} ${color.text} truncate">
            <span class="w-1.5 h-1.5 rounded-full ${color.dot}"></span>
            ${escapeHtml(s.workplace)}
          </span>
          <span class="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">${escapeHtml(SHIFT_TYPE_LABELS[lang]?.[s.type] || s.type)}</span>
        </div>
        <span class="font-mono text-title-md font-semibold tabular-nums text-light-on-surface dark:text-dark-on-surface shrink-0">${escapeHtml(formatMoney(earned, appState.settings.currency))}</span>
      </div>
      <div class="flex items-center justify-between gap-2 font-mono text-mono-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
        <span><strong class="text-light-on-surface dark:text-dark-on-surface">${escapeHtml(DAY_LABELS[lang]?.[s.day] || s.day)}</strong> · ${escapeHtml(s.start)} – ${escapeHtml(s.end)}</span>
        <span>${Number(s.hours).toFixed(1)}h · ${escapeHtml(formatRate(rate, appState.settings.currency))}</span>
      </div>
    </button>`;
  }).join('');

  listEl.querySelectorAll('[data-shift-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-shift-id');
      const shift = week.shifts.find((item) => item.id === id);
      if (shift) openShiftDialog(shift);
    });
  });
}

function renderWorkplaceSelectOptions(selected) {
  const sel = document.getElementById('shift-workplace');
  if (!sel) return;
  const list = appState.settings.workplaces.length > 0 ? appState.settings.workplaces : ['General'];
  sel.innerHTML = list.map((wp) => {
    const r = appState.settings.workplaceRates[wp] || 0;
    return `<option value="${escapeHtml(wp)}" data-rate="${r}">${escapeHtml(wp)}</option>`;
  }).join('');
  sel.value = list.includes(selected) ? selected : list[0];
}

function updateLivePreview() {
  const startRaw = document.getElementById('shift-start')?.value || '08:00';
  const endRaw = document.getElementById('shift-end')?.value || '12:00';
  const rate = Number(document.getElementById('shift-rate')?.value) || 0;
  const s = parseSmartTime(startRaw) || '08:00';
  const e = parseSmartTime(endRaw) || '12:00';
  const { hours } = calculateHoursDiff(s, e, 0);
  const total = Math.round(hours * rate);
  const hrsEl = document.getElementById('live-hours');
  const totEl = document.getElementById('live-total');
  if (hrsEl) hrsEl.textContent = `${hours.toFixed(1)}h`;
  if (totEl) totEl.textContent = formatMoney(total, appState.settings.currency);
}

function openShiftDialog(shift = null) {
  editingShiftId = shift?.id || null;
  const dialog = document.getElementById('shift-dialog');
  if (!dialog) return;
  document.getElementById('shift-dialog-title').textContent = shift ? 'Edit Shift' : 'Add Shift';
  document.getElementById('shift-delete-btn').style.display = shift ? 'inline-flex' : 'none';
  renderWorkplaceSelectOptions(shift?.workplace || appState.settings.defaultWorkplace);
  document.getElementById('shift-day').value = shift?.day || 'Mon';
  document.getElementById('shift-type').value = shift?.type || 'Morning';
  document.getElementById('shift-start').value = shift?.start || '08:00';
  document.getElementById('shift-end').value = shift?.end || '12:00';
  const defaultRate = shift?.rate ?? appState.settings.workplaceRates[document.getElementById('shift-workplace').value] ?? 0;
  document.getElementById('shift-rate').value = String(defaultRate);
  updateLivePreview();
  dialog.showModal();
}

function renderAllWeeksList() {
  const container = document.getElementById('all-weeks-list');
  if (!container) return;
  container.innerHTML = [...appState.weeks].reverse().map((w) => {
    const totals = getWeekTotals(w, appState.settings);
    const active = w.id === currentWeekId;
    return `<button type="button" data-pick-week="${escapeHtml(w.id)}" class="w-full p-3 rounded-lg border ${active ? 'border-light-primary dark:border-dark-primary bg-light-primary-container/35' : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/50'} flex items-center justify-between gap-3 text-left">
      <div class="min-w-0">
        <p class="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">${escapeHtml(w.name)}</p>
        <p class="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums truncate">${escapeHtml(getWeekDateRange(w))} · ${totals.shiftCount} shifts</p>
      </div>
      <span class="font-mono text-title-sm tabular-nums text-light-on-surface dark:text-dark-on-surface shrink-0">${escapeHtml(formatMoney(totals.salary, appState.settings.currency))}</span>
    </button>`;
  }).join('');
  container.querySelectorAll('[data-pick-week]').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentWeekId = btn.getAttribute('data-pick-week');
      setCurrentWeekId(currentWeekId);
      document.getElementById('all-weeks-dialog')?.close();
      render();
    });
  });
}

function render() {
  const week = currentWeek();
  if (!week) return;
  currentWeekId = week.id;
  const totals = getWeekTotals(week, appState.settings);
  document.getElementById('week-title').textContent = week.name;
  document.getElementById('week-range').textContent = getWeekDateRange(week);
  document.getElementById('kpi-income').textContent = formatMoney(totals.salary, appState.settings.currency);
  document.getElementById('kpi-hours').textContent = formatHoursLong(totals.hours);
  document.getElementById('kpi-avg').textContent = `${totals.avgHours.toFixed(1)}h avg/shift`;
  document.getElementById('kpi-shifts').textContent = `${totals.shiftCount} shifts`;
  const jumpBtn = document.getElementById('jump-current-btn');
  if (jumpBtn) jumpBtn.hidden = week.id === appState.weeks[appState.weeks.length - 1]?.id;
  renderWeekPills();
  renderShiftsList(week);
}

window.selectWeek = (idx) => {
  const w = appState.weeks[idx];
  if (!w) return;
  currentWeekId = w.id;
  setCurrentWeekId(w.id);
  render();
};

window.selectWeekById = (id) => {
  currentWeekId = id;
  setCurrentWeekId(id);
  render();
};

window.openAllWeeksModal = () => {
  renderAllWeeksList();
  document.getElementById('all-weeks-dialog')?.showModal();
};

window.closeAllWeeksModal = () => {
  document.getElementById('all-weeks-dialog')?.close();
};

window.openShiftModal = () => openShiftDialog(null);
window.closeShiftModal = () => document.getElementById('shift-dialog')?.close();
window.autoFillRate = () => {
  const sel = document.getElementById('shift-workplace');
  const rate = sel?.options[sel.selectedIndex]?.getAttribute('data-rate');
  if (rate !== null && rate !== undefined) document.getElementById('shift-rate').value = rate;
  updateLivePreview();
};
window.updateLivePreview = updateLivePreview;
window.showToast = showToast;
window.hideToast = () => {
  document.getElementById('toast-banner').hidden = true;
};

window.saveShiftModal = (e) => {
  e.preventDefault();
  const week = currentWeek();
  if (!week) return;
  const start = parseSmartTime(document.getElementById('shift-start').value) || '08:00';
  const end = parseSmartTime(document.getElementById('shift-end').value) || '12:00';
  const { hours } = calculateHoursDiff(start, end, 0);
  const workplace = document.getElementById('shift-workplace').value || 'General';
  const shift = {
    id: editingShiftId || createId('shift'),
    day: document.getElementById('shift-day').value || 'Mon',
    type: document.getElementById('shift-type').value || detectShiftType(start),
    workplace,
    start,
    end,
    breakMinutes: 0,
    hours,
    rate: Math.max(0, Number(document.getElementById('shift-rate').value) || 0),
    otRate: 1,
    allowance: 0,
    deduction: 0,
    note: ''
  };
  const nextShifts = editingShiftId
    ? week.shifts.map((s) => (s.id === editingShiftId ? shift : s))
    : [...week.shifts, shift];
  week.shifts = sortShifts(nextShifts);
  persist();
  document.getElementById('shift-dialog')?.close();
  render();
  showToast(editingShiftId ? 'Đã cập nhật ca' : 'Đã thêm ca mới');
};

window.deleteShiftModal = () => {
  if (!editingShiftId) return;
  const week = currentWeek();
  if (!week) return;
  const snapshot = [...week.shifts];
  week.shifts = week.shifts.filter((s) => s.id !== editingShiftId);
  persist();
  document.getElementById('shift-dialog')?.close();
  render();
  showToast('Đã xóa ca', 'Hoàn tác', () => {
    week.shifts = snapshot;
    persist();
    render();
  });
};

window.createNewWeek = () => {
  const last = appState.weeks[appState.weeks.length - 1];
  const nextStart = addDaysIso(last.startDate, 7);
  const w = { id: createId('week'), name: `Week ${appState.weeks.length + 1}`, startDate: nextStart, shifts: [] };
  appState.weeks.push(w);
  currentWeekId = w.id;
  setCurrentWeekId(w.id);
  persist();
  render();
  showToast(`Đã tạo ${w.name}`);
};

const origThemeBtn = document.getElementById('theme-toggle-btn');
if (origThemeBtn) {
  origThemeBtn.addEventListener('click', toggleTheme);
}

const navButtons = document.querySelectorAll('nav[aria-label="Primary actions"] button');
if (navButtons[0]) {
  navButtons[0].onclick = () => {
    const idx = appState.weeks.findIndex((w) => w.id === currentWeekId);
    if (idx > 0) window.selectWeek(idx - 1);
  };
}
if (navButtons[4]) {
  navButtons[4].onclick = () => {
    const idx = appState.weeks.findIndex((w) => w.id === currentWeekId);
    if (idx >= 0 && idx < appState.weeks.length - 1) window.selectWeek(idx + 1);
  };
}

applySavedTheme();
render();

const user = getSessionUser();
if (user?.id) {
  void pullCloudState(user).then((cloud) => {
    if (cloud) {
      appState = cloud;
      currentWeekId = getCurrentWeekId(appState);
      render();
    }
  });
}

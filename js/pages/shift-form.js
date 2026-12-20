import {
  applySavedTheme,
  calculateHoursDiff,
  createId,
  DAY_CODES,
  detectShiftType,
  escapeHtml,
  formatMoney,
  getCurrentWeekId,
  getSessionUser,
  loadState,
  parseSmartTime,
  saveState,
  sortShifts,
  toggleTheme
} from '../core.js';
import { pushCloudState } from '../supabase.js';

let appState = loadState();
let selectedDay = 'Mon';
let selectedType = 'Morning';

function showToast(msg) {
  const banner = document.getElementById('toast-banner');
  const el = document.getElementById('toast-message');
  if (!banner || !el) return;
  el.textContent = msg;
  banner.hidden = false;
  setTimeout(() => { banner.hidden = true; }, 2600);
}

function hydrateWorkplaces() {
  const sel = document.getElementById('entry-workplace');
  if (!sel) return;
  const list = appState.settings.workplaces.length > 0 ? appState.settings.workplaces : ['General'];
  sel.innerHTML = list.map((wp) => {
    const rate = appState.settings.workplaceRates[wp] || 0;
    return `<option value="${escapeHtml(wp)}" data-rate="${rate}">${escapeHtml(wp)}</option>`;
  }).join('');
  sel.value = appState.settings.defaultWorkplace && list.includes(appState.settings.defaultWorkplace)
    ? appState.settings.defaultWorkplace
    : list[0];
  const rateInput = document.getElementById('entry-rate');
  if (rateInput) rateInput.value = String(appState.settings.workplaceRates[sel.value] || 0);
}

function updatePreview() {
  const start = parseSmartTime(document.getElementById('entry-start')?.value || '08:00') || '08:00';
  const end = parseSmartTime(document.getElementById('entry-end')?.value || '12:00') || '12:00';
  const rate = Number(document.getElementById('entry-rate')?.value) || 0;
  const allowance = Number(document.getElementById('entry-allowance')?.value) || 0;
  const deduction = Number(document.getElementById('entry-deduction')?.value) || 0;
  const { hours, overnight } = calculateHoursDiff(start, end, 0);
  const badge = document.getElementById('overnight-badge');
  if (badge) badge.hidden = !overnight;
  const total = Math.max(0, Math.round(hours * rate + allowance - deduction));
  const durEl = document.getElementById('preview-duration');
  const totEl = document.getElementById('preview-total');
  if (durEl) durEl.textContent = `${hours.toFixed(1)}h`;
  if (totEl) totEl.textContent = formatMoney(total, appState.settings.currency);
}

window.selectDay = (index) => {
  selectedDay = DAY_CODES[index] || 'Mon';
  document.querySelectorAll('.day-pill').forEach((btn, idx) => {
    const active = idx === index;
    btn.classList.toggle('bg-light-primary', active);
    btn.classList.toggle('dark:bg-dark-primary', active);
    btn.classList.toggle('text-light-on-primary', active);
    btn.classList.toggle('dark:text-dark-on-primary', active);
  });
};

window.selectShiftType = (type) => {
  selectedType = type;
};

const themeBtn = document.getElementById('theme-toggle-btn');
if (themeBtn) themeBtn.addEventListener('click', toggleTheme);

const wpSel = document.getElementById('entry-workplace');
if (wpSel) {
  wpSel.addEventListener('change', () => {
    const rate = appState.settings.workplaceRates[wpSel.value] || 0;
    const rateInput = document.getElementById('entry-rate');
    if (rateInput) rateInput.value = String(rate);
    updatePreview();
  });
}

['entry-rate', 'entry-start', 'entry-end', 'entry-allowance', 'entry-deduction'].forEach((id) => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('input', updatePreview);
});

const extrasBtn = document.getElementById('extras-toggle');
const extrasBody = document.getElementById('extras-body');
const extrasChevron = document.getElementById('extras-chevron');
if (extrasBtn && extrasBody) {
  extrasBtn.addEventListener('click', () => {
    extrasBody.hidden = !extrasBody.hidden;
    if (extrasChevron) extrasChevron.style.transform = extrasBody.hidden ? '' : 'rotate(180deg)';
  });
}

const form = document.getElementById('income-entry-form');
if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const weekId = getCurrentWeekId(appState);
    const week = appState.weeks.find((w) => w.id === weekId) || appState.weeks[0];
    const start = parseSmartTime(document.getElementById('entry-start')?.value || '08:00') || '08:00';
    const end = parseSmartTime(document.getElementById('entry-end')?.value || '12:00') || '12:00';
    const { hours } = calculateHoursDiff(start, end, 0);
    const workplace = document.getElementById('entry-workplace')?.value || 'General';
    const shift = {
      id: createId('shift'),
      day: selectedDay,
      type: selectedType || detectShiftType(start),
      workplace,
      start,
      end,
      breakMinutes: 0,
      hours,
      rate: Math.max(0, Number(document.getElementById('entry-rate')?.value) || 0),
      otRate: 1,
      allowance: Math.max(0, Number(document.getElementById('entry-allowance')?.value) || 0),
      deduction: Math.max(0, Number(document.getElementById('entry-deduction')?.value) || 0),
      note: String(document.getElementById('entry-note')?.value || '').trim().slice(0, 240)
    };
    week.shifts = sortShifts([...week.shifts, shift]);
    appState = saveState(appState);
    const user = getSessionUser();
    if (user?.id) await pushCloudState(appState, user);
    showToast('Đã lưu ca làm');
    setTimeout(() => {
      window.location.href = '../index.html';
    }, 350);
  });
}

applySavedTheme();
hydrateWorkplaces();
updatePreview();

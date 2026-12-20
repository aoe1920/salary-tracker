import {
  applySavedTheme,
  DAY_LABELS,
  escapeHtml,
  formatMoney,
  getCurrentWeekId,
  getShiftEarnings,
  getWeekDateRange,
  getWeekTotals,
  loadState,
  toggleTheme
} from '../core.js';

let appState = loadState();
let hideMoney = false;
let compact = false;

function currentWeek() {
  const id = getCurrentWeekId(appState);
  return appState.weeks.find((w) => w.id === id) || appState.weeks[appState.weeks.length - 1];
}

function renderSlip() {
  const week = currentWeek();
  const card = document.getElementById('pay-slip-card');
  const section = document.getElementById('slip-shifts-section');
  if (!card || !section || !week) return;
  const totals = getWeekTotals(week, appState.settings);
  const lang = appState.settings.language || 'vi';
  const cur = appState.settings.currency;

  const heading = card.querySelector('h2');
  if (heading) heading.textContent = week.name;
  const sub = card.querySelector('[data-slip-range]');
  if (sub) sub.textContent = getWeekDateRange(week);

  const moneyText = (amt) => (hideMoney ? '•••••' : formatMoney(amt, cur));

  if (week.shifts.length === 0) {
    section.innerHTML = '<p class="py-6 text-center text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Chưa có ca làm trong tuần này</p>';
    return;
  }

  section.innerHTML = `
    <div class="flex flex-col gap-2">
      ${week.shifts.map((s) => `
        <div class="flex items-center justify-between gap-2 py-2 border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50">
          <div class="min-w-0">
            <p class="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">${escapeHtml(s.workplace)}</p>
            ${compact ? '' : `<p class="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">${escapeHtml(DAY_LABELS[lang]?.[s.day] || s.day)} · ${escapeHtml(s.start)} – ${escapeHtml(s.end)}</p>`}
          </div>
          <div class="text-right font-mono tabular-nums shrink-0">
            <p class="text-mono-sm font-semibold text-light-on-surface dark:text-dark-on-surface">${escapeHtml(moneyText(getShiftEarnings(s, appState.settings)))}</p>
            <p class="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">${Number(s.hours).toFixed(1)}h</p>
          </div>
        </div>
      `).join('')}
      <div class="flex items-center justify-between pt-3 font-mono tabular-nums">
        <span class="text-body-sm font-semibold text-light-on-surface dark:text-dark-on-surface">${totals.shiftCount} shifts · ${totals.hours.toFixed(1)}h</span>
        <span class="text-headline-md font-bold text-light-primary dark:text-dark-primary">${escapeHtml(moneyText(totals.salary))}</span>
      </div>
    </div>`;
}

const privacyBtn = document.getElementById('privacy-toggle-btn');
if (privacyBtn) {
  privacyBtn.addEventListener('click', () => {
    hideMoney = !hideMoney;
    const icon = document.getElementById('privacy-icon');
    const lbl = document.getElementById('privacy-label');
    if (icon) icon.textContent = hideMoney ? 'visibility_off' : 'visibility';
    if (lbl) lbl.textContent = hideMoney ? 'Hidden' : 'Visible';
    renderSlip();
  });
}

const detailedBtn = document.getElementById('mode-detailed-btn');
const compactBtn = document.getElementById('mode-compact-btn');
if (detailedBtn) detailedBtn.addEventListener('click', () => { compact = false; renderSlip(); });
if (compactBtn) compactBtn.addEventListener('click', () => { compact = true; renderSlip(); });

const themeBtn = document.getElementById('theme-toggle-btn');
if (themeBtn) themeBtn.addEventListener('click', toggleTheme);

applySavedTheme();
renderSlip();

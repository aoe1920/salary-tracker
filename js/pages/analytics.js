import {
  applySavedTheme,
  downloadTextFile,
  escapeHtml,
  exportAllCsv,
  formatMoney,
  formatShortMoney,
  getMonthlySeries,
  getWeekDateRange,
  getWeekTotals,
  getWorkplaceBreakdown,
  getWorkplaceColor,
  loadState,
  normalizeState,
  saveState,
  setCurrentWeekId,
  toggleTheme
} from '../core.js';

let appState = loadState();
let rangeMonths = 6;

function renderMonthly() {
  const series = getMonthlySeries(appState).slice(-rangeMonths);
  const barsEl = document.getElementById('monthly-chart-bars');
  const maxVal = Math.max(1, ...series.map((m) => m.salary));

  if (series.length === 0) {
    if (barsEl) {
      barsEl.innerHTML = '<div class="w-full py-10 text-center text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Chưa có dữ liệu ca làm</div>';
    }
    const emptyMap = {
      'selected-month-label': '--',
      'selected-month-delta': '0%',
      'selected-month-income': formatMoney(0, appState.settings.currency),
      'selected-month-rate': formatMoney(0, appState.settings.currency) + '/h',
      'selected-month-hours': '0.0h',
      'selected-month-shifts': '0'
    };
    Object.entries(emptyMap).forEach(([id, txt]) => {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    });
    return;
  }

  const latest = series[series.length - 1];
  const avgRate = latest.hours > 0 ? Math.round(latest.salary / latest.hours) : 0;
  document.getElementById('selected-month-label').textContent = latest.label;
  document.getElementById('selected-month-delta').textContent = `${latest.shifts} shifts`;
  document.getElementById('selected-month-income').textContent = formatMoney(latest.salary, appState.settings.currency);
  document.getElementById('selected-month-rate').textContent = `${formatMoney(avgRate, appState.settings.currency)}/h`;
  document.getElementById('selected-month-hours').textContent = `${latest.hours.toFixed(1)}h`;
  document.getElementById('selected-month-shifts').textContent = String(latest.shifts);

  if (barsEl) {
    barsEl.innerHTML = series.map((m) => {
      const pct = Math.max(12, Math.round((m.salary / maxVal) * 100));
      return `<div class="flex-1 min-w-[36px] flex flex-col items-center justify-end gap-1.5 h-full">
        <span class="font-mono text-[10px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">${escapeHtml(formatShortMoney(m.salary, appState.settings.currency))}</span>
        <div class="w-full max-w-[30px] rounded-t-sm bg-light-primary dark:bg-dark-primary transition-all" style="height:${pct}%"></div>
        <span class="font-mono text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">${escapeHtml(m.label)}</span>
      </div>`;
    }).join('');
  }
}

function renderOverview() {
  const panel = document.getElementById('panel-overview');
  if (!panel) return;
  const wpList = getWorkplaceBreakdown(appState.weeks, appState.settings);
  if (wpList.length === 0) {
    panel.innerHTML = '<div class="p-8 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-center text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Chưa có dữ liệu nơi làm việc</div>';
    return;
  }
  panel.innerHTML = `<div class="p-4 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-3">
    ${wpList.map((wp) => {
      const color = getWorkplaceColor(wp.workplace, appState.settings);
      return `<div class="flex flex-col gap-1.5">
        <div class="flex items-center justify-between gap-2 text-body-sm">
          <span class="inline-flex items-center gap-2 font-medium text-light-on-surface dark:text-dark-on-surface">
            <span class="w-2 h-2 rounded-full ${color.dot}"></span>${escapeHtml(wp.workplace)}
          </span>
          <span class="font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">${escapeHtml(formatMoney(wp.salary, appState.settings.currency))} (${wp.share}%)</span>
        </div>
        <div class="h-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container overflow-hidden">
          <div class="h-full rounded-full" style="width:${Math.max(4, wp.share)}%;background:${color.hex}"></div>
        </div>
      </div>`;
    }).join('')}
  </div>`;
}

function renderHistory() {
  const panel = document.getElementById('panel-history');
  if (!panel) return;
  panel.innerHTML = [...appState.weeks].reverse().map((w) => {
    const t = getWeekTotals(w, appState.settings);
    return `<button type="button" data-open-week="${escapeHtml(w.id)}" class="w-full p-3.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex items-center justify-between gap-3 text-left">
      <div>
        <p class="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">${escapeHtml(w.name)}</p>
        <p class="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">${escapeHtml(getWeekDateRange(w))} · ${t.shiftCount} shifts · ${t.hours.toFixed(1)}h</p>
      </div>
      <span class="font-mono text-title-sm tabular-nums text-light-primary dark:text-dark-primary">${escapeHtml(formatMoney(t.salary, appState.settings.currency))}</span>
    </button>`;
  }).join('');
  panel.querySelectorAll('[data-open-week]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setCurrentWeekId(btn.getAttribute('data-open-week'));
      window.location.href = '../index.html';
    });
  });
}

window.setRange = (months) => {
  rangeMonths = months;
  renderMonthly();
};

window.exportCsvData = () => {
  downloadTextFile('SalaryTracker_Export.csv', exportAllCsv(appState), 'text/csv;charset=utf-8;');
};

window.exportJsonData = () => {
  downloadTextFile('SalaryTracker_Backup.json', JSON.stringify({ version: '3.0', ...appState }, null, 2), 'application/json');
};

window.importJsonData = async (file) => {
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    appState = saveState(normalizeState(parsed));
    renderMonthly();
    renderOverview();
    renderHistory();
  } catch {
    return;
  }
};

const themeBtn = document.getElementById('theme-toggle-btn');
if (themeBtn) themeBtn.addEventListener('click', toggleTheme);

applySavedTheme();
renderMonthly();
renderOverview();
renderHistory();

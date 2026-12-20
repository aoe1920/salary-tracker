import {
  applySavedTheme,
  escapeHtml,
  formatMoney,
  formatRate,
  getMonthlySeries,
  getSessionUser,
  getWeekTotals,
  getWorkplaceColor,
  loadState,
  saveLanguage,
  saveState,
  setSessionUser,
  toggleTheme
} from '../core.js';
import { deleteOwnAccount, pushCloudState, signOutUser } from '../supabase.js';

let appState = loadState();
let user = getSessionUser();

function showToast(msg) {
  const banner = document.getElementById('toast-banner');
  const el = document.getElementById('toast-message');
  if (!banner || !el) return;
  el.textContent = msg;
  banner.hidden = false;
  setTimeout(() => { banner.hidden = true; }, 2600);
}

function persist() {
  appState = saveState(appState, user?.id);
  if (user?.id) void pushCloudState(appState, user);
}

function renderProfile() {
  const nameEl = document.getElementById('username-text');
  const avatarIcon = document.getElementById('profile-avatar-icon');
  const googleStatus = document.getElementById('google-status-text');
  const googleBtn = document.getElementById('google-link-btn');

  if (nameEl) nameEl.textContent = user ? `@${user.username}` : 'Guest';
  if (avatarIcon) avatarIcon.textContent = appState.settings.avatar || 'face';
  if (googleStatus) {
    googleStatus.textContent = user
      ? (user.isGoogleLinked ? 'Google linked' : user.email)
      : 'Chế độ khách (lưu cục bộ)';
  }
  if (googleBtn) {
    googleBtn.textContent = user ? 'Sign out' : 'Sign in';
    googleBtn.onclick = async () => {
      if (user) {
        await signOutUser();
        user = null;
        appState = loadState(null);
        renderProfile();
        showToast('Đã đăng xuất');
      } else {
        window.location.href = './auth.html';
      }
    };
  }

  const series = getMonthlySeries(appState);
  const currentMonthEarned = series[series.length - 1]?.salary || 0;
  const currentWeek = appState.weeks[appState.weeks.length - 1];
  const currentWeekEarned = getWeekTotals(currentWeek, appState.settings).salary;
  const goalAmt = Number(appState.settings.goalAmount) || 0;
  const earned = appState.settings.goalPeriod === 'weekly' ? currentWeekEarned : currentMonthEarned;
  const pct = goalAmt > 0 ? Math.min(100, Math.round((earned / goalAmt) * 100)) : 0;

  const setTxt = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.textContent = v;
  };
  setTxt('goal-period-sub', appState.settings.goalPeriod === 'weekly' ? 'Weekly target' : 'Monthly target');
  setTxt('goal-amounts-label', `${formatMoney(earned, appState.settings.currency)} / ${goalAmt > 0 ? formatMoney(goalAmt, appState.settings.currency) : '--'}`);
  setTxt('goal-percent-badge', `${pct}%`);
  setTxt('goal-remaining-label', goalAmt > 0 ? `Remaining: ${formatMoney(Math.max(0, goalAmt - earned), appState.settings.currency)}` : 'Chưa đặt mục tiêu');
  setTxt('goal-status-label', goalAmt > 0 && earned >= goalAmt ? 'Reached' : 'In progress');
  const fill = document.getElementById('goal-progress-fill');
  if (fill) fill.style.width = `${pct}%`;

  renderWorkplaces();
}

function renderWorkplaces() {
  const listEl = document.getElementById('workplaces-list');
  if (!listEl) return;
  const list = appState.settings.workplaces;
  if (list.length === 0) {
    listEl.innerHTML = '<p class="py-4 text-center text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Chưa có nơi làm việc nào</p>';
    return;
  }

  listEl.innerHTML = list.map((wp) => {
    const color = getWorkplaceColor(wp, appState.settings);
    const rate = appState.settings.workplaceRates[wp] || 0;
    const isDef = appState.settings.defaultWorkplace === wp;
    return `<div class="p-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 flex items-center justify-between gap-2">
      <div class="flex items-center gap-2 min-w-0">
        <span class="w-2.5 h-2.5 rounded-full ${color.dot} shrink-0"></span>
        <span class="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">${escapeHtml(wp)}</span>
        ${isDef ? '<span class="px-2 py-0.5 rounded-full bg-light-primary-container text-light-on-primary-container font-mono text-[10px]">Default</span>' : ''}
      </div>
      <div class="flex items-center gap-1.5 shrink-0">
        <span class="font-mono text-mono-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">${escapeHtml(formatRate(rate, appState.settings.currency))}</span>
        ${!isDef ? `<button type="button" data-default-wp="${escapeHtml(wp)}" class="w-8 h-8 rounded-full inline-flex items-center justify-center hover:bg-light-surface-container" aria-label="Set default"><span class="material-symbols-outlined text-[16px]">star</span></button>` : ''}
        <button type="button" data-del-wp="${escapeHtml(wp)}" class="w-8 h-8 rounded-full inline-flex items-center justify-center text-light-error hover:bg-light-error-container/50" aria-label="Delete workplace"><span class="material-symbols-outlined text-[16px]">delete</span></button>
      </div>
    </div>`;
  }).join('');

  listEl.querySelectorAll('[data-default-wp]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.settings.defaultWorkplace = btn.getAttribute('data-default-wp');
      persist();
      renderWorkplaces();
    });
  });

  listEl.querySelectorAll('[data-del-wp]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-del-wp');
      appState.settings.workplaces = appState.settings.workplaces.filter((w) => w !== target);
      delete appState.settings.workplaceRates[target];
      if (appState.settings.defaultWorkplace === target) {
        appState.settings.defaultWorkplace = appState.settings.workplaces[0] || '';
      }
      persist();
      renderWorkplaces();
    });
  });
}

window.saveWorkplaceModal = (e) => {
  if (e?.preventDefault) e.preventDefault();
  const name = String(document.getElementById('modal-wp-name')?.value || '').trim();
  const rate = Math.max(0, Number(document.getElementById('modal-wp-rate')?.value) || 0);
  if (!name) return;
  if (!appState.settings.workplaces.includes(name)) {
    appState.settings.workplaces.push(name);
  }
  appState.settings.workplaceRates[name] = rate;
  if (!appState.settings.defaultWorkplace) appState.settings.defaultWorkplace = name;
  persist();
  document.getElementById('workplace-dialog')?.close();
  renderWorkplaces();
  showToast('Đã lưu nơi làm việc');
};

window.saveGoalModal = (e) => {
  if (e?.preventDefault) e.preventDefault();
  const period = document.getElementById('modal-goal-period')?.value === 'weekly' ? 'weekly' : 'monthly';
  const amount = Math.max(0, Number(document.getElementById('modal-goal-amount')?.value) || 0);
  appState.settings.goalPeriod = period;
  appState.settings.goalAmount = amount;
  persist();
  document.getElementById('goal-dialog')?.close();
  renderProfile();
  showToast('Đã cập nhật mục tiêu');
};

window.saveUsername = () => {
  if (!user) return;
  const clean = String(document.getElementById('username-input')?.value || '').trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 24);
  if (!clean) return;
  user = { ...user, username: clean };
  setSessionUser(user);
  persist();
  renderProfile();
  showToast(`@${clean}`);
};

window.setAppLanguage = (lang) => {
  if (!['en', 'vi', 'ja'].includes(lang)) return;
  appState.settings.language = lang;
  saveLanguage(lang);
  persist();
  showToast(lang.toUpperCase());
};

window.setAppCurrency = (currency) => {
  if (!['VND', 'USD', 'JPY'].includes(currency)) return;
  appState.settings.currency = currency;
  persist();
  renderProfile();
};

window.confirmDeleteAccount = async () => {
  try {
    await deleteOwnAccount();
    user = null;
    appState = loadState(null);
    document.getElementById('delete-account-dialog')?.close();
    renderProfile();
    showToast('Đã xóa tài khoản');
  } catch (err) {
    showToast(err.message || 'Lỗi xóa tài khoản');
  }
};

const themeBtn = document.getElementById('theme-toggle-btn');
if (themeBtn) themeBtn.addEventListener('click', toggleTheme);

applySavedTheme();
renderProfile();

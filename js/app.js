import { state, getCurrentWeek, getLatestWeek, selectLatestWeek, hasWorkplaces, getDefaultWorkplace, getWorkplaceColor, normalizeWorkplacesAndRates } from './state.js';
import { fmtNumber, fmtCurrency, fmtHours, getShiftRate, getShiftEarnings, calculateWeekTotalSalary, hoursToColonFormat, hoursToHourMinutes, getVietnameseDayOfWeek, getMondayDate, getShiftDateObj, getShiftDateShort, getShiftDateFull, getWeekDateRangeDisplay, ensureWeekStartDate, getDayClass, formatShiftType, detectShiftType, parseSmartTime, parseSmartDate, escapeHtml, calculateSmartShiftDefaults, sortShiftsChronologically } from './calculator.js';
import { t, getLocalizedWeekName, getLocalizedShiftType, getLocalizedDayName } from './i18n.js';
import { applyTheme, toggleTheme } from './theme.js';
import { supabaseClient, loadState, saveWeeks, syncWithSupabase, saveSettings, initAuth, restoreCachedUserSync, restoreCachedStateSync, updateHeaderAuthUI, updateSyncStatusUI, syncPendingToCloud, handleLoginSubmit, handleRegisterSubmit, handleLogout, handleDeleteAccount, handleGoogleSignIn, handleForgotPasswordSubmit, handleResetPasswordSubmit, handleLinkGoogleAccount, handleChangePasswordSubmit, setupRealtimeSync, setupAutoSync, setSupabaseAppRenderer } from './services/supabase.js';
import { triggerHaptic, initGlobalHaptics } from './ui/haptic.js';
import { showToast, showToastWithAction } from './ui/toast.js';
import { setupCustomSelect, syncCustomSelect, closeAllCustomSelects } from './ui/select.js';
import { drawDashboardWeekChart, setAllWeeksModalOpener, renderAnalyticsDashboard, analyticsState, initTimelineInteractions } from './ui/chart.js';
import { renderSlipCanvas, openShareSlipModal, downloadSlipImage, copySlipImageToClipboard } from './ui/canvas-slip.js';
import { exportCurrentWeekCSV, exportAllWeeksCSV, backupJSON, restoreJSON, setExportAppRenderer } from './ui/export.js';
import { showConfirmDialog, showAlertDialog, initDialogHandlers } from './ui/dialog.js';
import { closeModal, openLegalModal, openAddShiftModal, openEditShiftModal, updateModalComputedPreview, saveShiftFromModal, deleteShift, undoLastDeleteShift, createNewWeek, openEditWeekModal, saveWeekMeta, deleteCurrentWeek, undoLastDeleteWeek, navigateWeek, renderMonthlyReport, switchSummaryTab, openAllWeeksModal, openAuthModal, switchAuthTab, clearAuthErrors, openUserProfileModal, collapsePasswordSection, collapseAvatarPicker, setupPasswordToggles, setModalAppRenderer, openResetPasswordModal, initSlimeSegmentedBars, syncSlimeGlider, parseWpRate, formatWpRateDisplay, syncShiftRateInput, bindNumericFormatInput, setShiftExtrasExpanded } from './ui/modals.js';

const updateWheelIndicator = () => {};

function renderApp() {
  normalizeWorkplacesAndRates();
  renderDateDisplay();
  renderWeekPills();
  renderWeekDetails();
  renderShiftsList();
  updateHeaderAuthUI();

  const canAct = hasWorkplaces();
  const btnNewWeek = document.getElementById('btnNewWeek');
  if (btnNewWeek) {
    btnNewWeek.classList.toggle('disabled-state', !canAct);
    btnNewWeek.title = canAct ? t('btn_add_week', 'Tạo tuần mới') : t('warn_no_workplace_action', 'Cần thêm nơi làm việc để tiếp tục');
  }
  const dockAddShift = document.getElementById('dockAddShift');
  if (dockAddShift) {
    dockAddShift.classList.toggle('disabled-state', !canAct);
    dockAddShift.title = canAct ? t('dock_add', 'Thêm ca làm việc mới') : t('warn_no_workplace_action', 'Cần thêm nơi làm việc để tiếp tục');
  }
}

setSupabaseAppRenderer(renderApp);
setModalAppRenderer(renderApp);
setExportAppRenderer(renderApp);
setAllWeeksModalOpener(openAllWeeksModal);

const renderDateDisplay = () => {
  const now = new Date();
  const daysVi = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const dayName = daysVi[now.getDay()];
  const dateStr = `${now.getDate()}/${now.getMonth() + 1}/${now.getFullYear()}`;

  const headerDateEl = document.getElementById('currentDateDisplay');
  if (headerDateEl) headerDateEl.textContent = `${dayName}, ${dateStr}`;
};

const goToAdjacentWeek = (direction) => {
  if (!state.weeks || !state.weeks.length) return false;
  const currentIndex = state.weeks.findIndex(w => w.id === state.currentWeekId);
  if (currentIndex === -1) return false;
  const targetIndex = currentIndex + direction;
  if (targetIndex >= 0 && targetIndex < state.weeks.length) {
    triggerHaptic('light');
    const targetWeek = state.weeks[targetIndex];
    state.currentWeekId = targetWeek.id;
    localStorage.setItem('salary_tracker_current_week', targetWeek.id);
    const container = document.getElementById('weekPillsList');
    if (container) {
      container.querySelectorAll('.week-wheel-item').forEach(it => {
        it.classList.toggle('active', it.getAttribute('data-week-id') === targetWeek.id);
      });
    }
    renderWeekDetails();
    renderShiftsList();
    scrollWheelToActive('smooth');
    updateWeekNavButtons();
    return true;
  }
  return false;
};

const updateWeekNavButtons = () => {
  const btnPrev = document.getElementById('btnPrevWeek');
  const btnNext = document.getElementById('btnNextWeek');
  const dockPrev = document.getElementById('dockPrevWeek');
  const dockNext = document.getElementById('dockNextWeek');

  if (!state.weeks || !state.weeks.length) {
    [btnPrev, btnNext, dockPrev, dockNext].forEach(btn => {
      if (btn) {
        btn.disabled = true;
        btn.classList.add('is-disabled');
        btn.setAttribute('aria-disabled', 'true');
      }
    });
    return;
  }
  const currentIndex = state.weeks.findIndex(w => w.id === state.currentWeekId);
  const isFirst = currentIndex <= 0;
  const isLast = currentIndex >= state.weeks.length - 1;

  [btnPrev, dockPrev].forEach(btn => {
    if (btn) {
      btn.disabled = isFirst;
      btn.classList.toggle('is-disabled', isFirst);
      btn.setAttribute('aria-disabled', isFirst ? 'true' : 'false');
    }
  });

  [btnNext, dockNext].forEach(btn => {
    if (btn) {
      btn.disabled = isLast;
      btn.classList.toggle('is-disabled', isLast);
      btn.setAttribute('aria-disabled', isLast ? 'true' : 'false');
    }
  });
};

let isProgrammaticWheelScroll = false;
let programmaticScrollTimer = null;
let isUserInteractingWithWheel = false;
let wheelScrollEndTimer = null;
let wheelHasDragged = false;
let wheelPointerStartX = 0;
let isWheelPointerDown = false;
let wheelScrollStartX = 0;

const getClosestWheelItem = (container) => {
  if (!container) return null;
  const trackCenter = container.scrollLeft + (container.clientWidth / 2);
  let closestItem = null;
  let minDiff = Infinity;
  const items = container.querySelectorAll('.week-wheel-item');
  items.forEach(item => {
    const itemCenter = item.offsetLeft + (item.offsetWidth / 2);
    const diff = Math.abs(itemCenter - trackCenter);
    if (diff < minDiff) {
      minDiff = diff;
      closestItem = item;
    }
  });
  return closestItem;
};

const updateWheelSidePadding = (container) => {
  if (!container) return;
  const containerWidth = container.clientWidth;
  if (!containerWidth) return;
  const sidePad = Math.max(10, Math.round(containerWidth / 2 - 50));
  const sidePadStr = `${sidePad}px`;
  if (container.style.paddingLeft !== sidePadStr) {
    container.style.paddingLeft = sidePadStr;
    container.style.paddingRight = sidePadStr;
  }
};

const scrollWheelToActive = (behavior = 'smooth') => {
  const container = document.getElementById('weekPillsList');
  if (!container) return;
  const activeItem = container.querySelector(`.week-wheel-item[data-week-id="${state.currentWeekId}"]`);
  if (!activeItem) return;

  updateWheelSidePadding(container);

  const containerCenter = container.clientWidth / 2;
  const itemCenter = activeItem.offsetLeft + (activeItem.offsetWidth / 2);
  const targetLeft = Math.max(0, Math.round(itemCenter - containerCenter));

  if (behavior === 'smooth' && Math.abs(container.scrollLeft - targetLeft) < 3) {
    updateWeekNavButtons();
    return;
  }

  isProgrammaticWheelScroll = true;
  container.classList.add('is-programmatic-scroll');
  clearTimeout(programmaticScrollTimer);

  if (behavior === 'auto') {
    container.scrollLeft = targetLeft;
  } else {
    container.scrollTo({ left: targetLeft, behavior });
  }
  updateWeekNavButtons();

  programmaticScrollTimer = setTimeout(() => {
    isProgrammaticWheelScroll = false;
    container.classList.remove('is-programmatic-scroll');
  }, behavior === 'smooth' ? 380 : 60);
};

const settleWheelSelection = () => {
  if (isProgrammaticWheelScroll || isWheelPointerDown) return;
  const container = document.getElementById('weekPillsList');
  if (!container || !state.weeks || !state.weeks.length) return;

  isUserInteractingWithWheel = false;

  const closestItem = getClosestWheelItem(container);
  if (!closestItem) return;

  const targetWeekId = closestItem.getAttribute('data-week-id');
  if (targetWeekId && targetWeekId !== state.currentWeekId) {
    triggerHaptic('light');
    state.currentWeekId = targetWeekId;
    localStorage.setItem('salary_tracker_current_week', targetWeekId);
    container.querySelectorAll('.week-wheel-item').forEach(it => {
      it.classList.toggle('active', it.getAttribute('data-week-id') === targetWeekId);
    });
    renderWeekDetails();
    renderShiftsList();
    updateWeekNavButtons();
  }

  scrollWheelToActive('smooth');
};

const onWheelTrackScroll = () => {
  if (isProgrammaticWheelScroll) return;
  const container = document.getElementById('weekPillsList');
  if (!container || !state.weeks || !state.weeks.length) return;

  clearTimeout(wheelScrollEndTimer);
  wheelScrollEndTimer = setTimeout(() => {
    settleWheelSelection();
  }, 140);
};

let lastRenderedWeekIdsSig = '';
let lastSelectedWeekId = '';

const bindWeekPillsDelegation = (container) => {
  if (!container || container._weekDelegationBound) return;
  container._weekDelegationBound = true;
  container.addEventListener('click', (e) => {
    const item = e.target.closest('.week-wheel-item');
    if (!item || !container.contains(item)) return;
    e.preventDefault();
    if (wheelHasDragged) return;
    const weekId = item.getAttribute('data-week-id');
    if (!weekId) return;
    if (state.currentWeekId !== weekId) {
      triggerHaptic('light');
      state.currentWeekId = weekId;
      lastSelectedWeekId = weekId;
      localStorage.setItem('salary_tracker_current_week', weekId);
      container.querySelectorAll('.week-wheel-item').forEach(it => {
        it.classList.toggle('active', it.getAttribute('data-week-id') === weekId);
      });
      renderWeekDetails();
      renderShiftsList();
    }
    scrollWheelToActive('smooth');
    updateWeekNavButtons();
  });
};

const renderWeekPills = () => {
  clearTimeout(wheelScrollEndTimer);
  const container = document.getElementById('weekPillsList');
  if (!container) return;
  bindWeekPillsDelegation(container);

  const nextSig = state.weeks.map(w => w.id).join('|');
  const existingItems = container.querySelectorAll('.week-wheel-item');
  if (nextSig && nextSig === lastRenderedWeekIdsSig && existingItems.length === state.weeks.length) {
    state.weeks.forEach((week, idx) => {
      const item = existingItems[idx];
      item.classList.toggle('active', week.id === state.currentWeekId);
      const nameEl = item.querySelector('.wheel-item-name');
      const subEl = item.querySelector('.wheel-item-sub');
      const nextName = getLocalizedWeekName(week.name);
      const nextSub = fmtCurrency(calculateWeekTotalSalary(week));
      if (nameEl && nameEl.textContent !== nextName) nameEl.textContent = nextName;
      if (subEl && subEl.textContent !== nextSub) subEl.textContent = nextSub;
    });
    if (lastSelectedWeekId !== state.currentWeekId) {
      lastSelectedWeekId = state.currentWeekId;
      requestAnimationFrame(() => {
        scrollWheelToActive('auto');
      });
    }
    updateWeekNavButtons();
    return;
  }

  lastRenderedWeekIdsSig = nextSig;
  lastSelectedWeekId = state.currentWeekId;
  const frag = document.createDocumentFragment();

  state.weeks.forEach(week => {
    const item = document.createElement('div');
    item.className = `week-wheel-item ${week.id === state.currentWeekId ? 'active' : ''}`;
    item.setAttribute('data-week-id', week.id);

    const totalWage = calculateWeekTotalSalary(week);
    const nameSpan = document.createElement('span');
    nameSpan.className = 'wheel-item-name';
    nameSpan.textContent = getLocalizedWeekName(week.name);

    const subSpan = document.createElement('span');
    subSpan.className = 'wheel-item-sub font-mono';
    subSpan.textContent = fmtCurrency(totalWage);

    item.appendChild(nameSpan);
    item.appendChild(subSpan);
    frag.appendChild(item);
  });

  container.replaceChildren(frag);

  requestAnimationFrame(() => {
    scrollWheelToActive('auto');
  });
  updateWeekNavButtons();
};

let kpiAnimId = null;
let currentRenderedSalary = null;
let currentRenderedHours = null;

const animateKpiNumbers = (targetSalary, targetHours) => {
  const salaryEl = document.getElementById('kpiWeekSalary');
  const hoursEl = document.getElementById('kpiWeekHours');
  if (!salaryEl || !hoursEl) return;

  const prefersReduced = typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (currentRenderedSalary === null || prefersReduced) {
    currentRenderedSalary = targetSalary;
    currentRenderedHours = targetHours;
    salaryEl.textContent = fmtCurrency(targetSalary);
    hoursEl.textContent = fmtHours(targetHours);
    return;
  }

  if (kpiAnimId) {
    cancelAnimationFrame(kpiAnimId);
    kpiAnimId = null;
  }

  const startSalary = currentRenderedSalary;
  const startHours = currentRenderedHours;

  if (Math.abs(startSalary - targetSalary) < 1 && Math.abs(startHours - targetHours) < 0.001) {
    salaryEl.textContent = fmtCurrency(targetSalary);
    hoursEl.textContent = fmtHours(targetHours);
    return;
  }

  const duration = 250;
  const startTime = performance.now();

  const tick = (now) => {
    const elapsed = now - startTime;
    const progress = Math.min(1, Math.max(0, elapsed / duration));
    const ease = 1 - Math.pow(1 - progress, 3);

    const curSalary = Math.round(startSalary + (targetSalary - startSalary) * ease);
    const curHours = startHours + (targetHours - startHours) * ease;

    currentRenderedSalary = curSalary;
    currentRenderedHours = curHours;

    salaryEl.textContent = fmtCurrency(curSalary);
    hoursEl.textContent = fmtHours(curHours);

    if (progress < 1) {
      kpiAnimId = requestAnimationFrame(tick);
    } else {
      kpiAnimId = null;
      currentRenderedSalary = targetSalary;
      currentRenderedHours = targetHours;
      salaryEl.textContent = fmtCurrency(targetSalary);
      hoursEl.textContent = fmtHours(targetHours);
    }
  };

  kpiAnimId = requestAnimationFrame(tick);
};

const renderWeekDetails = () => {
  const week = getCurrentWeek();
  if (!week) return;

  const dateRange = getWeekDateRangeDisplay(week);
  const localizedName = getLocalizedWeekName(week.name);

  const titleEl = document.getElementById('currentWeekTitle');
  if (titleEl) {
    const yearMatch = (week.name || '').match(/20\d\d/) || (dateRange || '').match(/20\d\d/);
    const yearStr = yearMatch ? yearMatch[0] : new Date().getFullYear();
    const nameWithoutYear = localizedName.replace(/20\d\d/g, '').replace(/[()]/g, '').trim();
    titleEl.innerHTML = `<span class="period-bold">${escapeHtml(nameWithoutYear)}</span> <span class="hero-period-year">${escapeHtml(String(yearStr))}</span>`;
  }

  const dateRangeEl = document.getElementById('currentWeekDateRange');
  if (dateRangeEl) {
    dateRangeEl.textContent = dateRange ? `${dateRange}` : '';
  }

  const rateBadge = document.getElementById('currentWeekRateBadge');
  if (rateBadge) rateBadge.textContent = `${fmtNumber(getShiftRate())} đ/h`;

  const totalHours = week.shifts.reduce((acc, s) => acc + Number(s.hours || 0), 0);
  const totalSalary = calculateWeekTotalSalary(week);
  const shiftCount = week.shifts.length;
  const avgHours = shiftCount > 0 ? (totalHours / shiftCount).toFixed(2) : '0.00';

  animateKpiNumbers(totalSalary, totalHours);
  document.getElementById('kpiWeekHoursDetail').textContent = hoursToHourMinutes(totalHours);
  document.getElementById('kpiShiftCount').textContent = `${shiftCount} ${t('unit_shift', 'ca')}`;
  document.getElementById('kpiAvgHours').textContent = `${avgHours} ${t('unit_per_shift', 'h/ca')}`;
  document.getElementById('shiftsCountBadge').textContent = `${shiftCount} ${t('unit_shift', 'ca')}`;

  const wpListEl = document.getElementById('kpiWorkplacesList');
  if (wpListEl) {
    const wpHours = {};
    (week.shifts || []).forEach(s => {
      const wp = s.workplace || 'Chung';
      wpHours[wp] = (wpHours[wp] || 0) + Number(s.hours || 0);
    });
    const entries = Object.entries(wpHours).sort((a, b) => b[1] - a[1]);
    if (entries.length > 0) {
      wpListEl.innerHTML = entries.slice(0, 3).map(([name, h]) => {
        const col = getWorkplaceColor(name);
        return `<div class="kpi-wp-row"><div class="kpi-wp-left"><span class="kpi-wp-dot" style="background:${col.fill}"></span><span class="kpi-wp-name">${escapeHtml(name)}</span></div><span class="kpi-wp-hours font-mono">${fmtHours(h)}</span></div>`;
      }).join('');
    } else {
      wpListEl.innerHTML = `<span class="kpi-wp-empty">${t('no_shifts', 'Chưa có ca')}</span>`;
    }
  }

  drawDashboardWeekChart(week);
};

const bindShiftsListDelegation = (listContainer) => {
  if (!listContainer || listContainer._shiftsDelegationBound) return;
  listContainer._shiftsDelegationBound = true;
  listContainer.addEventListener('click', async (e) => {
    const editBtn = e.target.closest('[data-edit-shift]');
    if (editBtn && listContainer.contains(editBtn)) {
      const shiftId = editBtn.getAttribute('data-edit-shift');
      const week = getCurrentWeek();
      const targetShift = week?.shifts?.find(s => String(s.id) === String(shiftId));
      if (targetShift) openEditShiftModal(targetShift);
      return;
    }
    const delBtn = e.target.closest('[data-delete-shift]');
    if (delBtn && listContainer.contains(delBtn)) {
      const shiftId = delBtn.getAttribute('data-delete-shift');
      const week = getCurrentWeek();
      const targetShift = week?.shifts?.find(s => String(s.id) === String(shiftId));
      if (!targetShift) return;
      const confirmed = await showConfirmDialog({
        title: t('btn_delete_shift', 'Xóa ca làm'),
        message: t('confirm_delete_shift', 'Xóa ca làm việc này khỏi lịch tuần?'),
        details: `${getLocalizedDayName(targetShift.day)} • ${getLocalizedShiftType(targetShift.type)} • ${targetShift.start} – ${targetShift.end}`,
        confirmText: t('btn_delete', 'Xóa'),
        isDanger: true,
        iconType: 'delete'
      });
      if (confirmed) {
        deleteShift(targetShift.id);
      }
    }
  });
};

const renderShiftsList = () => {
  const listContainer = document.getElementById('shiftsList');
  if (!listContainer) return;
  listContainer.className = 'shifts-stack';
  bindShiftsListDelegation(listContainer);

  const week = getCurrentWeek();

  if (!week || !Array.isArray(week.shifts) || week.shifts.length === 0) {
    const shiftsCountBadge = document.getElementById('shiftsCountBadge');
    if (shiftsCountBadge) shiftsCountBadge.textContent = '0 ca';

    const isOnlyWeek = !state.weeks || state.weeks.length <= 1;

    listContainer.innerHTML = `
      <div class="empty-shifts-box">
        <div class="es-icon-ring">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" width="22" height="22">
            <rect width="18" height="18" x="3" y="4" rx="2"></rect>
            <line x1="16" x2="16" y1="2" y2="6"></line>
            <line x1="8" x2="8" y1="2" y2="6"></line>
            <line x1="3" x2="21" y1="10" y2="10"></line>
          </svg>
        </div>
        <div class="es-title">${hasWorkplaces() ? t('empty_shifts_title', 'Không có ca làm việc') : t('no_workplaces_title', 'Chưa có cơ sở làm việc')}</div>
        <p class="es-desc">${hasWorkplaces() ? t('empty_shifts_desc', 'Chưa có bản ghi trong tuần.') : t('no_workplaces_desc', 'Cần thiết lập cơ sở làm việc trước khi thêm ca.')}</p>
        <div class="es-actions">
          ${hasWorkplaces() ? `
            <button type="button" class="btn-morphic btn-morphic-primary" id="btnEmptyAddShift" data-i18n-title="btn_add_shift" title="${t('btn_add_shift', 'Thêm ca')}" aria-label="${t('btn_add_shift', 'Thêm ca')}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" width="16" height="16">
                <path d="M5 12h14"></path>
                <path d="M12 5v14"></path>
              </svg>
            </button>
          ` : `
            <button type="button" class="btn-morphic btn-morphic-primary" id="btnEmptyAddWp" data-i18n-title="btn_add_workplace" title="${t('btn_add_workplace', 'Thêm nơi làm')}" aria-label="${t('btn_add_workplace', 'Thêm nơi làm')}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" width="16" height="16">
                <path d="M5 12h14"></path>
                <path d="M12 5v14"></path>
              </svg>
            </button>
          `}
          ${!isOnlyWeek ? `
            <button type="button" class="btn-morphic" id="btnEmptyDeleteWeek" data-i18n-title="btn_delete_week" title="${t('btn_delete_week', 'Xóa tuần')}" aria-label="${t('btn_delete_week', 'Xóa tuần')}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" width="16" height="16">
                <path d="M3 6h18"></path>
                <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
                <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
                <line x1="10" x2="10" y1="11" y2="17"></line>
                <line x1="14" x2="14" y1="11" y2="17"></line>
              </svg>
            </button>
          ` : ''}
        </div>
      </div>
    `;

    const btnAdd = document.getElementById('btnEmptyAddShift');
    if (btnAdd) btnAdd.addEventListener('click', () => openAddShiftModal());

    const btnWp = document.getElementById('btnEmptyAddWp');
    if (btnWp) btnWp.addEventListener('click', () => openUserProfileModal());

    const btnDel = document.getElementById('btnEmptyDeleteWeek');
    if (btnDel) btnDel.addEventListener('click', deleteCurrentWeek);

    return;
  }

  const frag = document.createDocumentFragment();
  if (!hasWorkplaces()) {
    const banner = document.createElement('div');
    banner.className = 'no-workplaces-banner font-mono';
    banner.innerHTML = `
      <div class="banner-text">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" width="16" height="16" style="flex-shrink:0;">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="8" x2="12" y2="12"></line>
          <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>
        <span>Chưa có nơi làm việc nào. Thêm nơi làm việc để tiếp tục thêm ca mới.</span>
      </div>
      <button type="button" class="btn-morphic btn-morphic-sm btn-morphic-primary" id="btnBannerAddWp" title="${t('btn_add_workplace', 'Thêm nơi làm việc')}" aria-label="${t('btn_add_workplace', 'Thêm nơi làm việc')}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" width="14" height="14">
          <path d="M5 12h14"></path>
          <path d="M12 5v14"></path>
        </svg>
      </button>
    `;
    const btnBannerWp = banner.querySelector('#btnBannerAddWp');
    if (btnBannerWp) btnBannerWp.addEventListener('click', () => openUserProfileModal());
    frag.appendChild(banner);
  }

  week.shifts = sortShiftsChronologically(week.shifts);
  const allShifts = week.shifts;
  const shiftsCountBadge = document.getElementById('shiftsCountBadge');
  if (shiftsCountBadge) shiftsCountBadge.textContent = `${allShifts.length} ${t('unit_shift', 'ca')}`;

  allShifts.forEach((shift) => {
    const card = document.createElement('div');
    card.className = 'shift-ledger-row';

    const shiftEarnings = getShiftEarnings(shift, week);
    const displayType = getLocalizedShiftType(shift.type);
    const normType = formatShiftType(shift.type).toLowerCase();
    const typeClass = normType === 'trưa' ? 'type-trua' : (normType === 'tối' ? 'type-toi' : (normType === 'sáng' ? 'type-sang' : ''));
    const dayLabel = getLocalizedDayName(shift.day);
    const shiftDateStr = getShiftDateShort(week, shift.day);
    const breakTag = shift.breakMinutes ? ` • ${t('break_tag', 'nghỉ')} ${shift.breakMinutes}${t('unit_min', 'm')}` : '';

    const otRateVal = Number(shift.otRate) || 1;
    const otDisplay = otRateVal % 1 === 0 ? otRateVal.toFixed(0) : otRateVal;
    const otBadge = otRateVal > 1.0 ? `<span class="shift-ot-badge font-mono">OT x${otDisplay}</span>` : '';
    const allowanceVal = Number(shift.allowance) || 0;
    const allowanceBadge = allowanceVal > 0 ? `<span class="shift-allowance-badge font-mono">+${fmtCurrency(allowanceVal)}</span>` : '';
    const deductionVal = Number(shift.deduction) || 0;
    const deductionBadge = deductionVal > 0 ? `<span class="shift-deduction-badge font-mono">-${fmtCurrency(deductionVal)}</span>` : '';
    const wpCol = getWorkplaceColor(shift.workplace);
    const shiftRate = getShiftRate(shift);
    const safeId = escapeHtml(shift.id);

    card.innerHTML = `
      <div class="sl-date-capsule ${getDayClass(shift.day)} font-mono">
        <span class="sl-day-tag">${dayLabel}</span>
        <span class="sl-date-val">${shiftDateStr || '--/--'}</span>
      </div>

      <div class="sl-info-col">
        <div class="sl-primary-line">
          <div class="sl-wp-badge">
            <span class="sl-wp-dot" style="background:${wpCol.fill};"></span>
            <span class="sl-wp-name">${escapeHtml(shift.workplace || 'Chung')}</span>
          </div>
          <span class="sl-type-pill ${typeClass}">${escapeHtml(displayType)}</span>
          ${otBadge}
          ${allowanceBadge}
          ${deductionBadge}
        </div>

        <div class="sl-meta-line font-mono">
          <div class="sl-meta-item sl-time-item">
            <svg class="sl-meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" width="12" height="12">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
            <span>${escapeHtml(shift.start)} → ${escapeHtml(shift.end)}</span>
          </div>
          <span class="sl-bullet">•</span>
          <span class="sl-meta-item sl-hours-item">${shift.hours}h${breakTag}</span>
          ${shift.note ? `
            <span class="sl-bullet">•</span>
            <div class="sl-meta-item sl-note-item font-sans" title="${escapeHtml(shift.note)}">
              <svg class="sl-meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" width="11" height="11">
                <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"></path>
                <path d="M14 2v4a2 2 0 0 0 2 2h4"></path>
                <path d="M10 9H8"></path>
                <path d="M16 13H8"></path>
                <path d="M16 17H8"></path>
              </svg>
              <span class="sl-note-text">${escapeHtml(shift.note)}</span>
            </div>
          ` : ''}
        </div>
      </div>

      <div class="sl-finance-col">
        <div class="sl-earnings-wrap font-mono">
          <span class="sl-earnings-val">${fmtCurrency(shiftEarnings)}</span>
          <span class="sl-rate-sub">@ ${fmtCurrency(shiftRate)} /h</span>
        </div>

        <div class="sl-actions-wrap">
          <button type="button" class="btn-morphic btn-edit-shift" title="${t('btn_edit_shift', 'Sửa ca')}" data-edit-shift="${safeId}" aria-label="${t('btn_edit_shift', 'Sửa')}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" width="16" height="16">
              <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"></path>
              <path d="m15 5 4 4"></path>
            </svg>
          </button>
          <button type="button" class="btn-morphic btn-delete-shift" title="${t('btn_delete_shift', 'Xóa ca')}" data-delete-shift="${safeId}" aria-label="${t('btn_delete_shift', 'Xóa')}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" width="16" height="16">
              <path d="M3 6h18"></path>
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
              <line x1="10" x2="10" y1="11" y2="17"></line>
              <line x1="14" x2="14" y1="11" y2="17"></line>
            </svg>
          </button>
        </div>
      </div>
    `;

    frag.appendChild(card);
  });

  listContainer.replaceChildren(frag);
};

const bindEvents = () => {
  initGlobalHaptics();
  initDialogHandlers();

  document.querySelectorAll('[data-close-modal]').forEach(btn => {
    btn.addEventListener('click', () => {
      const modalId = btn.getAttribute('data-close-modal');
      closeModal(modalId);
    });
  });

  document.querySelectorAll('.modal-backdrop:not(.app-dialog-backdrop)').forEach(modal => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeModal(modal.id);
      }
    });
  });

 
  const btnToggleTheme = document.getElementById('btnToggleTheme');
  if (btnToggleTheme) {
    btnToggleTheme.addEventListener('click', (e) => {
      toggleTheme(e);
    });
  }

  const btnManualSync = document.getElementById('btnManualCloudSync');
  if (btnManualSync) {
    btnManualSync.addEventListener('click', () => syncPendingToCloud(true));
  }

  const btnNewWeek = document.getElementById('btnNewWeek');
  if (btnNewWeek) btnNewWeek.addEventListener('click', createNewWeek);

  const btnEditWeekMeta = document.getElementById('btnEditWeekMeta');
  if (btnEditWeekMeta) btnEditWeekMeta.addEventListener('click', openEditWeekModal);

  const shiftFormEl = document.getElementById('shiftForm');
  let allowShiftSubmit = false;
  const submitShiftForm = () => {
    allowShiftSubmit = true;
    shiftFormEl.requestSubmit();
    allowShiftSubmit = false;
  };
  shiftFormEl.addEventListener('submit', (e) => {
    if (!allowShiftSubmit) {
      e.preventDefault();
      return;
    }
    saveShiftFromModal(e);
  });
  const btnSaveShiftEl = document.getElementById('btnSaveShift');
  if (btnSaveShiftEl) {
    btnSaveShiftEl.addEventListener('click', submitShiftForm);
  }
  const btnToggleShiftExtras = document.getElementById('btnToggleShiftExtras');
  if (btnToggleShiftExtras) {
    btnToggleShiftExtras.addEventListener('click', () => {
      const expanded = btnToggleShiftExtras.getAttribute('aria-expanded') === 'true';
      setShiftExtrasExpanded(!expanded);
    });
  }
  const shiftEnterOrder = {
    shiftRateInput: 'shiftStart',
    shiftStart: 'shiftEnd',
    shiftAllowance: 'shiftDeduction',
    shiftDeduction: 'shiftOtRate',
    shiftOtRate: 'shiftNote'
  };
  const handleShiftEnter = (e) => {
    if (e.key !== 'Enter' && e.code !== 'Enter' && e.code !== 'NumpadEnter' && e.keyCode !== 13) return;
    const target = e.target;
    if (!target || target.tagName !== 'INPUT') return;
    const nextId = shiftEnterOrder[target.id];
    if (nextId) {
      e.preventDefault();
      e.stopPropagation();
      if (target.id === 'shiftStart') {
        const formatted = parseSmartTime(target.value.trim());
        if (formatted) target.value = formatted;
        updateAutoShiftType();
        updateModalComputedPreview();
      }
      const nextEl = document.getElementById(nextId);
      if (nextEl) {
        nextEl.focus();
        nextEl.select();
      }
      return;
    }
    if (target.id === 'shiftEnd' || target.id === 'shiftNote') {
      e.preventDefault();
      e.stopPropagation();
      if (target.id === 'shiftEnd') {
        const formatted = parseSmartTime(target.value.trim());
        if (formatted) target.value = formatted;
        updateAutoShiftType();
        updateModalComputedPreview();
      }
      submitShiftForm();
    }
  };
  shiftFormEl.addEventListener('keydown', handleShiftEnter, true);
  const updateAutoShiftType = () => {
    const rawStart = document.getElementById('shiftStart')?.value || '';
    const rawEnd = document.getElementById('shiftEnd')?.value || '';
    const start = parseSmartTime(rawStart) || rawStart;
    const end = parseSmartTime(rawEnd) || rawEnd;
    if (start || end) {
      const detected = detectShiftType(start, end);
      const sel = document.getElementById('shiftType');
      if (sel && detected) {
        sel.value = detected;
        syncCustomSelect('shiftType');
      }
    }
  };

  const bindTimeInputField = (inputEl) => {
    if (!inputEl) return;
    inputEl.setAttribute('maxlength', '5');
    inputEl.setAttribute('inputmode', 'numeric');

    inputEl.addEventListener('input', () => {
      let val = inputEl.value;
      const digits = val.replace(/\D/g, '');
      if (digits.length > 4) {
        val = digits.slice(0, 4);
      }
      const num = parseInt(digits, 10);
      if (digits.length === 4 && !isNaN(num) && num > 2400) {
        val = '24:00';
      }
      if (val !== inputEl.value) {
        inputEl.value = val;
      }
      updateAutoShiftType();
      updateModalComputedPreview();
    });

    const handleFormat = () => {
      const raw = inputEl.value.trim();
      if (raw) {
        const formatted = parseSmartTime(raw);
        if (formatted) inputEl.value = formatted;
      }
      updateAutoShiftType();
      updateModalComputedPreview();
    };

    inputEl.addEventListener('blur', handleFormat);
    inputEl.addEventListener('change', handleFormat);
  };

  bindTimeInputField(document.getElementById('shiftStart'));
  bindTimeInputField(document.getElementById('shiftEnd'));
  const shiftBreakInput = document.getElementById('shiftBreak');
  if (shiftBreakInput) shiftBreakInput.addEventListener('input', updateModalComputedPreview);
  const shiftOtRateInput = document.getElementById('shiftOtRate');
  if (shiftOtRateInput) {
    shiftOtRateInput.addEventListener('input', () => {
      let val = shiftOtRateInput.value.replace(/[^\d.]/g, '');
      const parts = val.split('.');
      if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
      if (val.length > 4) val = val.slice(0, 4);
      shiftOtRateInput.value = val;
      updateModalComputedPreview();
    });
    shiftOtRateInput.addEventListener('blur', () => {
      let num = parseFloat(shiftOtRateInput.value);
      if (isNaN(num) || num < 1) num = 1;
      if (num > 10) num = 10;
      shiftOtRateInput.value = String(num % 1 === 0 ? Math.round(num) : Number(num.toFixed(2)));
      updateModalComputedPreview();
    });
  }
  bindNumericFormatInput('shiftAllowance', {
    emptyOnZeroBlur: false,
    onValueChange: updateModalComputedPreview,
    onBlurChange: updateModalComputedPreview
  });
  bindNumericFormatInput('shiftDeduction', {
    emptyOnZeroBlur: false,
    onValueChange: updateModalComputedPreview,
    onBlurChange: updateModalComputedPreview
  });
  const shiftWorkplaceInput = document.getElementById('shiftWorkplace');
  if (shiftWorkplaceInput) shiftWorkplaceInput.addEventListener('input', updateModalComputedPreview);

  const btnDeleteShiftModal = document.getElementById('btnDeleteShiftModal');
  if (btnDeleteShiftModal) {
    btnDeleteShiftModal.addEventListener('click', async () => {
      const editId = document.getElementById('editShiftId').value;
      if (editId) {
        const day = document.getElementById('shiftDay')?.value || '';
        const type = document.getElementById('shiftType')?.value || '';
        const start = document.getElementById('shiftStart')?.value || '';
        const end = document.getElementById('shiftEnd')?.value || '';
        const detailStr = (day && type && start && end) ? `${getLocalizedDayName(day)} • ${getLocalizedShiftType(type)} • ${start} – ${end}` : '';
        const confirmed = await showConfirmDialog({
          title: t('btn_delete_shift', 'Xóa ca làm'),
          message: t('confirm_delete_shift', 'Xóa ca làm việc này khỏi lịch tuần?'),
          details: detailStr,
          confirmText: t('btn_delete', 'Xóa'),
          isDanger: true,
          iconType: 'delete'
        });
        if (confirmed) {
          deleteShift(editId);
          closeModal('shiftModal');
        }
      }
    });
  }

  document.querySelectorAll('.preset-tile').forEach(btn => {
    btn.addEventListener('click', () => {
      const preset = btn.getAttribute('data-preset');
      if (preset === 'morning') {
        document.getElementById('shiftType').value = 'Sáng';
        document.getElementById('shiftStart').value = '08:00';
        document.getElementById('shiftEnd').value = '12:00';
      } else if (preset === 'noon') {
        document.getElementById('shiftType').value = 'Trưa';
        document.getElementById('shiftStart').value = '10:00';
        document.getElementById('shiftEnd').value = '13:30';
      } else if (preset === 'night') {
        document.getElementById('shiftType').value = 'Tối';
        document.getElementById('shiftStart').value = '17:00';
        document.getElementById('shiftEnd').value = '20:30';
      }
      syncCustomSelect('shiftType');
      updateModalComputedPreview();
    });
  });

 
  const editWeekForm = document.getElementById('editWeekForm');
  if (editWeekForm) editWeekForm.addEventListener('submit', saveWeekMeta);
  const editWeekStartDateInput = document.getElementById('editWeekStartDateInput');
  if (editWeekStartDateInput) {
    editWeekStartDateInput.addEventListener('blur', () => {
      const parsed = parseSmartDate(editWeekStartDateInput.value);
      if (parsed) {
        editWeekStartDateInput.value = parsed.display;
      }
    });
  }
  const btnDeleteCurrentWeek = document.getElementById('btnDeleteCurrentWeek');
  if (btnDeleteCurrentWeek) btnDeleteCurrentWeek.addEventListener('click', deleteCurrentWeek);
  const btnDeleteCurrentWeekBar = document.getElementById('btnDeleteCurrentWeekBar');
  if (btnDeleteCurrentWeekBar) btnDeleteCurrentWeekBar.addEventListener('click', deleteCurrentWeek);
  const btnDeleteCurrentWeekInModal = document.getElementById('btnDeleteCurrentWeekInModal');
  if (btnDeleteCurrentWeekInModal) {
    btnDeleteCurrentWeekInModal.addEventListener('click', () => {
      closeModal('editWeekModal');
      deleteCurrentWeek();
    });
  }

 
  const btnUserAuth = document.getElementById('btnUserAuth');
  if (btnUserAuth) {
    btnUserAuth.addEventListener('click', () => {
      if (state.currentUser) {
        openUserProfileModal();
      } else {
        openAuthModal('login');
      }
    });
  }

  document.addEventListener('click', (e) => {
    const legalTrigger = e.target.closest('[data-open-legal]');
    if (legalTrigger) {
      e.preventDefault();
      e.stopPropagation();
      const tab = legalTrigger.getAttribute('data-open-legal') || 'terms';
      openLegalModal(tab);
      return;
    }
  });

  const regAgreeTerms = document.getElementById('regAgreeTerms');
  if (regAgreeTerms) {
    regAgreeTerms.addEventListener('change', () => {
      const agreeBox = document.getElementById('authTermsAgreeBox');
      if (agreeBox && regAgreeTerms.checked) {
        agreeBox.classList.remove('terms-error-shake');
      }
      const regError = document.getElementById('regError');
      if (regError && regError.textContent === t('auth_err_agree_terms')) {
        regError.style.display = 'none';
      }
    });
  }

  const tabBtnLogin = document.getElementById('tabBtnLogin');
  if (tabBtnLogin) tabBtnLogin.addEventListener('click', () => switchAuthTab('login'));

  const tabBtnRegister = document.getElementById('tabBtnRegister');
  if (tabBtnRegister) tabBtnRegister.addEventListener('click', () => switchAuthTab('register'));

  const formLogin = document.getElementById('formLogin');
  if (formLogin) formLogin.addEventListener('submit', handleLoginSubmit);

  const formRegister = document.getElementById('formRegister');
  if (formRegister) formRegister.addEventListener('submit', handleRegisterSubmit);

  const btnLogoutUser = document.getElementById('btnLogoutUser');
  if (btnLogoutUser) btnLogoutUser.addEventListener('click', handleLogout);

  const btnDeleteAccount = document.getElementById('btnDeleteAccount');
  if (btnDeleteAccount) btnDeleteAccount.addEventListener('click', handleDeleteAccount);

  const btnGoogleSignIn = document.getElementById('btnGoogleSignIn');
  if (btnGoogleSignIn) btnGoogleSignIn.addEventListener('click', handleGoogleSignIn);

  const btnForgotPwModal = document.getElementById('btnForgotPwModal');
  if (btnForgotPwModal) btnForgotPwModal.addEventListener('click', () => switchAuthTab('forgot'));

  const btnBackFromForgot = document.getElementById('btnBackFromForgot');
  if (btnBackFromForgot) btnBackFromForgot.addEventListener('click', () => switchAuthTab('login'));

  const btnBackToLogin = document.getElementById('btnBackToLogin');
  if (btnBackToLogin) btnBackToLogin.addEventListener('click', () => switchAuthTab('login'));

  const formForgotPassword = document.getElementById('formForgotPassword');
  if (formForgotPassword) formForgotPassword.addEventListener('submit', handleForgotPasswordSubmit);

  const btnLinkGoogleAccount = document.getElementById('btnLinkGoogleAccount');
  if (btnLinkGoogleAccount) btnLinkGoogleAccount.addEventListener('click', handleLinkGoogleAccount);

  window.addEventListener('app:auth-recovery', () => {
    openResetPasswordModal();
  });

  const formResetPassword = document.getElementById('formResetPassword');
  if (formResetPassword) {
    formResetPassword.addEventListener('submit', handleResetPasswordSubmit);
  }

  setupPasswordToggles();

  const formChangePwd = document.getElementById('formChangePassword');
  if (formChangePwd) {
    formChangePwd.addEventListener('submit', handleChangePasswordSubmit);
  }

 
  document.getElementById('btnBackupJson').addEventListener('click', backupJSON);
  document.getElementById('fileRestoreJson').addEventListener('change', restoreJSON);
  document.getElementById('btnExportAllExcel').addEventListener('click', exportAllWeeksCSV);

  const dockShareSlip = document.getElementById('dockShareSlip');
  if (dockShareSlip) {
    dockShareSlip.addEventListener('click', () => {
      triggerHaptic('light');
      openShareSlipModal();
    });
  }



  const dockAddShift = document.getElementById('dockAddShift');
  if (dockAddShift) {
    dockAddShift.addEventListener('click', () => {
      triggerHaptic('medium');
      openAddShiftModal();
    });
  }

  const btnHeaderAnalytics = document.getElementById('btnHeaderAnalytics');
  if (btnHeaderAnalytics) {
    btnHeaderAnalytics.addEventListener('click', () => openAllWeeksModal('analytics'));
  }

  const dockAllWeeks = document.getElementById('dockAllWeeks');
  if (dockAllWeeks) {
    dockAllWeeks.addEventListener('click', () => openAllWeeksModal('analytics'));
  }

  const dockAnalytics = document.getElementById('dockAnalytics');
  if (dockAnalytics) {
    dockAnalytics.addEventListener('click', () => openAllWeeksModal('analytics'));
  }

  const btnTabSummaryAnalytics = document.getElementById('tabBtnSummaryAnalytics');
  if (btnTabSummaryAnalytics) {
    btnTabSummaryAnalytics.addEventListener('click', () => switchSummaryTab('analytics'));
  }

  const btnTabSummaryTable = document.getElementById('tabBtnSummaryTable');
  if (btnTabSummaryTable) {
    btnTabSummaryTable.addEventListener('click', () => switchSummaryTab('table'));
  }

  const btnTabSummaryMonthly = document.getElementById('tabBtnSummaryMonthly');
  if (btnTabSummaryMonthly) {
    btnTabSummaryMonthly.addEventListener('click', () => switchSummaryTab('monthly'));
  }

  const shiftWpSelect = document.getElementById('shiftWorkplace');
  if (shiftWpSelect) {
    shiftWpSelect.addEventListener('change', () => {
      syncShiftRateInput(shiftWpSelect.value);
      updateModalComputedPreview();
    });
  }

  bindNumericFormatInput('shiftRateInput', {
    emptyOnZeroBlur: false,
    onValueChange: updateModalComputedPreview,
    onBlurChange: updateModalComputedPreview
  });

  document.addEventListener('invalid', (e) => {
    e.preventDefault();
  }, true);

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.custom-select-wrapper')) {
      closeAllCustomSelects();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAllCustomSelects();
      return;
    }

    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;

      const active = document.activeElement;
      if (active) {
        const tag = active.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || active.isContentEditable) {
          return;
        }
      }

      const hasOpenModal = Array.from(document.querySelectorAll('.modal-backdrop, .app-dialog-backdrop'))
        .some(m => m.style.display && m.style.display !== 'none');
      if (hasOpenModal) return;

      const hasOpenDropdown = document.querySelector('.custom-select-wrapper.open');
      if (hasOpenDropdown) return;

      if (e.key === 'ArrowLeft') {
        const ok = goToAdjacentWeek(-1);
        if (ok) e.preventDefault();
      } else if (e.key === 'ArrowRight') {
        const ok = goToAdjacentWeek(1);
        if (ok) e.preventDefault();
      }
    }
  });

  let touchStartX = 0;
  let touchStartY = 0;
  let touchStartTime = 0;
  let touchStartedInWheel = false;
  let isEdgeSwipe = false;

  document.addEventListener('touchstart', (e) => {
    if (!e.touches || e.touches.length !== 1) return;
    const t = e.touches[0];
    touchStartX = t.clientX;
    touchStartY = t.clientY;
    touchStartTime = performance.now();
    isEdgeSwipe = t.clientX < 20 || t.clientX > (window.innerWidth - 20);
    touchStartedInWheel = Boolean(e.target.closest('#weekPillsList, .week-wheel-container, .modal-backdrop, .app-dialog-backdrop, button, input, select, textarea, .custom-select-menu'));
  }, { passive: true });

  document.addEventListener('touchend', (e) => {
    if (touchStartedInWheel || isEdgeSwipe) return;
    if (!e.changedTouches || e.changedTouches.length !== 1) return;

    const hasOpenModal = Array.from(document.querySelectorAll('.modal-backdrop, .app-dialog-backdrop'))
      .some(m => m.style.display && m.style.display !== 'none');
    if (hasOpenModal) return;

    const t = e.changedTouches[0];
    const deltaX = t.clientX - touchStartX;
    const deltaY = t.clientY - touchStartY;
    const deltaTime = Math.max(1, performance.now() - touchStartTime);
    const absX = Math.abs(deltaX);
    const absY = Math.abs(deltaY);
    const velocityX = absX / deltaTime;

    const isFastFlick = velocityX >= 0.24 && absX >= 26 && absX > absY * 1.15;
    const isStandardSwipe = absX >= 36 && absX > absY * 1.25 && deltaTime <= 650;

    if (isFastFlick || isStandardSwipe) {
      goToAdjacentWeek(deltaX < 0 ? 1 : -1);
    }
  }, { passive: true });

  setupCustomSelect('shiftDay');
  setupCustomSelect('shiftType');
  setupCustomSelect('shiftWorkplace');
  setupCustomSelect('filterWorkplaceSelect');

  document.querySelectorAll('[data-time-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-time-filter]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      analyticsState.timeFilter = btn.getAttribute('data-time-filter');
      renderAnalyticsDashboard();
      const bar = btn.closest('.stats-time-pills');
      if (bar) {
        requestAnimationFrame(() => {
          syncSlimeGlider(bar, false);
        });
      }
    });
  });

  initTimelineInteractions();

  let resizeRaf = 0;
  window.addEventListener('resize', () => {
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      scrollWheelToActive('auto');
      const curWeek = getCurrentWeek();
      if (curWeek) {
        drawDashboardWeekChart(curWeek, false);
      }
      const modal = document.getElementById('allWeeksModal');
      const pane = document.getElementById('summaryTabPaneAnalytics');
      if (modal && modal.style.display !== 'none' && pane && pane.style.display !== 'none') {
        renderAnalyticsDashboard();
      }
    });
  });

  const btnCopySlipImage = document.getElementById('btnCopySlipImage');
  if (btnCopySlipImage) {
    btnCopySlipImage.addEventListener('click', copySlipImageToClipboard);
  }

  const btnDownloadSlipImage = document.getElementById('btnDownloadSlipImage');
  if (btnDownloadSlipImage) {
    btnDownloadSlipImage.addEventListener('click', downloadSlipImage);
  }

  const slipIncludeMoney = document.getElementById('slipIncludeMoney');
  if (slipIncludeMoney) {
    slipIncludeMoney.addEventListener('change', () => {
      triggerHaptic('selection');
      renderSlipCanvas();
    });
  }

  const slipAgreeBox = document.querySelector('.slip-agree-box');
  if (slipAgreeBox && slipIncludeMoney) {
    slipAgreeBox.addEventListener('click', (e) => {
      if (e.target === slipAgreeBox) {
        slipIncludeMoney.checked = !slipIncludeMoney.checked;
        slipIncludeMoney.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
  }

  const setupNavHold = (btn, direction) => {
    if (!btn) return;
    let holdTimer = null;
    let stepInterval = null;
    let didHold = false;

    const stopHold = () => {
      clearTimeout(holdTimer);
      clearInterval(stepInterval);
      holdTimer = null;
      stepInterval = null;
    };

    const startHold = (e) => {
      if (btn.disabled || btn.classList.contains('is-disabled')) return;
      if (e.button !== undefined && e.button !== 0) return;
      didHold = false;
      const ok = goToAdjacentWeek(direction);
      if (!ok) return;

      holdTimer = setTimeout(() => {
        didHold = true;
        stepInterval = setInterval(() => {
          const canContinue = goToAdjacentWeek(direction);
          if (!canContinue) {
            stopHold();
          }
        }, 130);
      }, 300);
    };

    btn.addEventListener('pointerdown', startHold);
    btn.addEventListener('pointerup', stopHold);
    btn.addEventListener('pointerleave', stopHold);
    btn.addEventListener('pointercancel', stopHold);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      if (didHold) {
        didHold = false;
        return;
      }
    });
  };

  const btnPrevWeek = document.getElementById('btnPrevWeek');
  if (btnPrevWeek) setupNavHold(btnPrevWeek, -1);

  const btnNextWeek = document.getElementById('btnNextWeek');
  if (btnNextWeek) setupNavHold(btnNextWeek, 1);

  const dockPrevWeek = document.getElementById('dockPrevWeek');
  if (dockPrevWeek) setupNavHold(dockPrevWeek, -1);

  const dockNextWeek = document.getElementById('dockNextWeek');
  if (dockNextWeek) setupNavHold(dockNextWeek, 1);

  const weekWheelTrack = document.getElementById('weekPillsList');
  if (weekWheelTrack) {
    let wheelVelocityHistory = [];
    let wheelMomentumAnimId = null;

    weekWheelTrack.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      isWheelPointerDown = true;
      wheelPointerStartX = e.clientX;
      wheelScrollStartX = weekWheelTrack.scrollLeft;
      wheelHasDragged = false;
      wheelVelocityHistory = [{ time: performance.now(), x: e.clientX }];
      if (wheelMomentumAnimId) {
        cancelAnimationFrame(wheelMomentumAnimId);
        wheelMomentumAnimId = null;
      }
      isUserInteractingWithWheel = true;
    });

    window.addEventListener('pointermove', (e) => {
      if (!isWheelPointerDown) return;
      const deltaX = e.clientX - wheelPointerStartX;
      if (Math.abs(deltaX) > 6) {
        wheelHasDragged = true;
      }
      if (e.pointerType === 'mouse') {
        weekWheelTrack.scrollLeft = wheelScrollStartX - deltaX;
      }
      const now = performance.now();
      wheelVelocityHistory.push({ time: now, x: e.clientX });
      if (wheelVelocityHistory.length > 5) {
        wheelVelocityHistory.shift();
      }
    }, { passive: true });

    const finishPointerInteraction = (e) => {
      if (!isWheelPointerDown) return;
      isWheelPointerDown = false;

      if (e && e.pointerType === 'mouse' && wheelVelocityHistory.length >= 2) {
        const last = wheelVelocityHistory[wheelVelocityHistory.length - 1];
        const first = wheelVelocityHistory[0];
        const dt = Math.max(1, last.time - first.time);
        const dx = last.x - first.x;
        let vx = -(dx / dt) * 16;
        if (Math.abs(vx) > 1.5) {
          const runMomentum = () => {
            if (isWheelPointerDown) return;
            weekWheelTrack.scrollLeft += vx;
            vx *= 0.94;
            if (Math.abs(vx) > 0.4) {
              wheelMomentumAnimId = requestAnimationFrame(runMomentum);
            } else {
              wheelMomentumAnimId = null;
              settleWheelSelection();
            }
          };
          wheelMomentumAnimId = requestAnimationFrame(runMomentum);
          return;
        }
      }

      clearTimeout(wheelScrollEndTimer);
      wheelScrollEndTimer = setTimeout(() => {
        settleWheelSelection();
      }, 140);
    };

    window.addEventListener('pointerup', finishPointerInteraction, { passive: true });
    window.addEventListener('pointercancel', finishPointerInteraction, { passive: true });

    weekWheelTrack.addEventListener('scroll', onWheelTrackScroll, { passive: true });
    if ('onscrollend' in window) {
      weekWheelTrack.addEventListener('scrollend', () => {
        clearTimeout(wheelScrollEndTimer);
        if (!isProgrammaticWheelScroll && !isWheelPointerDown) {
          settleWheelSelection();
        }
      }, { passive: true });
    }

    let wheelDebounceTimer = null;
    weekWheelTrack.addEventListener('wheel', (e) => {
      if (e.deltaY !== 0 && !e.shiftKey) {
        e.preventDefault();
        const direction = e.deltaY > 0 ? 1 : -1;
        if (wheelDebounceTimer) return;
        wheelDebounceTimer = setTimeout(() => {
          wheelDebounceTimer = null;
        }, 120);
        goToAdjacentWeek(direction);
      }
    }, { passive: false });
  }

  if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
    window.addEventListener('load', async () => {
      try {
        if (typeof navigator.serviceWorker.getRegistrations === 'function') {
          const registrations = await navigator.serviceWorker.getRegistrations();
          for (const reg of registrations) {
            const scriptURL = (reg.active && reg.active.scriptURL) || (reg.installing && reg.installing.scriptURL) || (reg.waiting && reg.waiting.scriptURL) || '';
            if (scriptURL.includes('?v=')) {
              await reg.unregister();
            }
          }
        }

        navigator.serviceWorker.addEventListener('controllerchange', () => {
          window.location.reload();
        });

        const reg = await navigator.serviceWorker.register('./sw.js');
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            reg.update().catch(() => {});
          }
        });
        reg.addEventListener('updatefound', () => {
          const newWorker = reg.installing;
          if (newWorker) {
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                console.log('Salary Tracker: Phiên bản mới đã được lưu vào bộ nhớ đệm.');
              }
            });
          }
        });
      } catch (err) {
        console.warn('Service Worker registration skipped:', err);
      }
    });
  }
};

document.addEventListener('DOMContentLoaded', async () => {
  const savedTheme = localStorage.getItem('salary_tracker_theme') || 'light';
  applyTheme(savedTheme, false);

  try {
    localStorage.removeItem('salary_tracker_lang');
  } catch (_) {}

  restoreCachedUserSync();
  restoreCachedStateSync();
  selectLatestWeek();
  bindEvents();
  renderApp();
  initSlimeSegmentedBars();

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      scrollWheelToActive('auto');
    });
  }

  const cachedUserId = state.currentUser?.id || '';
  const cachedWeeksStr = JSON.stringify(state.weeks);
  const cachedSettingsStr = JSON.stringify(state.settings);
  const cachedWeekId = state.currentWeekId;

  (async () => {
    await initAuth();
    await loadState();
    if (state.settings && state.settings.language) {
      delete state.settings.language;
    }
    selectLatestWeek();
    const hasStateChanged =
      cachedUserId !== (state.currentUser?.id || '') ||
      cachedWeeksStr !== JSON.stringify(state.weeks) ||
      cachedSettingsStr !== JSON.stringify(state.settings) ||
      cachedWeekId !== state.currentWeekId;

    if (hasStateChanged) {
      requestAnimationFrame(() => {
        renderApp();
      });
    } else {
      updateHeaderAuthUI();
      updateSyncStatusUI();
    }
    setupRealtimeSync();
    setupAutoSync();
  })();

  if (window.visualViewport) {
    const syncKeyboardState = () => {
      const isKb = window.matchMedia('(pointer: coarse)').matches && (window.innerHeight - window.visualViewport.height > 150);
      document.body.classList.toggle('keyboard-open', isKb);
      if (isKb && document.activeElement && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) {
        document.activeElement.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    };
    window.visualViewport.addEventListener('resize', syncKeyboardState, { passive: true });
  }
});

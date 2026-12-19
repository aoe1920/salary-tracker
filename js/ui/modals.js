import { state, getCurrentWeek, hasWorkplaces, getDefaultWorkplace, getWorkplaceColor, normalizeWorkplacesAndRates } from '../state.js';
import { fmtNumber, fmtCurrency, fmtHours, parseTimeToMinutes, parseSmartTime, parseSmartDate, calculateHoursDiff, getShiftRate, getShiftEarnings, calculateSmartShiftDefaults, detectShiftType, getVietnameseDayOfWeek, getMondayDate, getShiftDateObj, getShiftDateShort, getWeekDateRangeDisplay, ensureWeekStartDate, getDayClass, escapeHtml, calculateWeekTotalSalary, sortShiftsChronologically } from '../calculator.js';
import { t, getLocalizedWeekName, getLocalizedShiftType, getLocalizedDayName, formatShiftType } from '../i18n.js';
import { saveWeeks, saveSettings, updateSyncStatusUI, updateHeaderAuthUI, supabaseClient, handleLinkGoogleAccount, setLocalEmailForUsername } from '../services/supabase.js';
import { showToast, showToastWithAction } from './toast.js';
import { showConfirmDialog, showAlertDialog } from './dialog.js';
import { triggerHaptic, triggerFieldError, clearFieldErrors } from './haptic.js';
import { setupCustomSelect, syncCustomSelect } from './select.js';
import { renderAnalyticsDashboard, resetTimelineScrollFilter } from './chart.js';
import { EYE_OPEN_SVG, EYE_OFF_SVG, EYE_OPEN_PATH, EYE_OFF_PATH } from '../config.js';
import { AVATARS, getAvatarSvg, getRandomAvatar } from './avatars.js';

let appRenderer = null;
export const setModalAppRenderer = (fn) => {
  appRenderer = fn;
};
const triggerAppRender = () => {
  if (typeof appRenderer === 'function') appRenderer();
};
const updateShiftDayOptions = (week) => {
  const select = document.getElementById('shiftDay');
  if (!select) return;
  const currentVal = select.value || 'T2';
  const days = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
  select.innerHTML = '';
  days.forEach(day => {
    const opt = document.createElement('option');
    opt.value = day;
    const dateStr = getShiftDateShort(week, day);
    opt.textContent = dateStr ? `${getLocalizedDayName(day)} (${dateStr})` : getLocalizedDayName(day);
    select.appendChild(opt);
  });
  if (days.includes(currentVal)) {
    select.value = currentVal;
  }
  setupCustomSelect('shiftDay');
};

const getUniqueWorkplacesList = () => {
  const set = new Set();
  if (Array.isArray(state.settings.workplaces)) {
    state.settings.workplaces.forEach(wp => { if (wp && wp.trim()) set.add(wp.trim()); });
  }
  return Array.from(set);
};

export const parseWpRate = (raw) => {
  if (raw === null || raw === undefined) return 0;
  const str = String(raw).trim().toLowerCase();
  if (!str) return 0;
  if (str.endsWith('k')) {
    const n = parseFloat(str.replace(/,/g, '.'));
    return !isNaN(n) && n >= 0 ? Math.round(n * 1000) : 0;
  }
  const cleaned = str.replace(/[^\d]/g, '');
  const num = Number(cleaned);
  return !isNaN(num) && num >= 0 ? num : 0;
};

export const formatWpRateDisplay = (num) => {
  const val = Number(num);
  if (!val || isNaN(val) || val <= 0) return '';
  return fmtNumber(val);
};

export const bindNumericFormatInput = (elOrId, { emptyOnZeroBlur = false, maxDigits = 12, onValueChange = null, onBlurChange = null } = {}) => {
  const el = typeof elOrId === 'string' ? document.getElementById(elOrId) : elOrId;
  if (!el || el._numericFormatBound) return;
  el._numericFormatBound = true;

  el.addEventListener('focus', () => {
    el.select();
  });

  el.addEventListener('input', () => {
    const raw = el.value;
    const selStart = el.selectionStart ?? raw.length;
    const digitsBefore = raw.slice(0, selStart).replace(/[^\d]/g, '').length;
    const digitsOnly = raw.replace(/[^\d]/g, '').slice(0, maxDigits);
    const num = digitsOnly ? Number(digitsOnly) : 0;
    const formatted = digitsOnly ? (num > 0 ? formatWpRateDisplay(num) : '0') : '';

    if (el.value !== formatted) {
      el.value = formatted;
      if (document.activeElement === el && typeof el.setSelectionRange === 'function') {
        let nextPos = formatted.length;
        if (digitsBefore === 0) {
          nextPos = 0;
        } else {
          let seenDigits = 0;
          for (let i = 0; i < formatted.length; i++) {
            if (/\d/.test(formatted[i])) seenDigits++;
            if (seenDigits >= digitsBefore) {
              nextPos = i + 1;
              break;
            }
          }
        }
        try {
          el.setSelectionRange(nextPos, nextPos);
        } catch (_) {}
      }
    }

    if (typeof onValueChange === 'function') onValueChange(num, formatted);
  });

  el.addEventListener('blur', () => {
    const num = parseWpRate(el.value);
    const formatted = num > 0 ? formatWpRateDisplay(num) : (emptyOnZeroBlur ? '' : '0');
    el.value = formatted;
    if (typeof onBlurChange === 'function') onBlurChange(num, formatted);
  });
};

export const syncShiftRateInput = (workplace = '') => {
  const rateInput = document.getElementById('shiftRateInput');
  if (!rateInput) return;
  const wp = (workplace || document.getElementById('shiftWorkplace')?.value || getDefaultWorkplace() || '').trim();
  const currentRate = getShiftRate({ workplace: wp });
  rateInput.value = formatWpRateDisplay(currentRate);
};

const updateWorkplaceInputOptions = (currentVal = '') => {
  const select = document.getElementById('shiftWorkplace');
  if (!select) return;

  const list = getUniqueWorkplacesList();
  const cleanCurrent = typeof currentVal === 'string' ? currentVal.trim() : '';
  if (cleanCurrent && !list.includes(cleanCurrent)) {
    list.push(cleanCurrent);
  }
  const defaultWp = getDefaultWorkplace();
  const targetVal = (cleanCurrent && list.includes(cleanCurrent))
    ? cleanCurrent
    : (defaultWp && list.includes(defaultWp) ? defaultWp : (list[0] || ''));

  select.innerHTML = '';
  list.forEach(wp => {
    const opt = document.createElement('option');
    opt.value = wp;
    opt.textContent = wp;
    if (wp === targetVal) {
      opt.selected = true;
    }
    select.appendChild(opt);
  });

  if (targetVal) {
    select.value = targetVal;
  }

  setupCustomSelect('shiftWorkplace');
  syncCustomSelect('shiftWorkplace');
};

let modalVvBound = false;

const syncActiveModalViewport = () => {
  if (!window.visualViewport) return;
  const vv = window.visualViewport;
  const keyboardOpen = window.innerHeight - vv.height > 80;
  const openModals = document.querySelectorAll('.modal-backdrop');
  openModals.forEach((modal) => {
    const isVisible = modal.style.display === 'flex' || getComputedStyle(modal).display === 'flex';
    if (!isVisible) {
      modal.classList.remove('is-vv-active');
      modal.style.removeProperty('--vv-height');
      modal.style.removeProperty('--vv-top');
      return;
    }
    modal.style.setProperty('--vv-height', `${Math.round(vv.height)}px`);
    modal.style.setProperty('--vv-top', `${Math.round(vv.offsetTop)}px`);
    modal.classList.toggle('is-vv-active', keyboardOpen);
    if (keyboardOpen && document.activeElement && modal.contains(document.activeElement)) {
      requestAnimationFrame(() => {
        try {
          document.activeElement.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        } catch (_) {}
      });
    }
  });
};

const bindModalViewport = () => {
  if (!window.visualViewport || modalVvBound) return;
  modalVvBound = true;
  window.visualViewport.addEventListener('resize', syncActiveModalViewport);
  window.visualViewport.addEventListener('scroll', syncActiveModalViewport);
};

bindModalViewport();

const bindShiftModalViewport = () => {
  bindModalViewport();
  syncActiveModalViewport();
};

const unbindShiftModalViewport = (modalId) => {
  const modal = modalId ? document.getElementById(modalId) : null;
  if (modal) {
    modal.classList.remove('is-vv-active');
    modal.style.removeProperty('--vv-height');
    modal.style.removeProperty('--vv-top');
  }
};

export const setShiftExtrasExpanded = (expanded) => {
  const btn = document.getElementById('btnToggleShiftExtras');
  const section = document.getElementById('shiftExtrasSection');
  if (btn) btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
  if (section) section.hidden = !expanded;
};

export const openAddShiftModal = (prefill = null) => {
  if (!hasWorkplaces()) {
    openUserProfileModal();
    return;
  }
  const modal = document.getElementById('shiftModal');
  const form = document.getElementById('shiftForm');
  form.reset();
  clearFieldErrors(modal);

  document.getElementById('shiftModalTitle').textContent = t('modal_add_shift', 'Thêm ca');
  const shiftSubAdd = document.getElementById('shiftModalSubtitle');
  if (shiftSubAdd) shiftSubAdd.textContent = 'Thời gian và nơi làm';
  document.getElementById('editShiftId').value = '';

  const btnDel = document.getElementById('btnDeleteShiftModal');
  if (btnDel) {
    btnDel.style.display = 'none';
    btnDel.hidden = true;
  }

  const week = getCurrentWeek();
  updateShiftDayOptions(week);
  const defaultWp = getDefaultWorkplace();
  updateWorkplaceInputOptions(defaultWp);

  const smartDefaults = calculateSmartShiftDefaults(prefill, new Date());

  document.getElementById('shiftDay').value = smartDefaults.day;
  document.getElementById('shiftType').value = smartDefaults.type;
  setupCustomSelect('shiftDay');
  setupCustomSelect('shiftType');
  setupCustomSelect('shiftWorkplace');
  syncCustomSelect('shiftDay');
  syncCustomSelect('shiftType');
  syncCustomSelect('shiftWorkplace');
  syncShiftRateInput(document.getElementById('shiftWorkplace')?.value || defaultWp);

  const startEl = document.getElementById('shiftStart');
  const endEl = document.getElementById('shiftEnd');
  startEl.value = smartDefaults.start;
  endEl.value = smartDefaults.end;
  startEl.placeholder = smartDefaults.start;
  endEl.placeholder = smartDefaults.end;
  const breakInput = document.getElementById('shiftBreak');
  if (breakInput) breakInput.value = String(smartDefaults.breakMinutes || 0);
  const otInput = document.getElementById('shiftOtRate');
  if (otInput) otInput.value = '1';
  const allowanceInput = document.getElementById('shiftAllowance');
  if (allowanceInput) allowanceInput.value = '0';
  const deductionInput = document.getElementById('shiftDeduction');
  if (deductionInput) deductionInput.value = '0';
  document.getElementById('shiftNote').value = smartDefaults.note;
  setShiftExtrasExpanded(false);

  updateModalComputedPreview();
  modal.style.display = 'flex';
  bindShiftModalViewport();
  syncActiveModalViewport();
};

export const openEditShiftModal = (shift) => {
  if (!hasWorkplaces()) {
    openUserProfileModal();
    return;
  }
  const modal = document.getElementById('shiftModal');
  clearFieldErrors(modal);
  document.getElementById('shiftModalTitle').textContent = t('modal_edit_shift', 'Sửa ca');
  const shiftSubEdit = document.getElementById('shiftModalSubtitle');
  if (shiftSubEdit) shiftSubEdit.textContent = 'Thời gian và nơi làm';
  document.getElementById('editShiftId').value = shift.id;

  const btnDel = document.getElementById('btnDeleteShiftModal');
  if (btnDel) {
    btnDel.hidden = false;
    btnDel.style.display = 'inline-flex';
  }

  const week = getCurrentWeek();
  updateShiftDayOptions(week);
  updateWorkplaceInputOptions(shift.workplace || '');

  document.getElementById('shiftDay').value = shift.day;
  document.getElementById('shiftType').value = shift.type;
  setupCustomSelect('shiftDay');
  setupCustomSelect('shiftType');
  setupCustomSelect('shiftWorkplace');
  syncCustomSelect('shiftDay');
  syncCustomSelect('shiftType');
  syncCustomSelect('shiftWorkplace');
  const rateInput = document.getElementById('shiftRateInput');
  if (rateInput) {
    const shiftRate = getShiftRate(shift);
    rateInput.value = formatWpRateDisplay(shiftRate);
  }

  document.getElementById('shiftStart').value = shift.start;
  document.getElementById('shiftEnd').value = shift.end;
  const breakInput = document.getElementById('shiftBreak');
  if (breakInput) breakInput.value = shift.breakMinutes || 0;
  const otInput = document.getElementById('shiftOtRate');
  if (otInput) {
    const rawVal = parseFloat(shift.otRate) || 1;
    const clamped = Math.min(10, Math.max(1, rawVal));
    otInput.value = clamped % 1 === 0 ? String(Math.round(clamped)) : String(Number(clamped.toFixed(2)));
  }
  const allowanceInput = document.getElementById('shiftAllowance');
  if (allowanceInput) {
    const alw = Number(shift.allowance || 0);
    allowanceInput.value = alw > 0 ? formatWpRateDisplay(alw) : '0';
  }
  const deductionInput = document.getElementById('shiftDeduction');
  if (deductionInput) {
    const ded = Number(shift.deduction || 0);
    deductionInput.value = ded > 0 ? formatWpRateDisplay(ded) : '0';
  }
  document.getElementById('shiftNote').value = shift.note || '';
  const hasExtras = Number(shift.allowance || 0) > 0 || Number(shift.deduction || 0) > 0 || (parseFloat(shift.otRate) || 1) > 1 || Boolean((shift.note || '').trim());
  setShiftExtrasExpanded(hasExtras);

  updateModalComputedPreview();
  modal.style.display = 'flex';
  bindShiftModalViewport();
  syncActiveModalViewport();
};

export const updateModalComputedPreview = () => {
  const rawStart = document.getElementById('shiftStart')?.value;
  const rawEnd = document.getElementById('shiftEnd')?.value;
  const breakMins = Number(document.getElementById('shiftBreak')?.value || 0);
  const rawOt = parseFloat(document.getElementById('shiftOtRate')?.value || '1');
  const otRate = (!isNaN(rawOt) && rawOt >= 1) ? Math.min(10, Math.round(rawOt * 100) / 100) : 1;
  const allowance = parseWpRate(document.getElementById('shiftAllowance')?.value || '');
  const deduction = parseWpRate(document.getElementById('shiftDeduction')?.value || '');
  const workplace = (document.getElementById('shiftWorkplace')?.value || '').trim();

  const prevDur = document.getElementById('previewDuration');
  const prevSal = document.getElementById('previewSalary');

  const start = parseSmartTime(rawStart);
  const end = parseSmartTime(rawEnd);

  if (!start || !end) {
    if (prevDur) {
      prevDur.textContent = '0.00h';
      prevDur.title = '0.00h';
    }
    if (prevSal) {
      prevSal.textContent = fmtCurrency(0);
      prevSal.title = fmtCurrency(0);
    }
    return;
  }

  const hours = calculateHoursDiff(start, end, breakMins);
  const rateInput = document.getElementById('shiftRateInput');
  const rate = (rateInput && rateInput.value.trim()) ? parseWpRate(rateInput.value) : getShiftRate({ workplace });
  const rawWage = hours * rate * otRate + allowance - deduction;
  const wage = Math.max(0, Math.round(Number.isFinite(rawWage) ? rawWage : 0));
  const effectiveHours = Math.max(0, Math.round(hours * otRate * 100) / 100);

  if (prevDur) {
    prevDur.textContent = `${effectiveHours.toFixed(2)}h`;
    prevDur.title = `${effectiveHours.toFixed(2)}h`;
  }

  if (prevSal) {
    const fullFormatted = fmtCurrency(wage);
    prevSal.title = fullFormatted;
    if (wage >= 1_000_000_000_000_000) {
      prevSal.textContent = '> 999 nghìn tỷ đ';
    } else if (wage >= 1_000_000_000_000) {
      const val = (wage / 1_000_000_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
      prevSal.textContent = `${val} nghìn tỷ đ`;
    } else if (wage >= 1_000_000_000) {
      const val = (wage / 1_000_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
      prevSal.textContent = `${val} tỷ đ`;
    } else {
      prevSal.textContent = fullFormatted;
    }
  }
};

export const saveShiftFromModal = async (e) => {
  e.preventDefault();
  if (!hasWorkplaces()) {
    showToast(t('warn_no_workplace', 'Chưa có nơi làm việc.'));
    openUserProfileModal();
    return;
  }

  const editId = document.getElementById('editShiftId').value;
  const day = document.getElementById('shiftDay').value;
  const type = formatShiftType(document.getElementById('shiftType').value);
  const rawStart = document.getElementById('shiftStart').value;
  const rawEnd = document.getElementById('shiftEnd').value;
  const start = parseSmartTime(rawStart);
  const end = parseSmartTime(rawEnd);

  if (!start || !end) {
    if (!start) triggerFieldError('shiftStart', { focus: true });
    if (!end) triggerFieldError('shiftEnd', { focus: Boolean(start) });
    showToast(t('warn_invalid_time', 'Giờ làm không hợp lệ.'));
    return;
  }

  document.getElementById('shiftStart').value = start;
  document.getElementById('shiftEnd').value = end;

  const breakMinutes = Math.max(0, Number(document.getElementById('shiftBreak')?.value || 0));
  const rawOt = parseFloat(document.getElementById('shiftOtRate')?.value || '1');
  const otRate = (!isNaN(rawOt) && rawOt >= 1) ? Math.min(10, Math.round(rawOt * 100) / 100) : 1;
  const allowance = parseWpRate(document.getElementById('shiftAllowance')?.value || '');
  const deduction = parseWpRate(document.getElementById('shiftDeduction')?.value || '');
  const workplace = (document.getElementById('shiftWorkplace')?.value || '').trim();
  const note = document.getElementById('shiftNote').value.trim();
  const hours = calculateHoursDiff(start, end, breakMinutes);

  const week = getCurrentWeek();
  if (!week) return;

  const curStartMins = parseTimeToMinutes(start);
  let curEndMins = parseTimeToMinutes(end);
  if (curEndMins <= curStartMins) curEndMins += 24 * 60;

  const overlappingShift = (week.shifts || []).find(s => {
    if (s.id === editId) return false;
    if (s.day !== day) return false;
    const sStart = parseTimeToMinutes(s.start);
    let sEnd = parseTimeToMinutes(s.end);
    if (sEnd <= sStart) sEnd += 24 * 60;
    return Math.max(curStartMins, sStart) < Math.min(curEndMins, sEnd);
  });

  if (overlappingShift) {
    const confirmSave = await showConfirmDialog({
      title: t('confirm_overlap_title', 'Trùng ca làm'),
      message: t('confirm_shift_overlap', 'Ca làm bị trùng khung giờ với ca khác trong ngày.'),
      details: `${getLocalizedShiftType(overlappingShift.type)}: ${overlappingShift.start} – ${overlappingShift.end}`,
      confirmText: t('btn_continue_save', 'Lưu'),
      isDanger: false,
      isWarning: true,
      iconType: 'warning'
    });
    if (!confirmSave) return;
  }

  if (workplace) {
    if (!Array.isArray(state.settings.workplaces)) state.settings.workplaces = [];
    if (!state.settings.workplaces.includes(workplace)) {
      state.settings.workplaces.push(workplace);
      saveSettings();
    }
  }

  const rateInput = document.getElementById('shiftRateInput');
  const shiftRate = (rateInput && rateInput.value.trim())
    ? parseWpRate(rateInput.value)
    : getShiftRate({ workplace });

  if (editId) {
    const index = week.shifts.findIndex(s => s.id === editId);
    if (index !== -1) {
      week.shifts[index] = {
        ...week.shifts[index],
        day,
        type,
        start,
        end,
        breakMinutes,
        otRate,
        allowance,
        deduction,
        hours,
        workplace,
        rate: shiftRate,
        note
      };
      showToast(t('toast_shift_updated', 'Đã cập nhật ca làm'));
    }
  } else {
    const newShift = {
      id: `s-${Date.now()}`,
      day,
      type,
      start,
      end,
      breakMinutes,
      otRate,
      allowance,
      deduction,
      hours,
      workplace,
      rate: shiftRate,
      note
    };
    week.shifts.push(newShift);
    showToast(t('toast_shift_added', 'Đã thêm ca làm việc mới'));
  }

  week.shifts = sortShiftsChronologically(week.shifts);
  triggerHaptic('success');
  saveWeeks();
  closeModal('shiftModal');
  triggerAppRender();
};

let lastDeletedShiftRecord = null;

export const deleteShift = (shiftId) => {
  const week = getCurrentWeek();
  if (!week) return;

  const shiftIndex = week.shifts.findIndex(s => s.id === shiftId);
  if (shiftIndex === -1) return;
  const removedShift = week.shifts[shiftIndex];

  triggerHaptic('danger');
  week.shifts.splice(shiftIndex, 1);
  saveWeeks();
  triggerAppRender();

  lastDeletedShiftRecord = {
    weekId: week.id,
    shift: removedShift,
    index: shiftIndex
  };

  const delMsg = `${t('toast_shift_deleted', 'Đã xóa ca')} ${getLocalizedDayName(removedShift.day)} (${getLocalizedShiftType(removedShift.type)})`;
  showToastWithAction(delMsg, t('btn_undo', 'Hoàn tác'), () => {
    undoLastDeleteShift();
  }, 8000);
};

export const undoLastDeleteShift = () => {
  if (!lastDeletedShiftRecord) return;
  triggerHaptic('medium');
  const { weekId, shift, index } = lastDeletedShiftRecord;
  const targetWeek = state.weeks.find(w => w.id === weekId);
  if (!targetWeek) {
    showToast(t('toast_cannot_restore_week', 'Không tìm thấy tuần để khôi phục'));
    return;
  }
  if (typeof index === 'number' && index >= 0 && index <= targetWeek.shifts.length) {
    targetWeek.shifts.splice(index, 0, shift);
  } else {
    targetWeek.shifts.push(shift);
  }
  lastDeletedShiftRecord = null;
  saveWeeks();
  triggerAppRender();
  showToast(`${t('toast_shift_restored', 'Đã khôi phục ca làm việc.')} ${getLocalizedDayName(shift.day)} (${getLocalizedShiftType(shift.type)})`);
};

export const createNewWeek = () => {
  const nextNum = state.weeks.length + 1;
  const newWeekId = `week-${Date.now()}`;
  const newWeekName = `Tuần ${nextNum}`;

  let newStartDate = getMondayDate(new Date());
  if (state.weeks.length > 0) {
    const lastWeek = state.weeks[state.weeks.length - 1];
    if (lastWeek && lastWeek.startDate) {
      const parts = lastWeek.startDate.split('-');
      if (parts.length === 3) {
        const nextMon = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        nextMon.setDate(nextMon.getDate() + 7);
        newStartDate = getMondayDate(nextMon);
      }
    }
  }

  const newWeek = {
    id: newWeekId,
    name: newWeekName,
    startDate: newStartDate,
    shifts: []
  };

  state.weeks.push(newWeek);
  state.currentWeekId = newWeekId;
  saveWeeks();
  triggerAppRender();
  showToast(`Đã tạo ${newWeekName}`);
};

export const openEditWeekModal = () => {
  const week = getCurrentWeek();
  if (!week) return;
  const modal = document.getElementById('editWeekModal');
  clearFieldErrors(modal);

  document.getElementById('editWeekNameInput').value = week.name;
  const curStart = week.startDate || getMondayDate(new Date());
  const parsedStart = parseSmartDate(curStart);
  document.getElementById('editWeekStartDateInput').value = parsedStart ? parsedStart.display : curStart;
  const editRateInput = document.getElementById('editWeekRateInput');
  if (editRateInput) editRateInput.value = week.rate || 0;

  const btnDel = document.getElementById('btnDeleteCurrentWeekInModal');
  if (btnDel) {
    const isOnly = !state.weeks || state.weeks.length <= 1;
    btnDel.style.display = isOnly ? 'none' : 'inline-flex';
    btnDel.disabled = isOnly;
    btnDel.classList.toggle('is-disabled', isOnly);
    btnDel.title = isOnly ? 'Không thể xóa tuần duy nhất' : t('btn_delete_week', 'Xóa tuần');
  }

  document.getElementById('editWeekModal').style.display = 'flex';
};

export const saveWeekMeta = (e) => {
  e.preventDefault();
  const week = getCurrentWeek();
  if (!week) return;

  const newName = document.getElementById('editWeekNameInput').value.trim();
  const rawStartDate = document.getElementById('editWeekStartDateInput').value.trim();
  const parsedStart = parseSmartDate(rawStartDate);
  if (!newName) {
    triggerFieldError('editWeekNameInput');
    showToast('Vui lòng nhập tên tuần');
    return;
  }
  if (!parsedStart) {
    triggerFieldError('editWeekStartDateInput');
    showToast('Ngày bắt đầu không hợp lệ');
    return;
  }
  const editRateInput = document.getElementById('editWeekRateInput');
  if (editRateInput) {
    const newRate = Number(editRateInput.value);
    if (!isNaN(newRate) && newRate >= 0) week.rate = newRate;
  }

  if (newName) week.name = newName;
  week.startDate = parsedStart.iso;

  saveWeeks();
  closeModal('editWeekModal');
  triggerAppRender();
  showToast('Đã cập nhật thông tin tuần');
};

let lastDeletedWeekRecord = null;

export const deleteCurrentWeek = async () => {
  const week = getCurrentWeek();
  if (!week) return;

  if (state.weeks.length <= 1) {
    await showAlertDialog({
      title: t('btn_delete_week', 'Xóa tuần'),
      message: t('alert_cannot_delete_only_week', 'Không thể xóa tuần duy nhất còn lại.'),
      isError: true,
      iconType: 'error'
    });
    return;
  }

  const confirmed = await showConfirmDialog({
    title: t('btn_delete_week', 'Xóa tuần làm'),
    message: t('confirm_delete_week', 'Xóa tuần này cùng toàn bộ ca làm đã ghi?'),
    details: `${getLocalizedWeekName(week.name)} • ${week.shifts.length} ${t('unit_shift', 'ca')}`,
    confirmText: t('btn_delete', 'Xóa'),
    isDanger: true,
    iconType: 'delete'
  });
  if (confirmed) {
    triggerHaptic('danger');
    const weekIndex = state.weeks.findIndex(w => w.id === week.id);
    const removedWeek = { ...week, shifts: [...week.shifts] };

    state.weeks = state.weeks.filter(w => w.id !== week.id);
    state.currentWeekId = state.weeks[state.weeks.length - 1].id;
    saveWeeks();
    closeModal('editWeekModal');
    triggerAppRender();

    lastDeletedWeekRecord = {
      week: removedWeek,
      index: weekIndex
    };

    showToastWithAction(`${t('toast_week_deleted', 'Đã xóa')} ${getLocalizedWeekName(removedWeek.name)}`, t('btn_undo', 'Hoàn tác'), () => {
      undoLastDeleteWeek();
    }, 8000);
  }
};

export const undoLastDeleteWeek = () => {
  if (!lastDeletedWeekRecord) return;
  triggerHaptic('medium');
  const { week, index } = lastDeletedWeekRecord;
  if (typeof index === 'number' && index >= 0 && index <= state.weeks.length) {
    state.weeks.splice(index, 0, week);
  } else {
    state.weeks.push(week);
  }
  state.currentWeekId = week.id;
  lastDeletedWeekRecord = null;
  saveWeeks();
  triggerAppRender();
  showToast(`Đã khôi phục ${week.name}.`);
};

export const navigateWeek = (direction) => {
  const currentIndex = state.weeks.findIndex(w => w.id === state.currentWeekId);
  if (currentIndex === -1) return;

  const nextIndex = currentIndex + direction;
  if (nextIndex >= 0 && nextIndex < state.weeks.length) {
    triggerHaptic('light');
    state.currentWeekId = state.weeks[nextIndex].id;
    localStorage.setItem('salary_tracker_current_week', state.currentWeekId);
    triggerAppRender();
  }
};

export const renderMonthlyReport = () => {
  const container = document.getElementById('monthlyReportsContainer');
  if (!container) return;
  container.innerHTML = '';

  const monthMap = {};

  state.weeks.forEach(week => {
    (week.shifts || []).forEach(shift => {
      const dObj = getShiftDateObj(week, shift.day);
      const mKey = dObj ? dObj.monthKey : 'unknown';
      let mLabel = '';
      if (dObj) {
        mLabel = `Tháng ${String(dObj.month).padStart(2, '0')}/${dObj.year}`;
      } else {
        mLabel = 'Không rõ thời gian';
      }

      if (!monthMap[mKey]) {
        monthMap[mKey] = {
          key: mKey,
          label: mLabel,
          totalHours: 0,
          totalEarnings: 0,
          shiftCount: 0,
          workplaces: {},
          weeks: {}
        };
      }

      const shiftHours = Number(shift.hours || 0);
      const shiftEarnings = getShiftEarnings(shift, week);
      const wp = shift.workplace || 'Chung';

      monthMap[mKey].totalHours += shiftHours;
      monthMap[mKey].totalEarnings += shiftEarnings;
      monthMap[mKey].shiftCount += 1;

      if (!monthMap[mKey].workplaces[wp]) {
        monthMap[mKey].workplaces[wp] = {
          name: wp,
          hours: 0,
          earnings: 0,
          count: 0
        };
      }
      monthMap[mKey].workplaces[wp].hours += shiftHours;
      monthMap[mKey].workplaces[wp].earnings += shiftEarnings;
      monthMap[mKey].workplaces[wp].count += 1;

      if (!monthMap[mKey].weeks[week.id]) {
        monthMap[mKey].weeks[week.id] = {
          id: week.id,
          name: week.name,
          startDate: week.startDate,
          weekObj: week,
          hours: 0,
          earnings: 0,
          shiftCount: 0
        };
      }
      monthMap[mKey].weeks[week.id].hours += shiftHours;
      monthMap[mKey].weeks[week.id].earnings += shiftEarnings;
      monthMap[mKey].weeks[week.id].shiftCount += 1;
    });
  });

  const monthKeys = Object.keys(monthMap).sort().reverse();

  if (monthKeys.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="padding: 2.25rem 1rem;">
        <div class="es-icon-ring" style="margin-bottom: 0.45rem;">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" width="22" height="22">
            <rect width="18" height="18" x="3" y="4" rx="2"></rect>
            <line x1="16" x2="16" y1="2" y2="6"></line>
            <line x1="8" x2="8" y1="2" y2="6"></line>
            <line x1="3" x2="21" y1="10" y2="10"></line>
          </svg>
        </div>
        <div class="empty-state-title font-sans">${t('empty_month_title', 'Chưa có dữ liệu tháng')}</div>
        <p class="empty-state-desc font-sans">${t('empty_month_desc', 'Thêm ca vào tuần để xem báo cáo tháng.')}</p>
      </div>
    `;
    return;
  }

  monthKeys.forEach(mKey => {
    const data = monthMap[mKey];
    const card = document.createElement('div');
    card.className = 'monthly-report-card';

    const wpList = Object.values(data.workplaces).sort((a, b) => b.earnings - a.earnings);
    const weekList = Object.values(data.weeks).sort((a, b) => {
      const dateA = a.startDate || '';
      const dateB = b.startDate || '';
      return dateB.localeCompare(dateA);
    });

    const avgEarnings = data.shiftCount > 0 ? Math.round(data.totalEarnings / data.shiftCount) : 0;
    const avgHours = data.shiftCount > 0 ? (data.totalHours / data.shiftCount).toFixed(1) : '0';

    let wpBreakdownHtml = '';
    if (wpList.length > 1) {
      wpBreakdownHtml = `
        <div class="monthly-workplaces-section">
          <div class="monthly-section-subhead font-sans">${t('lbl_month_dist', 'Phân bổ theo nơi làm')}</div>
          <div class="workplace-breakdown-list">
            ${wpList.map(wp => {
              const col = getWorkplaceColor(wp.name);
              const percent = data.totalEarnings > 0 ? Math.round((wp.earnings / data.totalEarnings) * 100) : 0;
              return `
                <div class="wb-item">
                  <div class="wb-header">
                    <div class="wb-name-group font-sans">
                      <span class="wb-color-dot" style="background:${col.fill};"></span>
                      <span>${escapeHtml(wp.name)}</span>
                      <span class="font-mono wb-percent" style="font-size:0.7rem;color:var(--text-dim);font-weight:400;">(${percent}%)</span>
                    </div>
                    <span class="wb-amount font-mono">${fmtCurrency(wp.earnings)}</span>
                  </div>
                  <div class="wb-bar-track">
                    <div class="wb-bar-fill" style="width:${percent}%;background:${col.fill};"></div>
                  </div>
                  <div class="wb-sub font-mono">${wp.count} ca • ${wp.hours.toFixed(1)}h</div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    let weeksBreakdownHtml = '';
    if (weekList.length > 0) {
      weeksBreakdownHtml = `
        <div class="monthly-weeks-section">
          <div class="monthly-section-subhead font-sans">${t('lbl_month_weeks', 'Chi tiết các tuần')}</div>
          <div class="monthly-weeks-list">
            ${weekList.map(w => {
              const dateRange = getWeekDateRangeDisplay(w.weekObj);
              return `
                <div class="monthly-week-row" data-jump-week="${w.id}" title="${t('view_this_week', 'Xem tuần này')}">
                  <div class="mw-left">
                    <span class="mw-name font-sans">${escapeHtml(w.name)}</span>
                    ${dateRange ? `<span class="mw-range font-mono">${dateRange}</span>` : ''}
                  </div>
                  <div class="mw-right">
                    <span class="mw-meta font-mono">${w.shiftCount} ca • ${fmtHours(w.hours)}</span>
                    <span class="mw-earnings font-mono">${fmtCurrency(w.earnings)}</span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    card.innerHTML = `
      <div class="monthly-card-header">
        <div class="monthly-header-left">
          <span class="monthly-title-text font-sans">${data.label}</span>
          <span class="monthly-title-meta font-mono">${data.shiftCount} ca • ${fmtHours(data.totalHours)}</span>
        </div>
        <div class="monthly-header-right">
          <span class="monthly-total-label font-sans">${t('lbl_total_income', 'Tổng thu nhập')}</span>
          <span class="monthly-total-val font-mono">${fmtCurrency(data.totalEarnings)}</span>
        </div>
      </div>

      <div class="monthly-summary-strip">
        <div class="mss-item">
          <span class="mss-label font-sans">${t('lbl_avg_per_shift', 'Trung bình / ca')}</span>
          <span class="mss-val font-mono text-money">${fmtCurrency(avgEarnings)} <span class="mss-sub font-mono">(${avgHours}h)</span></span>
        </div>
        <div class="mss-item">
          <span class="mss-label font-sans">${t('lbl_workplace', 'Cơ sở làm việc')}</span>
          <span class="mss-val font-sans">${wpList.length === 1 ? escapeHtml(wpList[0].name) : `${wpList.length} cơ sở`}</span>
        </div>
      </div>

      ${weeksBreakdownHtml}
      ${wpBreakdownHtml}
    `;

    card.querySelectorAll('[data-jump-week]').forEach(el => {
      el.addEventListener('click', () => {
        const targetId = el.getAttribute('data-jump-week');
        if (targetId) {
          state.currentWeekId = targetId;
          closeModal('allWeeksModal');
          triggerAppRender();
        }
      });
    });

    container.appendChild(card);
  });
};

export const switchSummaryTab = (tab, skipStretch = false) => {
  const btnAnalytics = document.getElementById('tabBtnSummaryAnalytics');
  const btnTable = document.getElementById('tabBtnSummaryTable');
  const btnMonthly = document.getElementById('tabBtnSummaryMonthly');
  const paneAnalytics = document.getElementById('summaryTabPaneAnalytics');
  const paneTable = document.getElementById('summaryTabPaneTable');
  const paneMonthly = document.getElementById('summaryTabPaneMonthly');

  [btnAnalytics, btnTable, btnMonthly].forEach(b => { if (b) b.classList.remove('active'); });
  [paneAnalytics, paneTable, paneMonthly].forEach(p => { if (p) p.style.display = 'none'; });

  if (tab === 'analytics') {
    if (btnAnalytics) btnAnalytics.classList.add('active');
    if (paneAnalytics) paneAnalytics.style.display = 'flex';
    renderAnalyticsDashboard();
    const timePills = document.querySelector('.stats-time-pills');
    if (timePills) {
      requestAnimationFrame(() => {
        syncSlimeGlider(timePills, true);
      });
    }
  } else if (tab === 'monthly') {
    if (btnMonthly) btnMonthly.classList.add('active');
    if (paneMonthly) paneMonthly.style.display = 'flex';
    renderMonthlyReport();
  } else {
    if (btnTable) btnTable.classList.add('active');
    if (paneTable) paneTable.style.display = 'flex';
  }

  const navBar = document.querySelector('.summary-tab-nav');
  if (navBar) {
    requestAnimationFrame(() => {
      syncSlimeGlider(navBar, skipStretch);
    });
  }
  if (!skipStretch) {
    triggerModalLiquidStretch(document.getElementById('allWeeksModal'));
  }
};

export const openAllWeeksModal = (initialTab = 'analytics') => {
  resetTimelineScrollFilter();
  let totalHours = 0;
  let totalEarnings = 0;
  let totalShifts = 0;

  const tbody = document.getElementById('allWeeksTableBody');
  tbody.innerHTML = '';

  state.weeks.forEach(week => {
    const weekHours = week.shifts.reduce((acc, s) => acc + Number(s.hours || 0), 0);
    const weekEarnings = calculateWeekTotalSalary(week);
    const weekShifts = week.shifts.length;

    totalHours += weekHours;
    totalEarnings += weekEarnings;
    totalShifts += weekShifts;

    const isCurrent = state.currentWeekId === week.id;
    const dateRange = getWeekDateRangeDisplay(week);
    const tr = document.createElement('tr');
    tr.className = isCurrent ? 'is-current-week' : '';
    tr.innerHTML = `
      <td class="col-week">
        <div class="table-week-cell">
          <span class="table-week-title">${escapeHtml(week.name)}</span>
          ${dateRange ? `<span class="table-week-dates font-mono">${dateRange}</span>` : ''}
        </div>
      </td>
      <td class="col-shifts-desktop font-mono">${weekShifts} ca</td>
      <td class="col-hours-desktop font-mono">${weekHours.toFixed(2)} h</td>
      <td class="col-income text-bold-dark text-money font-mono">${fmtCurrency(weekEarnings)}</td>
      <td class="col-metrics-mobile font-mono">${weekShifts} ca • ${weekHours.toFixed(2)} h</td>
      <td class="col-actions">
        <div class="table-actions">
          ${isCurrent ? `
            <button type="button" class="btn-table-action btn-table-current" disabled title="${t('week_currently_selected', 'Tuần đang chọn')}" aria-label="${t('week_currently_selected', 'Tuần đang chọn')}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" width="14" height="14">
                <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"></path>
                <circle cx="12" cy="12" r="3"></circle>
              </svg>
            </button>
          ` : `
            <button type="button" class="btn-table-action btn-table-view" data-jump-week="${week.id}" title="${t('view_this_week', 'Xem tuần này')}" aria-label="${t('view_this_week', 'Xem tuần này')}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" width="14" height="14">
                <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"></path>
                <circle cx="12" cy="12" r="3"></circle>
              </svg>
            </button>
          `}
          ${state.weeks.length > 1 ? `
            <button type="button" class="btn-table-action btn-table-delete" data-delete-week="${week.id}" title="${t('btn_delete_week', 'Xóa tuần')} ${escapeHtml(getLocalizedWeekName(week.name))}" aria-label="${t('btn_delete_week', 'Xóa tuần')}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" width="13" height="13">
                <path d="M3 6h18"></path>
                <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
                <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
                <line x1="10" x2="10" y1="11" y2="17"></line>
                <line x1="14" x2="14" y1="11" y2="17"></line>
              </svg>
            </button>
          ` : ''}
        </div>
      </td>
    `;

    const btnJump = tr.querySelector(`[data-jump-week="${week.id}"]`);
    if (btnJump) {
      btnJump.addEventListener('click', () => {
        state.currentWeekId = week.id;
        closeModal('allWeeksModal');
        triggerAppRender();
      });
    }

    const btnDelWeekRow = tr.querySelector(`[data-delete-week="${week.id}"]`);
    if (btnDelWeekRow) {
      btnDelWeekRow.addEventListener('click', async () => {
        if (state.weeks.length <= 1) {
          await showAlertDialog({
            title: t('btn_delete_week', 'Xóa tuần'),
            message: t('alert_cannot_delete_only_week', 'Không thể xóa tuần duy nhất còn lại.'),
            isError: true,
            iconType: 'error'
          });
          return;
        }
      const confirmed = await showConfirmDialog({
        title: t('btn_delete_week', 'Xóa tuần làm'),
        message: t('confirm_delete_week', 'Xóa tuần này cùng toàn bộ ca làm đã ghi?'),
        details: `${getLocalizedWeekName(week.name)} • ${week.shifts.length} ${t('unit_shift', 'ca')}`,
        confirmText: t('btn_delete', 'Xóa'),
        isDanger: true,
        iconType: 'delete'
      });
      if (confirmed) {
        state.weeks = state.weeks.filter(w => w.id !== week.id);
        if (state.currentWeekId === week.id) {
          state.currentWeekId = state.weeks[state.weeks.length - 1].id;
        }
        saveWeeks();
        triggerAppRender();
        openAllWeeksModal('table');
        showToast(`Đã xóa ${week.name}`);
      }
    });
  }

  tbody.appendChild(tr);
  });

  const elTotalEarnings = document.getElementById('allTimeTotalEarnings');
  if (elTotalEarnings) elTotalEarnings.textContent = fmtCurrency(totalEarnings);
  const elTotalHours = document.getElementById('allTimeTotalHours');
  if (elTotalHours) elTotalHours.textContent = fmtHours(totalHours);
  const elTotalShifts = document.getElementById('allTimeTotalShifts');
  if (elTotalShifts) elTotalShifts.textContent = `${totalShifts} ${t('unit_shift', 'ca')}`;
  const elAvgWeek = document.getElementById('allTimeAvgWeekEarnings');
  if (elAvgWeek) elAvgWeek.textContent = fmtCurrency(state.weeks.length > 0 ? totalEarnings / state.weeks.length : 0);

  const allWeeksModal = document.getElementById('allWeeksModal');
  allWeeksModal.style.display = 'flex';
  switchSummaryTab(initialTab, true);
  const resetAnalyticsScroll = () => {
    allWeeksModal.querySelectorAll('.modal-body, .analytics-scroll-area, .summary-tab-panel, #allWeeksTableWrap').forEach((el) => {
      el.scrollTop = 0;
    });
  };
  resetAnalyticsScroll();
  requestAnimationFrame(() => {
    resetAnalyticsScroll();
    const navBar = document.querySelector('.summary-tab-nav');
    if (navBar) syncSlimeGlider(navBar, true);
    const timePills = document.querySelector('.stats-time-pills');
    if (timePills) syncSlimeGlider(timePills, true);
  });
};

export const openAuthModal = (defaultTab = 'login') => {
  const modal = document.getElementById('authModal');
  if (!modal) return;

  switchAuthTab(defaultTab, true);
  clearAuthErrors();
  modal.style.display = 'flex';
  requestAnimationFrame(() => {
    const tabsRowEl = document.querySelector('.auth-tabs-row');
    if (tabsRowEl) syncSlimeGlider(tabsRowEl, true);
  });
};

export const openResetPasswordModal = () => {
  const modal = document.getElementById('resetPasswordModal');
  if (!modal) return;
  clearFieldErrors(modal);
  const form = document.getElementById('formResetPassword');
  if (form) form.reset();
  const errorEl = document.getElementById('resetPasswordError');
  if (errorEl) errorEl.style.display = 'none';
  const authModal = document.getElementById('authModal');
  if (authModal) authModal.style.display = 'none';
  const profileModal = document.getElementById('userProfileModal');
  if (profileModal) profileModal.style.display = 'none';
  modal.style.display = 'flex';
  setTimeout(() => {
    document.getElementById('resetNewPassword')?.focus();
  }, 100);
};

export const switchAuthTab = (tab, skipStretch = false) => {
  const btnLogin = document.getElementById('tabBtnLogin');
  const btnRegister = document.getElementById('tabBtnRegister');
  const formLogin = document.getElementById('formLogin');
  const formRegister = document.getElementById('formRegister');
  const formForgot = document.getElementById('formForgotPassword');
  const tabsRow = document.querySelector('.auth-tabs-row');
  const oauthWrap = document.getElementById('authOauthWrap');
  const btnBackToLogin = document.getElementById('btnBackToLogin');
  const title = document.getElementById('authModalTitle');

  if (tab === 'login') {
    if (btnLogin) btnLogin.classList.add('active');
    if (btnRegister) btnRegister.classList.remove('active');
    if (tabsRow) tabsRow.style.display = 'flex';
    if (formLogin) formLogin.style.display = 'flex';
    if (formRegister) formRegister.style.display = 'none';
    if (formForgot) formForgot.style.display = 'none';
    if (oauthWrap) oauthWrap.style.display = 'flex';
    if (btnBackToLogin) btnBackToLogin.style.display = 'none';
    if (title) title.textContent = t('auth_tab_login', 'Đăng nhập tài khoản');
  } else if (tab === 'register') {
    if (btnRegister) btnRegister.classList.add('active');
    if (btnLogin) btnLogin.classList.remove('active');
    if (tabsRow) tabsRow.style.display = 'flex';
    if (formRegister) formRegister.style.display = 'flex';
    if (formLogin) formLogin.style.display = 'none';
    if (formForgot) formForgot.style.display = 'none';
    if (oauthWrap) oauthWrap.style.display = 'flex';
    if (btnBackToLogin) btnBackToLogin.style.display = 'none';
    if (title) title.textContent = t('auth_tab_register', 'Đăng ký tài khoản mới');
  } else if (tab === 'forgot') {
    if (tabsRow) tabsRow.style.display = 'none';
    if (formLogin) formLogin.style.display = 'none';
    if (formRegister) formRegister.style.display = 'none';
    if (formForgot) formForgot.style.display = 'flex';
    if (oauthWrap) oauthWrap.style.display = 'none';
    if (btnBackToLogin) btnBackToLogin.style.display = 'flex';
    if (title) title.textContent = t('auth_forgot_title', 'Khôi phục mật khẩu');
    document.getElementById('forgotEmail')?.focus();
  }
  clearAuthErrors();
  const tabsRowEl = document.querySelector('.auth-tabs-row');
  if (tabsRowEl && tabsRowEl.style.display !== 'none') {
    requestAnimationFrame(() => {
      syncSlimeGlider(tabsRowEl, skipStretch);
    });
  }
  if (!skipStretch) {
    triggerModalLiquidStretch(document.getElementById('authModal'));
  }
};

export const clearAuthErrors = () => {
  const loginErr = document.getElementById('loginError');
  const regErr = document.getElementById('regError');
  const forgotErr = document.getElementById('forgotError');
  const forgotSuccess = document.getElementById('forgotSuccess');
  const agreeBox = document.getElementById('authTermsAgreeBox');
  if (loginErr) { loginErr.style.display = 'none'; loginErr.textContent = ''; }
  if (regErr) { regErr.style.display = 'none'; regErr.textContent = ''; }
  if (forgotErr) { forgotErr.style.display = 'none'; forgotErr.textContent = ''; }
  if (forgotSuccess) { forgotSuccess.style.display = 'none'; forgotSuccess.textContent = ''; }
  if (agreeBox) { agreeBox.classList.remove('terms-error-shake'); }
  clearFieldErrors(document.getElementById('authModal'));
};

const applySelectedAvatar = (item, grid = document.getElementById('avatarPickerGrid')) => {
  if (!item) return;
  triggerHaptic('light');
  if (!state.settings) state.settings = {};
  state.settings.avatar = item.id;
  if (state.currentUser) {
    state.currentUser.avatar = item.id;
    try {
      const raw = localStorage.getItem('salary_tracker_cached_user');
      if (raw) {
        const u = JSON.parse(raw);
        u.avatar = item.id;
        localStorage.setItem('salary_tracker_cached_user', JSON.stringify(u));
      }
    } catch (_) {}
  }
  saveSettings();

  const avatarContent = document.getElementById('profileAvatarContent');
  if (avatarContent) avatarContent.innerHTML = item.svg;

  if (grid) {
    grid.querySelectorAll('.avatar-choice-btn').forEach(b => {
      b.classList.toggle('is-active', b.getAttribute('data-avatar-id') === item.id);
    });
  }

  updateHeaderAuthUI();
  showToast(t('toast_avatar_saved', 'Đã lưu ảnh đại diện.'), 'success');
};

export const renderAvatarPickerGrid = () => {
  const grid = document.getElementById('avatarPickerGrid');
  if (!grid) return;
  const currentAvatarId = state.currentUser?.avatar || state.settings?.avatar || 'default';
  grid.innerHTML = '';

  AVATARS.forEach((item, index) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `avatar-choice-btn${item.id === currentAvatarId ? ' is-active' : ''}`;
    btn.setAttribute('data-avatar-id', item.id);
    btn.setAttribute('title', item.name || ('Avatar ' + (index + 1)));
    btn.setAttribute('aria-label', item.name || ('Avatar ' + (index + 1)));
    btn.innerHTML = item.svg;

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      applySelectedAvatar(item, grid);
    });

    grid.appendChild(btn);
  });

  const btnRandom = document.getElementById('btnRandomAvatar');
  if (btnRandom && !btnRandom.dataset.bound) {
    btnRandom.dataset.bound = '1';
    btnRandom.addEventListener('click', (e) => {
      e.preventDefault();
      applySelectedAvatar(getRandomAvatar(), grid);
    });
  }
};

export const collapsePasswordSection = () => {
  const formChangePwd = document.getElementById('formChangePassword');
  const iconChevron = document.getElementById('iconChangePwdChevron');
  if (formChangePwd) {
    formChangePwd.classList.remove('is-expanded');
    setTimeout(() => {
      if (!formChangePwd.classList.contains('is-expanded')) {
        formChangePwd.style.display = 'none';
        formChangePwd.reset();
      }
    }, 280);
  }
  if (iconChevron) {
    iconChevron.style.transform = 'rotate(0deg)';
  }
  const changeMsg = document.getElementById('changePasswordMsg');
  if (changeMsg) {
    changeMsg.style.display = 'none';
    changeMsg.textContent = '';
  }
};

let isProfileWpEditMode = false;

export const updateProfileWorkplacesBadge = () => {
  const badge = document.getElementById('profileWpCountBadge');
  if (!badge) return;
  const count = (state.settings.workplaces || []).length;
  badge.textContent = `${count} ${t('unit_workplaces', 'nơi')}`;
};

const clearProfileWorkplaceMarquee = (container = document.getElementById('profileWpEditList')) => {
  if (!container) return;
  if (Array.isArray(container._wpMarqueeTimers)) {
    container._wpMarqueeTimers.forEach(id => clearTimeout(id));
  }
  container._wpMarqueeTimers = [];
};

export const collapseProfileWorkplacesEdit = () => {
  isProfileWpEditMode = false;
  clearProfileWorkplaceMarquee();
  const content = document.getElementById('profileWpContent');
  const chevron = document.getElementById('iconProfileWpChevron');
  if (content) {
    content.classList.remove('is-expanded');
    setTimeout(() => {
      if (!content.classList.contains('is-expanded')) {
        content.style.display = 'none';
      }
    }, 280);
  }
  if (chevron) {
    chevron.style.transform = 'rotate(0deg)';
  }
  updateProfileWorkplacesBadge();
};

export const closeProfileWorkplacesEditIfOpen = () => {
  if (isProfileWpEditMode) {
    collapseProfileWorkplacesEdit();
    saveSettings();
    triggerAppRender();
  }
};

export const collapseAvatarPicker = () => {
  const shelf = document.getElementById('avatarPickerShelf');
  if (shelf) {
    shelf.classList.remove('is-expanded');
    setTimeout(() => {
      if (!shelf.classList.contains('is-expanded')) {
        shelf.style.display = 'none';
      }
    }, 280);
  }
};

export const expandAvatarPicker = () => {
  collapsePasswordSection();
  closeProfileWorkplacesEditIfOpen();
  const shelf = document.getElementById('avatarPickerShelf');
  if (shelf) {
    shelf.style.display = 'flex';
    void shelf.offsetHeight;
    shelf.classList.add('is-expanded');
    triggerModalLiquidStretch(document.getElementById('userProfileModal'));
  }
};

export const expandPasswordSection = () => {
  collapseAvatarPicker();
  closeProfileWorkplacesEditIfOpen();
  const formChangePwd = document.getElementById('formChangePassword');
  const iconChevron = document.getElementById('iconChangePwdChevron');
  if (formChangePwd) {
    formChangePwd.style.display = 'flex';
    void formChangePwd.offsetHeight;
    formChangePwd.classList.add('is-expanded');
    triggerModalLiquidStretch(document.getElementById('userProfileModal'));
    setTimeout(() => {
      formChangePwd.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 120);
  }
  if (iconChevron) iconChevron.style.transform = 'rotate(180deg)';
};

export const expandProfileWorkplacesEdit = () => {
  collapseAvatarPicker();
  collapsePasswordSection();
  const viewWrap = document.getElementById('profileUsernameView');
  const editWrap = document.getElementById('profileUsernameEdit');
  if (viewWrap) viewWrap.style.display = 'inline-flex';
  if (editWrap) editWrap.style.display = 'none';

  isProfileWpEditMode = true;
  const content = document.getElementById('profileWpContent');
  const chevron = document.getElementById('iconProfileWpChevron');
  if (content) {
    content.style.display = 'flex';
    void content.offsetHeight;
    content.classList.add('is-expanded');
    triggerModalLiquidStretch(document.getElementById('userProfileModal'));
    setTimeout(() => {
      content.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 120);
  }
  if (chevron) {
    chevron.style.transform = 'rotate(180deg)';
  }

  const nameInput = document.getElementById('profileNewWpName');
  const rateInput = document.getElementById('profileNewWpRate');
  if (nameInput) nameInput.value = '';
  if (rateInput) rateInput.value = '';

  renderProfileWorkplacesEditList();
  updateProfileWorkplacesBadge();
};

const scheduleProfileWorkplaceMarquee = (container) => {
  if (!container) return;
  clearProfileWorkplaceMarquee(container);

  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return;
  }

  const startTimer = setTimeout(() => {
    if (!container.isConnected) return;
    container.querySelectorAll('.profile-wp-edit-name').forEach((el) => {
      const inner = el.querySelector('.profile-wp-edit-name-inner');
      if (!inner) return;
      const overflow = Math.ceil(el.scrollWidth - el.clientWidth);
      if (overflow <= 2) return;

      const durationMs = Math.min(6000, Math.max(1400, Math.round((overflow / 36) * 1000)));
      el.style.setProperty('--wp-slide-ms', `${durationMs}ms`);

      const runCycle = () => {
        if (!el.isConnected) return;
        el.classList.remove('is-marquee-sliding');
        el.style.setProperty('--wp-slide-x', '0px');

        const t1 = setTimeout(() => {
          if (!el.isConnected) return;
          el.classList.add('is-marquee-sliding');
          void inner.offsetWidth;
          requestAnimationFrame(() => {
            if (!el.isConnected) return;
            el.style.setProperty('--wp-slide-x', `-${overflow + 4}px`);
          });

          const t2 = setTimeout(() => {
            if (!el.isConnected) return;
            el.style.setProperty('--wp-slide-x', '0px');

            const t3 = setTimeout(() => {
              if (!el.isConnected) return;
              el.classList.remove('is-marquee-sliding');
              runCycle();
            }, durationMs + 220);
            container._wpMarqueeTimers.push(t3);
          }, durationMs + 1200);
          container._wpMarqueeTimers.push(t2);
        }, 1800);
        container._wpMarqueeTimers.push(t1);
      };

      runCycle();
    });
  }, 160);
  container._wpMarqueeTimers.push(startTimer);
};

export const freezePastShiftsRate = (workplaceName, rateToFreeze) => {
  if (!workplaceName || rateToFreeze == null) return;
  const numRate = Number(rateToFreeze);
  if (isNaN(numRate) || numRate < 0) return;
  let changed = false;
  if (Array.isArray(state.weeks)) {
    state.weeks.forEach(w => {
      if (Array.isArray(w.shifts)) {
        w.shifts.forEach(s => {
          if (s.workplace === workplaceName) {
            if (s.rate === undefined || s.rate === null || s.rate === '') {
              s.rate = numRate;
              changed = true;
            }
          }
        });
      }
    });
  }
  if (changed) {
    saveWeeks();
  }
};

export const renderProfileWorkplacesEditList = () => {
  const container = document.getElementById('profileWpEditList');
  if (!container) return;
  clearProfileWorkplaceMarquee(container);
  container.innerHTML = '';
  normalizeWorkplacesAndRates();

  const workplaces = state.settings.workplaces || [];
  const defWp = getDefaultWorkplace();
  const hasMultiple = workplaces.length > 1;

  if (workplaces.length === 0) {
    container.innerHTML = `
      <div class="swq-empty-card font-sans">
        ${t('empty_workplaces_hint', 'Chưa có nơi làm việc nào')}
      </div>
    `;
    return;
  }

  workplaces.forEach((wp, idx) => {
    const wpCol = getWorkplaceColor(wp);
    const rate = (state.settings.workplaceRates && state.settings.workplaceRates[wp] !== undefined)
      ? state.settings.workplaceRates[wp]
      : '';
    const isDefault = (wp === defWp);

    const card = document.createElement('div');
    card.className = `profile-wp-edit-item ${isDefault ? 'is-default-item' : ''}`;
    card.dataset.wp = wp;
    card.innerHTML = `
      <div class="profile-wp-edit-left">
        <span class="profile-wp-dot" style="background-color: ${wpCol.fill};"></span>
        <span class="profile-wp-edit-name font-sans"><span class="profile-wp-edit-name-inner">${escapeHtml(wp)}</span></span>
        ${isDefault ? `<span class="profile-wp-tag-default font-mono">${t('tag_default_workplace', 'Mặc định')}</span>` : ''}
      </div>
      <div class="profile-wp-edit-right">
        <div class="profile-wp-rate-input-wrap">
          <input type="text" inputmode="numeric" class="form-input profile-wp-rate-input font-mono" data-p-rate="${escapeHtml(wp)}" value="${formatWpRateDisplay(rate)}" placeholder="25.000" autocomplete="off" title="${t('workplace_rate', 'Đơn giá')}">
          <span class="profile-wp-rate-tag font-mono">đ/h</span>
        </div>
        <div class="profile-wp-edit-actions">
          ${hasMultiple && !isDefault ? `
            <button type="button" class="profile-wp-icon-btn btn-set-default-wp" data-p-set-default="${escapeHtml(wp)}" title="${t('btn_set_default_wp', 'Đặt làm nơi làm việc mặc định')}" aria-label="${t('btn_set_default_wp', 'Đặt làm nơi làm việc mặc định')}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="12" height="12">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
              </svg>
            </button>
          ` : ''}
          <button type="button" class="profile-wp-icon-btn btn-p-rename-wp" data-p-rename="${idx}" title="${t('btn_rename_wp', 'Đổi tên')}" aria-label="Đổi tên">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="12" height="12">
              <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"></path>
              <path d="m15 5 4 4"></path>
            </svg>
          </button>
          <button type="button" class="profile-wp-icon-btn is-danger ${hasMultiple ? 'btn-p-del-wp' : 'is-disabled'}" ${hasMultiple ? `data-p-del="${idx}"` : 'disabled aria-disabled="true"'} title="${hasMultiple ? t('btn_delete_wp', 'Xóa nơi làm') : 'Cần có ít nhất một nơi làm việc'}" aria-label="Xóa">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="12" height="12">
              <path d="M3 6h18"></path>
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
            </svg>
          </button>
        </div>
      </div>
    `;

    const renameBtn = card.querySelector('[data-p-rename]');
    if (renameBtn) {
      renameBtn.addEventListener('click', () => {
        triggerHaptic('light');
        card.innerHTML = `
          <div class="profile-wp-rename-row">
            <input type="text" class="form-input profile-wp-rename-input font-sans" value="${escapeHtml(wp)}" placeholder="${t('ph_workplace_name', 'Tên nơi làm')}" autocomplete="off">
            <button type="button" class="btn-action-primary profile-wp-rename-btn btn-save-p-rename" title="${t('btn_save', 'Lưu')}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" width="12" height="12">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
            </button>
            <button type="button" class="btn-morphic profile-wp-rename-btn btn-cancel-p-rename" title="${t('btn_cancel', 'Hủy')}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="12" height="12">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>
        `;

        const renameInput = card.querySelector('.profile-wp-rename-input');
        if (renameInput) {
          renameInput.focus();
          renameInput.select();
        }

        const handleSaveRename = () => {
          const newName = (renameInput?.value || '').trim();
          if (!newName) {
            triggerFieldError(renameInput);
            showToast(t('warn_wp_name_empty', 'Chưa nhập tên nơi làm việc.'));
            return;
          }
          if (newName === wp) {
            renderProfileWorkplacesEditList();
            return;
          }
          if (state.settings.workplaces.some(w => w.toLowerCase() === newName.toLowerCase() && w !== wp)) {
            triggerFieldError(renameInput);
            showToast(t('warn_wp_exists', 'Tên nơi làm việc này đã tồn tại.'));
            return;
          }

          const currentRate = state.settings.workplaceRates?.[wp] ?? 25000;
          freezePastShiftsRate(wp, currentRate);
          state.settings.workplaces[idx] = newName;
          if (!state.settings.workplaceRates) state.settings.workplaceRates = {};
          state.settings.workplaceRates[newName] = currentRate;
          delete state.settings.workplaceRates[wp];

          if (state.settings.defaultWorkplace === wp) {
            state.settings.defaultWorkplace = newName;
          }

          state.weeks.forEach(w => {
            if (Array.isArray(w.shifts)) {
              w.shifts.forEach(s => {
                if (s.workplace === wp) {
                  s.workplace = newName;
                }
              });
            }
          });

          saveSettings();
          saveWeeks();
          renderProfileWorkplacesEditList();
          updateWorkplaceInputOptions(newName);
          updateModalComputedPreview();
          triggerAppRender();
          triggerHaptic('medium');
          showToast(`Đã đổi tên thành "${newName}"`);
        };

        card.querySelector('.btn-save-p-rename')?.addEventListener('click', handleSaveRename);
        card.querySelector('.btn-cancel-p-rename')?.addEventListener('click', () => {
          triggerHaptic('light');
          renderProfileWorkplacesEditList();
        });

        renameInput?.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            handleSaveRename();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            triggerHaptic('light');
            renderProfileWorkplacesEditList();
          }
        });
      });
    }

    const setDefaultBtn = card.querySelector('[data-p-set-default]');
    if (setDefaultBtn) {
      setDefaultBtn.addEventListener('click', () => {
        triggerHaptic('medium');
        state.settings.defaultWorkplace = wp;
        saveSettings();
        renderProfileWorkplacesEditList();
        updateWorkplaceInputOptions(wp);
        updateModalComputedPreview();
        triggerAppRender();
        showToast(`Đã đặt "${wp}" làm nơi làm việc mặc định`);
      });
    }

    const delBtn = card.querySelector('[data-p-del]');
    if (delBtn) {
      delBtn.addEventListener('click', async () => {
        triggerHaptic('light');
        if (state.settings.workplaces.length <= 1) {
          showToast(t('warn_cannot_delete_last_wp', 'Cần giữ lại ít nhất 1 cơ sở làm việc. Bạn có thể nhấn đổi tên.'));
          return;
        }
        const confirmed = await showConfirmDialog({
          title: t('btn_delete_wp', 'Xóa cơ sở'),
          message: t('confirm_delete_wp', 'Xóa cơ sở làm việc khỏi danh sách?'),
          details: wp,
          confirmText: t('btn_delete', 'Xóa'),
          isDanger: true,
          iconType: 'delete'
        });
        if (!confirmed) return;
        const removed = state.settings.workplaces.splice(idx, 1)[0];
        if (state.settings.workplaceRates && state.settings.workplaceRates[removed] !== undefined) {
          delete state.settings.workplaceRates[removed];
        }
        if (state.settings.defaultWorkplace === removed) {
          state.settings.defaultWorkplace = state.settings.workplaces[0] || 'Mặc định';
        }
        if (Array.isArray(state.weeks)) {
          state.weeks.forEach(w => {
            if (Array.isArray(w.shifts)) {
              w.shifts.forEach(s => {
                if (s.workplace === removed) {
                  s.workplace = state.settings.defaultWorkplace;
                }
              });
            }
          });
          saveWeeks();
        }
        saveSettings();
        renderProfileWorkplacesEditList();
        updateProfileWorkplacesBadge();
        updateWorkplaceInputOptions();
        updateModalComputedPreview();
        triggerAppRender();
        triggerHaptic('medium');
        showToast(`Đã xóa nơi làm: ${removed}`);
      });
    }

    const rateInput = card.querySelector('.profile-wp-rate-input');
    if (rateInput) {
      let prevRateVal = '';
      let baselineRate = state.settings.workplaceRates?.[wp] ?? 25000;
      let hasFrozen = false;
      rateInput.addEventListener('focus', (e) => {
        prevRateVal = e.target.value.trim();
        baselineRate = state.settings.workplaceRates?.[wp] ?? 25000;
        hasFrozen = false;
      });

      bindNumericFormatInput(rateInput, {
        emptyOnZeroBlur: false,
        onValueChange: (val) => {
          if (!hasFrozen && val !== baselineRate) {
            freezePastShiftsRate(wp, baselineRate);
            hasFrozen = true;
          }
          if (!state.settings.workplaceRates) state.settings.workplaceRates = {};
          state.settings.workplaceRates[wp] = val;
          saveSettings();
          updateModalComputedPreview();
          triggerAppRender();
        },
        onBlurChange: (val, formatted) => {
          if (!hasFrozen && val !== baselineRate) {
            freezePastShiftsRate(wp, baselineRate);
            hasFrozen = true;
          }
          if (!state.settings.workplaceRates) state.settings.workplaceRates = {};
          state.settings.workplaceRates[wp] = val;
          saveSettings();
          updateModalComputedPreview();
          triggerAppRender();
          if (formatted !== prevRateVal && prevRateVal !== '') {
            showToast(`Đã cập nhật đơn giá "${wp}": ${formatted} đ/h`);
          }
        }
      });

      rateInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          rateInput.blur();
        }
      });
    }

    container.appendChild(card);
  });

  scheduleProfileWorkplaceMarquee(container);
};

export const addWorkplaceFromProfile = () => {
  if (!state.currentUser && state.settings.workplaces && state.settings.workplaces.length >= 1) {
    showToast('Vui lòng đăng nhập để thêm từ 2 cơ sở làm việc');
    closeModal('userProfileModal');
    openAuthModal('login');
    return;
  }
  const nameInput = document.getElementById('profileNewWpName');
  const rateInput = document.getElementById('profileNewWpRate');
  if (!nameInput) return;
  const val = nameInput.value.trim();
  if (!val) {
    triggerFieldError(nameInput);
    showToast(t('warn_wp_name_empty', 'Chưa nhập tên nơi làm việc.'));
    return;
  }
  normalizeWorkplacesAndRates();
  if (state.settings.workplaces.some(w => w.toLowerCase() === val.toLowerCase())) {
    triggerFieldError(nameInput);
    showToast(t('warn_wp_exists', 'Tên nơi làm việc này đã tồn tại.'));
    return;
  }

  const isFirst = state.settings.workplaces.length === 0;
  state.settings.workplaces.push(val);
  if (isFirst || !state.settings.defaultWorkplace) {
    state.settings.defaultWorkplace = val;
  }

  const customRate = (rateInput && rateInput.value.trim()) ? parseWpRate(rateInput.value) : 25000;
  if (!state.settings.workplaceRates) state.settings.workplaceRates = {};
  state.settings.workplaceRates[val] = customRate;

  saveSettings();
  nameInput.value = '';
  if (rateInput) rateInput.value = '';
  nameInput.blur();
  if (rateInput) rateInput.blur();

  renderProfileWorkplacesEditList();
  updateProfileWorkplacesBadge();
  const editList = document.getElementById('profileWpEditList');
  if (editList) {
    editList.scrollTop = editList.scrollHeight;
  }
  updateWorkplaceInputOptions(val);
  updateModalComputedPreview();
  triggerAppRender();
  triggerHaptic('medium');
  showToast(`Đã thêm nơi làm việc: ${val}`);
};

export const openUserProfileModal = () => {
  const modal = document.getElementById('userProfileModal');
  if (!modal) return;

  const isGuest = !state.currentUser;
  const headerTitle = modal.querySelector('.modal-title');
  const headerSubtitle = modal.querySelector('.modal-subtitle');
  const headerCard = modal.querySelector('.profile-header-card');
  const statsCard = modal.querySelector('.profile-stats-card');
  const pwdBox = modal.querySelector('.profile-change-pwd-box');
  const modalFooter = modal.querySelector('.modal-footer');

  if (headerTitle) {
    headerTitle.textContent = isGuest ? 'Cơ sở và Đơn giá' : t('profile_title', 'Hồ sơ người dùng');
  }
  if (headerSubtitle) {
    headerSubtitle.textContent = isGuest ? 'Tùy chỉnh tên nơi làm và đơn giá theo giờ' : 'Tài khoản và đổi mật khẩu';
  }
  if (headerCard) headerCard.style.display = isGuest ? 'none' : '';
  if (statsCard) statsCard.style.display = isGuest ? 'none' : '';
  if (modalFooter) modalFooter.style.display = isGuest ? 'none' : '';

  collapseAvatarPicker();
  collapsePasswordSection();
  collapseProfileWorkplacesEdit();

  if (!isGuest) {
    let username = state.currentUser.username || 'user';
    if (username.includes(' ') || !username.match(/^[a-zA-Z0-9_.-]+$/)) {
      if (state.currentUser?.email) {
        username = state.currentUser.email.split('@')[0].trim().replace(/\s+/g, '').toLowerCase();
        state.currentUser.username = username;
      }
    }
    const currentAvatarId = state.currentUser?.avatar || state.settings?.avatar || 'default';

    const avatarContent = document.getElementById('profileAvatarContent');
    if (avatarContent) {
      avatarContent.innerHTML = getAvatarSvg(currentAvatarId);
    }

    document.getElementById('profileUsername').textContent = `@${username}`;
  }

  const viewWrap = document.getElementById('profileUsernameView');
  const editWrap = document.getElementById('profileUsernameEdit');
  const inputEl = document.getElementById('inputEditUsername');
  const profileUsernameEl = document.getElementById('profileUsername');
  const btnSaveUsername = document.getElementById('btnSaveUsername');
  const btnCancelUsername = document.getElementById('btnCancelUsername');

  const setUsernameViewMode = () => {
    if (viewWrap) viewWrap.style.display = 'inline-flex';
    if (editWrap) editWrap.style.display = 'none';
  };

  const setUsernameEditMode = () => {
    collapseAvatarPicker();
    collapsePasswordSection();
    closeProfileWorkplacesEditIfOpen();
    if (viewWrap) viewWrap.style.display = 'none';
    if (editWrap) {
      editWrap.style.display = 'flex';
      triggerModalLiquidStretch(document.getElementById('userProfileModal'));
      if (inputEl) {
        inputEl.value = state.currentUser?.username || '';
        requestAnimationFrame(() => {
          inputEl.focus();
          inputEl.select();
        });
      }
    }
  };

  setUsernameViewMode();

  renderAvatarPickerGrid();

  const avatarBadge = document.getElementById('profileAvatarBadge');
  if (avatarBadge) {
    avatarBadge.onclick = (e) => {
      e.preventDefault();
      triggerHaptic('light');
      const shelf = document.getElementById('avatarPickerShelf');
      const isClosed = !shelf || shelf.style.display === 'none';
      if (isClosed) {
        setUsernameViewMode();
        expandAvatarPicker();
      } else {
        collapseAvatarPicker();
      }
    };
  }

  const btnToggleChangePwd = document.getElementById('btnToggleChangePwdSection');
  if (btnToggleChangePwd) {
    btnToggleChangePwd.onclick = (e) => {
      e.preventDefault();
      triggerHaptic('light');
      const formChangePwd = document.getElementById('formChangePassword');
      const isClosed = !formChangePwd || formChangePwd.style.display === 'none';
      if (isClosed) {
        setUsernameViewMode();
        expandPasswordSection();
      } else {
        collapsePasswordSection();
      }
    };
  }

  const handleSaveUsername = async () => {
    if (!inputEl) return;
    const currentName = state.currentUser?.username || '';
    const rawVal = inputEl.value;
    if (!rawVal || !rawVal.trim()) {
      setUsernameViewMode();
      return;
    }
    const cleanName = rawVal.trim().replace(/\s+/g, '').toLowerCase();
    if (!cleanName) {
      setUsernameViewMode();
      return;
    }
    if (cleanName === currentName) {
      if (state.currentUser?.email) {
        setLocalEmailForUsername(cleanName, state.currentUser.email);
      }
      setUsernameViewMode();
      return;
    }
    triggerHaptic('medium');
    try {
      if (state.currentUser) {
        state.currentUser.username = cleanName;
        if (state.currentUser.email) {
          setLocalEmailForUsername(cleanName, state.currentUser.email);
        }
      }
      document.getElementById('profileUsername').textContent = `@${cleanName}`;
      updateHeaderAuthUI();
      setUsernameViewMode();
      if (supabaseClient && state.currentUser?.id) {
        try {
          await supabaseClient.auth.updateUser({
            data: { username: cleanName }
          });
        } catch (_) {}
        try {
          await supabaseClient.from('user_salary_data').update({
            username: cleanName,
            updated_at: new Date().toISOString()
          }).eq('user_id', state.currentUser.id);
        } catch (_) {}
      }
      try {
        const cached = localStorage.getItem('salary_tracker_cached_user');
        if (cached) {
          const parsed = JSON.parse(cached);
          parsed.username = cleanName;
          localStorage.setItem('salary_tracker_cached_user', JSON.stringify(parsed));
        }
      } catch (_) {}
      showToast(t('toast_username_updated', 'Đã cập nhật tên tài khoản: @{name}').replace('{name}', cleanName), 'success');
    } catch (err) {
      showToast(t('toast_username_error', 'Lỗi khi đổi tên tài khoản.'), 'error');
    }
  };

  if (profileUsernameEl) {
    profileUsernameEl.onclick = (e) => {
      e.preventDefault();
      triggerHaptic('light');
      setUsernameEditMode();
    };
  }

  if (btnSaveUsername) {
    btnSaveUsername.onclick = (e) => {
      e.preventDefault();
      handleSaveUsername();
    };
  }

  if (btnCancelUsername) {
    btnCancelUsername.onclick = (e) => {
      e.preventDefault();
      triggerHaptic('light');
      setUsernameViewMode();
    };
  }

  if (inputEl) {
    inputEl.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSaveUsername();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        triggerHaptic('light');
        setUsernameViewMode();
      }
    };
  }

  const totalWeeks = state.weeks.length;
  let totalShifts = 0;
  let totalHours = 0;
  state.weeks.forEach(w => {
    totalShifts += w.shifts.length;
    w.shifts.forEach(s => { totalHours += Number(s.hours || 0); });
  });

  document.getElementById('profileTotalWeeks').textContent = totalWeeks;
  document.getElementById('profileTotalShifts').textContent = totalShifts;
  document.getElementById('profileTotalHours').textContent = `${Math.round(totalHours)}h`;

  updateProfileWorkplacesBadge();

  const btnToggleWp = document.getElementById('btnToggleProfileWorkplaces');
  if (btnToggleWp) {
    btnToggleWp.onclick = (e) => {
      e.preventDefault();
      triggerHaptic('light');
      if (isProfileWpEditMode) {
        collapseProfileWorkplacesEdit();
        saveSettings();
        triggerAppRender();
      } else {
        setUsernameViewMode();
        expandProfileWorkplacesEdit();
      }
    };
  }

  const formProfileAddWp = document.getElementById('formProfileAddWp');
  if (formProfileAddWp) {
    formProfileAddWp.onsubmit = (e) => {
      e.preventDefault();
      addWorkplaceFromProfile();
      return false;
    };
  }

  const btnAddProfileWp = document.getElementById('btnProfileAddWp');
  if (btnAddProfileWp) {
    btnAddProfileWp.addEventListener('pointerdown', (e) => {
      e.preventDefault();
    });
    btnAddProfileWp.onclick = (e) => {
      e.preventDefault();
      addWorkplaceFromProfile();
    };
  }

  const pNewWpName = document.getElementById('profileNewWpName');
  if (pNewWpName) {
    pNewWpName.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addWorkplaceFromProfile();
      }
    };
  }

  const pNewWpRate = document.getElementById('profileNewWpRate');
  if (pNewWpRate) {
    bindNumericFormatInput(pNewWpRate, { emptyOnZeroBlur: true });
    pNewWpRate.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addWorkplaceFromProfile();
      }
    };
  }

  if (pwdBox) {
    pwdBox.style.display = isGuest ? 'none' : 'block';
  }
  if (!isGuest) {
    const hasPassword = Boolean(
      (state.currentUser?.email && state.currentUser.email.endsWith('@salary.app')) ||
      state.currentUser?.has_password ||
      state.currentUser?.user_metadata?.has_password ||
      (Array.isArray(state.currentUser?.identities) && state.currentUser.identities.some(i => i.provider === 'email')) ||
      (Array.isArray(state.currentUser?.app_metadata?.providers) && state.currentUser.app_metadata.providers.includes('email'))
    );
    const pwdTitle = document.getElementById('profileChangePwdTitle');
    if (pwdTitle) {
      pwdTitle.textContent = hasPassword ? t('profile_change_pw', 'Đổi mật khẩu') : t('profile_create_pw', 'Tạo mật khẩu');
    }
    const btnSubmitPwd = document.getElementById('btnSubmitChangePassword');
    if (btnSubmitPwd) {
      const lbl = hasPassword ? t('profile_change_pw', 'Đổi mật khẩu') : t('profile_create_pw', 'Tạo mật khẩu');
      btnSubmitPwd.title = lbl;
      btnSubmitPwd.setAttribute('aria-label', lbl);
    }

    const btnLinkGoogle = document.getElementById('btnLinkGoogleAccount');
    const badgeGoogle = document.getElementById('badgeGoogleLinked');
    const isGoogle = Boolean(state.currentUser?.email && !state.currentUser.email.endsWith('@salary.app'));
    const isGoogleLinked = isGoogle || (Array.isArray(state.currentUser?.identities) && state.currentUser.identities.some(i => i.provider === 'google'));
    if (btnLinkGoogle) {
      btnLinkGoogle.style.display = isGoogleLinked ? 'none' : 'inline-flex';
      btnLinkGoogle.onclick = (e) => {
        e.preventDefault();
        triggerHaptic('medium');
        handleLinkGoogleAccount();
      };
    }
    if (badgeGoogle) badgeGoogle.style.display = isGoogleLinked ? 'inline-flex' : 'none';
  }

  modal.style.display = 'flex';
  if (isGuest) {
    expandProfileWorkplacesEdit();
  }
};

export const setupPasswordToggles = () => {
  const PASSWORD_PAIRS = [
    ['regPassword', 'regPasswordConfirm'],
    ['resetNewPassword', 'resetConfirmPassword'],
    ['changeNewPassword', 'changeConfirmPassword']
  ];

  const copyPasswordText = async (inp) => {
    if (!inp) return;
    const start = inp.selectionStart;
    const end = inp.selectionEnd;
    const text = (start !== null && end !== null && start !== end) ? inp.value.slice(start, end) : inp.value;
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return;
      } catch (_) {}
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.top = '0';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
      document.execCommand('copy');
    } catch (_) {}
    document.body.removeChild(ta);
    inp.focus();
    if (start !== null && end !== null) {
      try {
        inp.setSelectionRange(start, end);
      } catch (_) {}
    }
  };

  document.querySelectorAll('input.input-has-eye, input[type="password"]').forEach(inp => {
    inp.addEventListener('copy', (e) => {
      const start = inp.selectionStart;
      const end = inp.selectionEnd;
      const text = (start !== null && end !== null && start !== end) ? inp.value.slice(start, end) : inp.value;
      if (text) {
        if (e.clipboardData) {
          e.preventDefault();
          e.clipboardData.setData('text/plain', text);
        }
        copyPasswordText(inp);
      }
    });
    inp.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'c' || e.key === 'C')) {
        copyPasswordText(inp);
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'x' || e.key === 'X')) {
        const start = inp.selectionStart;
        const end = inp.selectionEnd;
        const text = (start !== null && end !== null && start !== end) ? inp.value.slice(start, end) : inp.value;
        if (text) {
          copyPasswordText(inp);
          if (start !== null && end !== null && start !== end) {
            e.preventDefault();
            inp.value = inp.value.slice(0, start) + inp.value.slice(end);
            inp.setSelectionRange(start, start);
            inp.dispatchEvent(new Event('input', { bubbles: true }));
          }
        }
      }
    });
  });

  document.addEventListener('copy', (e) => {
    const active = document.activeElement;
    if (active && (active.type === 'password' || active.classList?.contains('input-has-eye'))) {
      const start = active.selectionStart;
      const end = active.selectionEnd;
      const text = (start !== null && end !== null && start !== end) ? active.value.slice(start, end) : active.value;
      if (text) {
        if (e.clipboardData) {
          e.preventDefault();
          e.clipboardData.setData('text/plain', text);
        }
        copyPasswordText(active);
      }
    }
  });

  document.querySelectorAll('.btn-toggle-pwd').forEach(btn => {
    btn.addEventListener('mousedown', (e) => {
      e.preventDefault();
    });
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
    });
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const targetId = btn.getAttribute('data-target');
      if (!targetId) return;
      const input = document.getElementById(targetId);
      if (!input) return;
      triggerHaptic('light');

      const pair = PASSWORD_PAIRS.find(p => p.includes(targetId));
      const targetIds = pair ? pair : [targetId];
      const willBeText = input.type === 'password';

      targetIds.forEach(id => {
        const inp = document.getElementById(id);
        const b = document.querySelector(`.btn-toggle-pwd[data-target="${id}"]`);
        if (b) {
          const morph = b.querySelector('morph-icon');
          if (morph && typeof morph.morphTo === 'function') {
            morph.morphTo(willBeText ? EYE_OFF_PATH : EYE_OPEN_PATH);
          } else if (morph) {
            morph.setAttribute('icon', willBeText ? EYE_OFF_PATH : EYE_OPEN_PATH);
          } else {
            b.innerHTML = willBeText ? EYE_OFF_SVG : EYE_OPEN_SVG;
          }
          const newTitle = willBeText ? t('pwd_hide', 'Ẩn mật khẩu') : t('pwd_show', 'Hiện mật khẩu');
          b.setAttribute('title', newTitle);
          b.setAttribute('aria-label', newTitle);
        }
        if (inp) {
          inp.classList.remove('input-reveal-active');
          inp.classList.add('input-reveal-dissolve');
        }
      });

      setTimeout(() => {
        targetIds.forEach(id => {
          const inp = document.getElementById(id);
          if (!inp) return;
          const start = (inp.selectionStart !== null && inp.selectionStart !== undefined) ? inp.selectionStart : inp.value.length;
          const end = (inp.selectionEnd !== null && inp.selectionEnd !== undefined) ? inp.selectionEnd : inp.value.length;
          inp.type = willBeText ? 'text' : 'password';
          if (inp.id === targetId) {
            inp.focus();
            try {
              if (start !== null && end !== null) {
                inp.setSelectionRange(start, end);
              }
            } catch (_) {}
          }
          inp.classList.remove('input-reveal-dissolve');
          inp.classList.add('input-reveal-active');
          setTimeout(() => {
            inp.classList.remove('input-reveal-active');
          }, 160);
        });
      }, 70);
    });
  });
};

export const closeModal = (modalId) => {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.style.display = 'none';
    modal.querySelector('.modal-surface')?.classList.remove('modal-liquid-stretch');
  }
  unbindShiftModalViewport(modalId);
  if (modalId === 'userProfileModal') {
    collapseAvatarPicker();
    collapsePasswordSection();
    if (isProfileWpEditMode) {
      collapseProfileWorkplacesEdit();
      saveSettings();
      triggerAppRender();
    }
  }
};

export const openLegalModal = (targetTab = 'terms') => {
  const modal = document.getElementById('legalModal');
  if (!modal) return;
  modal.style.display = 'flex';

  const tabTerms = document.getElementById('tabLegalTerms');
  const tabPrivacy = document.getElementById('tabLegalPrivacy');
  const panelTerms = document.getElementById('legalPanelTerms');
  const panelPrivacy = document.getElementById('legalPanelPrivacy');
  const scrollArea = document.getElementById('legalScrollArea');

  const isTerms = targetTab !== 'privacy';
  if (tabTerms) tabTerms.classList.toggle('active', isTerms);
  if (tabPrivacy) tabPrivacy.classList.toggle('active', !isTerms);
  if (panelTerms) panelTerms.style.display = isTerms ? 'block' : 'none';
  if (panelPrivacy) panelPrivacy.style.display = !isTerms ? 'block' : 'none';
  if (scrollArea) scrollArea.scrollTop = 0;

  const tabsRow = document.getElementById('legalTabsRow');
  if (tabsRow) {
    requestAnimationFrame(() => {
      syncSlimeGlider(tabsRow, true);
    });
  }
};

export const triggerModalLiquidStretch = () => {};

export const syncSlimeGlider = (barEl, immediate = false) => {
  if (!barEl) return;
  let glider = barEl.querySelector('.segmented-slime-glider');
  if (!glider) {
    glider = document.createElement('span');
    glider.className = 'segmented-slime-glider';
    glider.setAttribute('aria-hidden', 'true');
    barEl.insertBefore(glider, barEl.firstChild);
  }
  const activeBtn = barEl.querySelector('.active');
  if (!activeBtn) {
    glider.style.opacity = '0';
    return;
  }
  const left = activeBtn.offsetLeft;
  const top = activeBtn.offsetTop;
  const w = activeBtn.offsetWidth;
  const h = activeBtn.offsetHeight;
  if (w === 0 || h === 0) return;

  if (immediate) {
    glider.style.transition = 'none';
  } else {
    glider.style.transition = '';
  }

  glider.style.opacity = '1';
  glider.style.transform = `translate3d(${left}px, ${top}px, 0)`;
  glider.style.width = `${w}px`;
  glider.style.height = `${h}px`;

  if (immediate) {
    requestAnimationFrame(() => {
      glider.style.transition = '';
    });
  }
};

export const initSlimeSegmentedBars = () => {
  const syncAll = (immediate = false) => {
    document.querySelectorAll('.summary-tab-nav, .auth-tabs-row, .stats-time-pills, .legal-tabs-row').forEach(bar => {
      syncSlimeGlider(bar, immediate);
    });
  };

  document.addEventListener('click', (e) => {
    const legalTabBtn = e.target.closest('.legal-tab-btn');
    if (legalTabBtn) {
      const target = legalTabBtn.getAttribute('data-legal-tab') || 'terms';
      const isTerms = target !== 'privacy';
      const tabTerms = document.getElementById('tabLegalTerms');
      const tabPrivacy = document.getElementById('tabLegalPrivacy');
      const panelTerms = document.getElementById('legalPanelTerms');
      const panelPrivacy = document.getElementById('legalPanelPrivacy');
      const scrollArea = document.getElementById('legalScrollArea');
      if (tabTerms) tabTerms.classList.toggle('active', isTerms);
      if (tabPrivacy) tabPrivacy.classList.toggle('active', !isTerms);
      if (panelTerms) panelTerms.style.display = isTerms ? 'block' : 'none';
      if (panelPrivacy) panelPrivacy.style.display = !isTerms ? 'block' : 'none';
      if (scrollArea) scrollArea.scrollTop = 0;
      const bar = legalTabBtn.closest('.legal-tabs-row');
      if (bar) {
        requestAnimationFrame(() => {
          syncSlimeGlider(bar, false);
        });
      }
      return;
    }

    const btn = e.target.closest('.summary-tab-btn, .auth-tab-btn, .filter-pill-btn');
    if (!btn) return;
    const bar = btn.closest('.summary-tab-nav, .auth-tabs-row, .stats-time-pills, .legal-tabs-row');
    if (bar) {
      requestAnimationFrame(() => {
        syncSlimeGlider(bar, false);
      });
    }
  });

  const btnAcceptLegal = document.getElementById('btnAcceptLegalTerms');
  if (btnAcceptLegal) {
    btnAcceptLegal.addEventListener('click', () => {
      closeModal('legalModal');
      const agreeCheckbox = document.getElementById('regAgreeTerms');
      if (agreeCheckbox) {
        agreeCheckbox.checked = true;
      }
      const agreeBox = document.getElementById('authTermsAgreeBox');
      if (agreeBox) {
        agreeBox.classList.remove('terms-error-shake');
      }
      const regError = document.getElementById('regError');
      if (regError && regError.textContent === t('auth_err_agree_terms')) {
        regError.style.display = 'none';
      }
      triggerHaptic('light');
    });
  }

  window.addEventListener('resize', () => {
    syncAll(true);
  });
};

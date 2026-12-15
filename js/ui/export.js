import { state, getCurrentWeek, selectLatestWeek, normalizeWorkplacesAndRates } from '../state.js';
import { slugify, getShiftRate, getShiftEarnings, calculateWeekTotalSalary, getWeekDateRangeDisplay, getShiftDateFull, ensureWeekStartDate, syncShiftsTypeConsistency } from '../calculator.js';
import { t, getLocalizedWeekName, getLocalizedDayName, getLocalizedShiftType } from '../i18n.js';
import { showToast } from './toast.js';
import { showAlertDialog, showConfirmDialog } from './dialog.js';
import { saveWeeks, saveSettings } from '../services/supabase.js';
import { closeModal } from './modals.js';

let appRenderer = null;
export const setExportAppRenderer = (fn) => {
  appRenderer = fn;
};
const triggerAppRender = () => {
  if (typeof appRenderer === 'function') appRenderer();
};

const sanitizeCsvCell = (raw) => {
  const str = String(raw ?? '').replace(/"/g, '""');
  return /^[=+\-@]/.test(str.trimStart()) ? `'${str}` : str;
};

export const exportCurrentWeekCSV = () => {
  const week = getCurrentWeek();
  if (!week) return;

  let csvContent = '\uFEFF';
  const unit = t('rate_unit', 'đ/h');
  csvContent += `${t('csv_slip_title', 'BẢNG CHẤM CÔNG VÀ LƯƠNG')} — ${getLocalizedWeekName(week.name)}\r\n\r\n`;
  csvContent += `"${t('csv_col_day', 'Thứ')}","${t('csv_col_type', 'Ca')}","${t('csv_col_workplace', 'Nơi làm việc')}","${t('csv_col_rate', 'Đơn giá')} (${unit})","${t('csv_col_start', 'Giờ bắt đầu')}","${t('csv_col_end', 'Giờ kết thúc')}","${t('csv_col_break', 'Nghỉ (phút)')}","${t('csv_col_hours', 'Số giờ')}","${t('csv_col_ot', 'Hệ số OT')}","${t('csv_col_allowance', 'Thưởng/Phụ cấp')}","${t('csv_col_deduction', 'Khấu trừ')}","${t('csv_col_total', 'Thành tiền')}","${t('csv_col_note', 'Ghi chú')}"\r\n`;

  week.shifts.forEach(s => {
    const rate = getShiftRate(s);
    const salary = getShiftEarnings(s, week);
    const ot = Number(s.otRate) || 1.0;
    const allowance = Number(s.allowance) || 0;
    const deduction = Number(s.deduction) || 0;
    csvContent += `"${sanitizeCsvCell(getLocalizedDayName(s.day))}","${sanitizeCsvCell(getLocalizedShiftType(s.type))}","${sanitizeCsvCell(s.workplace || '')}",${rate},"${sanitizeCsvCell(s.start)}","${sanitizeCsvCell(s.end)}",${s.breakMinutes || 0},${s.hours},${ot},${allowance},${deduction},${Math.round(salary)},"${sanitizeCsvCell(s.note || '')}"\r\n`;
  });

  const totalHours = week.shifts.reduce((acc, s) => acc + Number(s.hours || 0), 0);
  const totalSalary = calculateWeekTotalSalary(week);
  csvContent += `\r\n"${t('csv_grand_total', 'TỔNG CỘNG')}",,,,,,,${totalHours.toFixed(2)},,,,${Math.round(totalSalary)},""\r\n`;

  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const weekSlug = slugify(week.name).replace(/-/g, '_').toUpperCase();
  const fileName = `SalaryTracker_Export_${weekSlug}_${y}-${m}-${d}_${hh}${mm}.csv`;

  downloadFile(csvContent, fileName, 'text/csv;charset=utf-8;');
  showToast(`${t('toast_csv_exported', 'Đã xuất file CSV cho')} ${getLocalizedWeekName(week.name)}`);
};

export const exportAllWeeksCSV = () => {
  let csvContent = '\uFEFF';
  const unit = t('rate_unit', 'đ/h');
  csvContent += `${t('csv_all_weeks_title', 'TỔNG HỢP CA LÀM VIỆC VÀ LƯƠNG TẤT CẢ CÁC TUẦN')}\r\n\r\n`;
  csvContent += `"${t('csv_col_week', 'Tuần')}","${t('csv_col_date_range', 'Khoảng ngày')}","${t('csv_col_rate', 'Đơn giá')} (${unit})","${t('csv_col_work_date', 'Ngày làm')}","${t('csv_col_day', 'Thứ')}","${t('csv_col_type', 'Ca')}","${t('csv_col_workplace', 'Nơi làm việc')}","${t('csv_col_start', 'Bắt đầu')}","${t('csv_col_end', 'Kết thúc')}","${t('csv_col_break', 'Nghỉ (phút)')}","${t('csv_col_hours', 'Số giờ')}","${t('csv_col_ot', 'Hệ số OT')}","${t('csv_col_allowance', 'Thưởng/Phụ cấp')}","${t('csv_col_deduction', 'Khấu trừ')}","${t('csv_col_total', 'Thành tiền')}","${t('csv_col_note', 'Ghi chú')}"\r\n`;

  let grandTotalHours = 0;
  let grandTotalSalary = 0;

  state.weeks.forEach(w => {
    const weekRange = getWeekDateRangeDisplay(w);
    w.shifts.forEach(s => {
      const rate = getShiftRate(s);
      const salary = getShiftEarnings(s, w);
      const ot = Number(s.otRate) || 1.0;
      const allowance = Number(s.allowance) || 0;
      const deduction = Number(s.deduction) || 0;
      const shiftFullDate = getShiftDateFull(w, s.day);
      grandTotalHours += Number(s.hours || 0);
      grandTotalSalary += salary;
      csvContent += `"${sanitizeCsvCell(getLocalizedWeekName(w.name))}","${sanitizeCsvCell(weekRange)}",${rate},"${sanitizeCsvCell(shiftFullDate)}","${sanitizeCsvCell(getLocalizedDayName(s.day))}","${sanitizeCsvCell(getLocalizedShiftType(s.type))}","${sanitizeCsvCell(s.workplace || '')}","${sanitizeCsvCell(s.start)}","${sanitizeCsvCell(s.end)}",${s.breakMinutes || 0},${s.hours},${ot},${allowance},${deduction},${Math.round(salary)},"${sanitizeCsvCell(s.note || '')}"\r\n`;
    });
  });

  csvContent += `\r\n"${t('csv_grand_total', 'TỔNG CỘNG')}",,,,,,,,,,${grandTotalHours.toFixed(2)},,,,${Math.round(grandTotalSalary)},""\r\n`;

  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const allWeeksFileName = `SalaryTracker_Export_AllWeeks_${y}-${m}-${d}_${hh}${mm}.csv`;
  downloadFile(csvContent, allWeeksFileName, 'text/csv;charset=utf-8;');
  showToast(t('toast_csv_all_exported', 'Đã xuất tổng hợp toàn bộ các tuần'));
};

export const backupJSON = () => {
  const data = {
    version: '2.0',
    exportDate: new Date().toISOString(),
    settings: state.settings,
    weeks: state.weeks
  };
  const jsonStr = JSON.stringify(data, null, 2);
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const fileName = `SalaryTracker_Backup_${y}-${m}-${d}_${hh}${mm}.json`;
  downloadFile(jsonStr, fileName, 'application/json');
  showToast(`Đã xuất sao lưu: ${fileName}`);
};

export const restoreJSON = (e) => {
  const inputEl = e.target;
  const file = inputEl.files && inputEl.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async (event) => {
    inputEl.value = '';
    try {
      const parsed = JSON.parse(event.target.result);
      if (parsed && Array.isArray(parsed.weeks) && parsed.weeks.length > 0) {
        const hasExistingShifts = Array.isArray(state.weeks) && state.weeks.some(w => Array.isArray(w.shifts) && w.shifts.length > 0);
        if (hasExistingShifts) {
          const confirmed = await showConfirmDialog({
            title: t('btn_import_json', 'Nhập file JSON'),
            message: 'Ghi đè dữ liệu hiện tại bằng bản sao lưu này?',
            details: `${parsed.weeks.length} tuần trong file sao lưu`,
            confirmText: 'Khôi phục',
            isWarning: true,
            iconType: 'warning'
          });
          if (!confirmed) return;
        }
        state.weeks = parsed.weeks;
        if (parsed.settings && typeof parsed.settings === 'object') {
          state.settings = { ...state.settings, ...parsed.settings };
        }
        normalizeWorkplacesAndRates();
        state.weeks.forEach((w, idx) => ensureWeekStartDate(w, idx));
        syncShiftsTypeConsistency(state.weeks);
        selectLatestWeek();
        saveWeeks();
        saveSettings();
        closeModal('allWeeksModal');
        triggerAppRender();
        showToast(t('toast_imported_success', 'Đã nhập dữ liệu thành công.'));
      } else {
        await showAlertDialog({
          title: t('btn_import_json', 'Nhập file JSON'),
          message: t('toast_invalid_json', 'File JSON không hợp lệ hoặc thiếu dữ liệu.'),
          isError: true,
          iconType: 'error'
        });
      }
    } catch (err) {
      await showAlertDialog({
        title: t('btn_import_json', 'Nhập file JSON'),
        message: t('alert_file_read_error', 'Không thể đọc file: ') + err.message,
        isError: true,
        iconType: 'error'
      });
    }
  };
  reader.readAsText(file);
};

const downloadFile = (content, filename, type) => {
  const blob = new Blob([content], { type: type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

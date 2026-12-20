import { STORAGE_KEYS } from './config.js';

export const DAY_CODES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const DAY_LABELS = {
  en: { Mon: 'Mon', Tue: 'Tue', Wed: 'Wed', Thu: 'Thu', Fri: 'Fri', Sat: 'Sat', Sun: 'Sun' },
  vi: { Mon: 'T2', Tue: 'T3', Wed: 'T4', Thu: 'T5', Fri: 'T6', Sat: 'T7', Sun: 'CN' },
  ja: { Mon: '月', Tue: '火', Wed: '水', Thu: '木', Fri: '金', Sat: '土', Sun: '日' }
};

export const SHIFT_TYPES = ['Morning', 'Noon', 'Evening', 'Other'];
export const SHIFT_TYPE_LABELS = {
  en: { Morning: 'Morning', Noon: 'Noon', Evening: 'Evening', Other: 'Other' },
  vi: { Morning: 'Sáng', Noon: 'Trưa', Evening: 'Tối', Other: 'Khác' },
  ja: { Morning: '朝', Noon: '昼', Evening: '夜', Other: '他' }
};

const WORKPLACE_PALETTES = [
  { hex: '#1A73E8', dot: 'bg-workplace-sky', text: 'text-light-on-primary-container dark:text-dark-on-primary-container', bg: 'bg-light-primary-container/60 dark:bg-dark-primary-container/40' },
  { hex: '#1E8E3E', dot: 'bg-workplace-emerald', text: 'text-light-on-secondary-container dark:text-dark-on-secondary-container', bg: 'bg-light-secondary-container/60 dark:bg-dark-secondary-container/40' },
  { hex: '#F9AB00', dot: 'bg-workplace-amber', text: 'text-light-on-tertiary-container dark:text-dark-on-tertiary-container', bg: 'bg-light-tertiary-container/80 dark:bg-dark-tertiary-container/40' },
  { hex: '#D93025', dot: 'bg-workplace-violet', text: 'text-light-on-error-container dark:text-dark-on-error-container', bg: 'bg-light-error-container/70 dark:bg-dark-error-container/40' }
];

const VI_FMT = new Intl.NumberFormat('vi-VN');
const EN_FMT = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

export function createId(prefix) {
  const rand = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function getMondayIso(date = new Date()) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dom = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dom}`;
}

export function addDaysIso(iso, days) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function getWeekDateRange(week) {
  if (!week || !week.startDate || !/^\d{4}-\d{2}-\d{2}$/.test(week.startDate)) return '';
  const start = week.startDate;
  const end = addDaysIso(start, 6);
  const [sy, sm, sd] = start.split('-');
  const [ey, em, ed] = end.split('-');
  return sy === ey ? `${sd}/${sm} – ${ed}/${em}/${ey}` : `${sd}/${sm}/${sy} – ${ed}/${em}/${ey}`;
}

export function getMonthKeyFromIso(iso) {
  return iso && iso.length >= 7 ? iso.slice(0, 7) : '';
}

export function formatMonthLabel(monthKey) {
  if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return '';
  const [y, m] = monthKey.split('-');
  return `${m}/${y}`;
}

export function formatMoney(amount, currency = 'VND') {
  const val = Math.round(Number.isFinite(Number(amount)) ? Number(amount) : 0);
  if (currency === 'USD') return `$${EN_FMT.format(val)}`;
  if (currency === 'JPY') return `¥${EN_FMT.format(val)}`;
  return `${VI_FMT.format(val)}đ`;
}

export function formatShortMoney(amount, currency = 'VND') {
  const val = Math.round(Number(amount) || 0);
  if (currency === 'USD') return `$${val}`;
  if (currency === 'JPY') return `¥${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`;
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(2).replace(/\.?0+$/, '')}M`;
  if (val >= 1_000) return `${Math.round(val / 1_000)}K`;
  return `${val}đ`;
}

export function formatRate(rate, currency = 'VND') {
  return `${formatMoney(rate, currency)}/h`;
}

export function formatHoursLong(hours) {
  const totalMins = Math.max(0, Math.round((Number(hours) || 0) * 60));
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

export function parseSmartTime(raw) {
  const str = String(raw || '').trim().toLowerCase();
  if (!str) return null;
  const clamp = (h, m) => {
    if (h > 24 || (h === 24 && m > 0)) return '24:00';
    if (h < 0) return '00:00';
    if (h === 24) return '24:00';
    const mm = Math.max(0, Math.min(59, m));
    return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  };
  const colon = str.match(/^(\d{1,2}):(\d{1,2})$/);
  if (colon) {
    const h = Number(colon[1]);
    const m = colon[2].length === 1 ? Number(colon[2]) * 10 : Number(colon[2]);
    return clamp(h, m);
  }
  const hFmt = str.match(/^(\d{1,2})h(\d{1,2})?$/);
  if (hFmt) {
    const h = Number(hFmt[1]);
    const m = hFmt[2] ? (hFmt[2].length === 1 ? Number(hFmt[2]) * 10 : Number(hFmt[2])) : 0;
    return clamp(h, m);
  }
  const dotFmt = str.match(/^(\d{1,2})[.,](\d{1,2})$/);
  if (dotFmt) {
    const h = Number(dotFmt[1]);
    const m = dotFmt[2] === '5' ? 30 : dotFmt[2].length === 1 ? Number(dotFmt[2]) * 10 : Number(dotFmt[2]);
    return clamp(h, m);
  }
  if (/^\d{1,4}$/.test(str)) {
    if (str.length <= 2) return clamp(Number(str), 0);
    if (str.length === 3) {
      const m1 = Number(str.slice(1));
      if (m1 < 60) return clamp(Number(str.slice(0, 1)), m1);
      return clamp(Number(str.slice(0, 2)), Number(str.slice(2)) * 10);
    }
    return clamp(Number(str.slice(0, 2)), Number(str.slice(2)));
  }
  return null;
}

export function timeToMinutes(timeStr) {
  const [h, m] = String(timeStr || '00:00').split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 60 + m;
}

export function calculateHoursDiff(start, end, breakMinutes = 0) {
  const s = timeToMinutes(start);
  let e = timeToMinutes(end);
  const overnight = e <= s;
  if (overnight) e += 24 * 60;
  const totalMins = Math.max(0, e - s - Math.max(0, Number(breakMinutes) || 0));
  return {
    hours: Math.round((totalMins / 60) * 100) / 100,
    overnight
  };
}

export function detectShiftType(start) {
  const mins = timeToMinutes(start);
  if (mins >= 5 * 60 && mins < 11 * 60 + 30) return 'Morning';
  if (mins >= 11 * 60 + 30 && mins < 17 * 60) return 'Noon';
  if (mins >= 17 * 60 || mins < 5 * 60) return 'Evening';
  return 'Other';
}

export function getShiftRate(shift, settings) {
  const direct = Number(shift?.rate);
  if (Number.isFinite(direct) && direct >= 0) return direct;
  const wpRate = Number(settings?.workplaceRates?.[shift?.workplace]);
  if (Number.isFinite(wpRate) && wpRate >= 0) return wpRate;
  return 0;
}

export function getShiftEarnings(shift, settings) {
  const hours = Number(shift?.hours) || 0;
  const rate = getShiftRate(shift, settings);
  const ot = Number(shift?.otRate) || 1;
  const allowance = Number(shift?.allowance) || 0;
  const deduction = Number(shift?.deduction) || 0;
  return Math.max(0, Math.round(hours * rate * ot + allowance - deduction));
}

export function getWeekTotals(week, settings) {
  if (!week || !Array.isArray(week.shifts)) {
    return { salary: 0, hours: 0, shiftCount: 0, avgHours: 0 };
  }
  let salary = 0;
  let hours = 0;
  for (const s of week.shifts) {
    salary += getShiftEarnings(s, settings);
    hours += Number(s.hours) || 0;
  }
  const shiftCount = week.shifts.length;
  return {
    salary,
    hours: Math.round(hours * 100) / 100,
    shiftCount,
    avgHours: shiftCount > 0 ? Math.round((hours / shiftCount) * 100) / 100 : 0
  };
}

export function sortShifts(shifts) {
  return [...(shifts || [])].sort((a, b) => {
    const dayDiff = DAY_CODES.indexOf(a.day) - DAY_CODES.indexOf(b.day);
    if (dayDiff !== 0) return dayDiff;
    return timeToMinutes(a.start) - timeToMinutes(b.start);
  });
}

export function getWorkplaceColor(name, settings) {
  const custom = settings?.workplaceColors?.[name];
  if (custom) {
    const match = WORKPLACE_PALETTES.find((p) => p.hex.toLowerCase() === String(custom).toLowerCase());
    if (match) return match;
  }
  let hash = 0;
  const s = String(name || '');
  for (let i = 0; i < s.length; i += 1) {
    hash = (hash << 5) - hash + s.charCodeAt(i);
    hash |= 0;
  }
  return WORKPLACE_PALETTES[Math.abs(hash) % WORKPLACE_PALETTES.length];
}

export function sanitizeCsvCell(raw) {
  const str = String(raw ?? '').replace(/"/g, '""');
  return /^[=+\-@\t\r]/.test(str.trimStart()) ? `'${str}` : str;
}

export function createEmptyState() {
  const monday = getMondayIso();
  return {
    weeks: [
      {
        id: createId('week'),
        name: 'Week 1',
        startDate: monday,
        shifts: []
      }
    ],
    settings: {
      workplaces: [],
      workplaceRates: {},
      workplaceColors: {},
      defaultWorkplace: '',
      avatar: 'face',
      goalPeriod: 'monthly',
      goalAmount: 0,
      language: getSavedLanguage(),
      currency: 'VND'
    },
    updatedAt: Date.now()
  };
}

export function normalizeState(raw) {
  const fallback = createEmptyState();
  if (!raw || typeof raw !== 'object') return fallback;

  const rawSettings = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
  const workplaces = Array.from(
    new Set(
      (Array.isArray(rawSettings.workplaces) ? rawSettings.workplaces : [])
        .map((w) => (typeof w === 'string' ? w.trim() : ''))
        .filter(Boolean)
    )
  );
  const workplaceRates = {};
  for (const wp of workplaces) {
    const val = Number(rawSettings.workplaceRates?.[wp]);
    workplaceRates[wp] = Number.isFinite(val) && val >= 0 ? val : 0;
  }
  const defaultWorkplace = workplaces.includes(rawSettings.defaultWorkplace)
    ? rawSettings.defaultWorkplace
    : workplaces[0] || '';

  const rawWeeks = Array.isArray(raw.weeks) ? raw.weeks : [];
  const weeks = rawWeeks.length > 0
    ? rawWeeks.map((w, idx) => ({
        id: typeof w.id === 'string' && w.id ? w.id : createId('week'),
        name: typeof w.name === 'string' && w.name.trim() ? w.name.trim() : `Week ${idx + 1}`,
        startDate: typeof w.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(w.startDate)
          ? w.startDate
          : getMondayIso(),
        shifts: sortShifts(
          (Array.isArray(w.shifts) ? w.shifts : []).map((s) => ({
            id: typeof s.id === 'string' && s.id ? s.id : createId('shift'),
            day: DAY_CODES.includes(s.day) ? s.day : 'Mon',
            type: SHIFT_TYPES.includes(s.type) ? s.type : detectShiftType(s.start || '08:00'),
            workplace: typeof s.workplace === 'string' && s.workplace.trim() ? s.workplace.trim() : (defaultWorkplace || 'General'),
            start: typeof s.start === 'string' && /^\d{2}:\d{2}$/.test(s.start) ? s.start : '08:00',
            end: typeof s.end === 'string' && /^\d{2}:\d{2}$/.test(s.end) ? s.end : '12:00',
            breakMinutes: Math.max(0, Number(s.breakMinutes) || 0),
            hours: Math.max(0, Number(s.hours) || 0),
            rate: Number.isFinite(Number(s.rate)) && Number(s.rate) >= 0 ? Number(s.rate) : 0,
            otRate: Math.max(0.1, Math.min(10, Number(s.otRate) || 1)),
            allowance: Math.max(0, Number(s.allowance) || 0),
            deduction: Math.max(0, Number(s.deduction) || 0),
            note: typeof s.note === 'string' ? s.note.slice(0, 240) : ''
          }))
        )
      }))
    : fallback.weeks;

  return {
    weeks,
    settings: {
      workplaces,
      workplaceRates,
      workplaceColors: rawSettings.workplaceColors && typeof rawSettings.workplaceColors === 'object' ? { ...rawSettings.workplaceColors } : {},
      defaultWorkplace,
      avatar: typeof rawSettings.avatar === 'string' && rawSettings.avatar ? rawSettings.avatar : 'face',
      goalPeriod: rawSettings.goalPeriod === 'weekly' ? 'weekly' : 'monthly',
      goalAmount: Math.max(0, Number(rawSettings.goalAmount) || 0),
      language: ['en', 'vi', 'ja'].includes(rawSettings.language) ? rawSettings.language : getSavedLanguage(),
      currency: ['VND', 'USD', 'JPY'].includes(rawSettings.currency) ? rawSettings.currency : 'VND'
    },
    updatedAt: Number(raw.updatedAt) || Date.now()
  };
}

export function getSavedLanguage() {
  try {
    const val = localStorage.getItem(STORAGE_KEYS.lang);
    return ['en', 'vi', 'ja'].includes(val) ? val : 'vi';
  } catch {
    return 'vi';
  }
}

export function saveLanguage(lang) {
  try {
    localStorage.setItem(STORAGE_KEYS.lang, lang);
  } catch {
    return;
  }
}

export function applySavedTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.theme);
    const isDark = saved === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    const icon = document.getElementById('theme-icon');
    if (icon) icon.textContent = isDark ? 'light_mode' : 'dark_mode';
    return isDark;
  } catch {
    return false;
  }
}

export function toggleTheme() {
  const isDark = document.documentElement.classList.toggle('dark');
  try {
    localStorage.setItem(STORAGE_KEYS.theme, isDark ? 'dark' : 'light');
  } catch {
    return isDark;
  }
  const icon = document.getElementById('theme-icon');
  if (icon) icon.textContent = isDark ? 'light_mode' : 'dark_mode';
  return isDark;
}

export function getSessionUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.sessionUser);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setSessionUser(user) {
  try {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.sessionUser, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEYS.sessionUser);
    }
  } catch {
    return;
  }
}

function activeDataKey(userId) {
  return userId ? `${STORAGE_KEYS.userPrefix}${userId}` : STORAGE_KEYS.guestData;
}

export function loadState(userId = getSessionUser()?.id) {
  try {
    const raw = localStorage.getItem(activeDataKey(userId));
    if (!raw) return createEmptyState();
    return normalizeState(JSON.parse(raw));
  } catch {
    return createEmptyState();
  }
}

export function saveState(nextState, userId = getSessionUser()?.id) {
  const normalized = normalizeState({ ...nextState, updatedAt: Date.now() });
  try {
    localStorage.setItem(activeDataKey(userId), JSON.stringify(normalized));
  } catch {
    return normalized;
  }
  return normalized;
}

export function getCurrentWeekId(state) {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.currentWeek);
    if (saved && state.weeks.some((w) => w.id === saved)) return saved;
  } catch {
    return state.weeks[state.weeks.length - 1]?.id || '';
  }
  return state.weeks[state.weeks.length - 1]?.id || '';
}

export function setCurrentWeekId(weekId) {
  try {
    localStorage.setItem(STORAGE_KEYS.currentWeek, weekId);
  } catch {
    return;
  }
}

export function getMonthlySeries(state) {
  const map = new Map();
  for (const w of state.weeks) {
    const baseIso = w.startDate || getMondayIso();
    for (const s of w.shifts) {
      const idx = Math.max(0, DAY_CODES.indexOf(s.day));
      const iso = addDaysIso(baseIso, idx);
      const monthKey = getMonthKeyFromIso(iso);
      const cur = map.get(monthKey) || { monthKey, label: formatMonthLabel(monthKey), salary: 0, hours: 0, shifts: 0 };
      cur.salary += getShiftEarnings(s, state.settings);
      cur.hours += Number(s.hours) || 0;
      cur.shifts += 1;
      map.set(monthKey, cur);
    }
  }
  return Array.from(map.values()).sort((a, b) => a.monthKey.localeCompare(b.monthKey));
}

export function getWorkplaceBreakdown(weeks, settings) {
  const map = new Map();
  let total = 0;
  for (const w of weeks) {
    for (const s of w.shifts) {
      const earned = getShiftEarnings(s, settings);
      total += earned;
      const cur = map.get(s.workplace) || { workplace: s.workplace, salary: 0, hours: 0, shifts: 0 };
      cur.salary += earned;
      cur.hours += Number(s.hours) || 0;
      cur.shifts += 1;
      map.set(s.workplace, cur);
    }
  }
  return Array.from(map.values())
    .map((item) => ({
      ...item,
      hours: Math.round(item.hours * 100) / 100,
      share: total > 0 ? Math.round((item.salary / total) * 100) : 0
    }))
    .sort((a, b) => b.salary - a.salary);
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function exportAllCsv(state) {
  const headers = ['Week', 'Date Range', 'Day', 'Type', 'Workplace', 'Start', 'End', 'Hours', 'Rate', 'OT', 'Allowance', 'Deduction', 'Total', 'Note'];
  const rows = [headers.map((h) => `"${sanitizeCsvCell(h)}"`).join(',')];
  for (const w of state.weeks) {
    const range = getWeekDateRange(w);
    for (const s of w.shifts) {
      rows.push([
        `"${sanitizeCsvCell(w.name)}"`,
        `"${sanitizeCsvCell(range)}"`,
        `"${sanitizeCsvCell(s.day)}"`,
        `"${sanitizeCsvCell(s.type)}"`,
        `"${sanitizeCsvCell(s.workplace)}"`,
        `"${sanitizeCsvCell(s.start)}"`,
        `"${sanitizeCsvCell(s.end)}"`,
        Number(s.hours).toFixed(2),
        Math.round(getShiftRate(s, state.settings)),
        Number(s.otRate) || 1,
        Math.round(Number(s.allowance) || 0),
        Math.round(Number(s.deduction) || 0),
        Math.round(getShiftEarnings(s, state.settings)),
        `"${sanitizeCsvCell(s.note || '')}"`
      ].join(','));
    }
  }
  return `\uFEFF${rows.join('\r\n')}`;
}

export function downloadTextFile(fileName, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

export const DAY_CODES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const SHIFT_TYPES = ['Morning', 'Noon', 'Evening'];
export const GOAL_DAY_OPTIONS = [7, 14, 30, 60, 90, 120];
export const LANGUAGES = ['vi', 'en', 'ja'];
export const CURRENCIES = ['VND', 'USD', 'JPY'];

export const WORKPLACE_PALETTES = [
  { id: 'sky', hex: '#1a73e8', bgLight: '#d2e3fc', fgLight: '#174ea6', bgDark: 'rgba(23, 78, 166, 0.45)', fgDark: '#d2e3fc' },
  { id: 'emerald', hex: '#1e8e3e', bgLight: '#ceead6', fgLight: '#0d652d', bgDark: 'rgba(13, 101, 45, 0.45)', fgDark: '#ceead6' },
  { id: 'amber', hex: '#e37400', bgLight: '#fef7e0', fgLight: '#ab5e00', bgDark: 'rgba(92, 52, 0, 0.55)', fgDark: '#fdd663' },
  { id: 'red', hex: '#d93025', bgLight: '#fad2cf', fgLight: '#a50e0e', bgDark: 'rgba(140, 29, 24, 0.45)', fgDark: '#f9dedc' },
  { id: 'violet', hex: '#7c3aed', bgLight: '#ede9fe', fgLight: '#5b21b6', bgDark: 'rgba(91, 33, 182, 0.45)', fgDark: '#ddd6fe' },
  { id: 'teal', hex: '#0d9488', bgLight: '#ccfbf1', fgLight: '#115e59', bgDark: 'rgba(17, 94, 89, 0.45)', fgDark: '#99f6e4' },
  { id: 'rose', hex: '#e11d48', bgLight: '#ffe4e6', fgLight: '#9f1239', bgDark: 'rgba(159, 18, 57, 0.45)', fgDark: '#fecdd3' },
  { id: 'indigo', hex: '#4f46e5', bgLight: '#e0e7ff', fgLight: '#3730a3', bgDark: 'rgba(55, 48, 163, 0.45)', fgDark: '#c7d2fe' },
  { id: 'cyan', hex: '#0891b2', bgLight: '#cffafe', fgLight: '#155e75', bgDark: 'rgba(21, 94, 117, 0.45)', fgDark: '#a5f3fc' },
  { id: 'orange', hex: '#ea580c', bgLight: '#ffedd5', fgLight: '#9a3412', bgDark: 'rgba(154, 52, 18, 0.45)', fgDark: '#fed7aa' },
  { id: 'lime', hex: '#65a30d', bgLight: '#ecfccb', fgLight: '#3f6212', bgDark: 'rgba(63, 98, 18, 0.45)', fgDark: '#d9f99d' },
  { id: 'pink', hex: '#db2777', bgLight: '#fce7f3', fgLight: '#9d174d', bgDark: 'rgba(157, 23, 77, 0.45)', fgDark: '#fbcfe8' }
];

const VI_FMT = new Intl.NumberFormat('vi-VN');
const EN_FMT = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

export function createId(prefix) {
  const rand = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeCsvCell(raw) {
  const str = String(raw ?? '').replace(/"/g, '""');
  return /^[=+\-@\t\r]/.test(str.trimStart()) ? `'${str}` : str;
}

export function slugify(text) {
  return String(text || 'export')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'export';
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

export function getTodayIso(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayDayCode(date = new Date()) {
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()];
}

export function parseSmartDate(raw) {
  const str = String(raw || '').trim();
  const pad = (n) => String(n).padStart(2, '0');
  const curYear = new Date().getFullYear();
  let d = 0;
  let m = 0;
  let y = curYear;

  const isoMatch = str.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  const dmyMatch = str.match(/^(\d{1,2})[-/.](\d{1,2})(?:[-/.](\d{2,4}))?$/);
  const compactMatch = str.match(/^(\d{4}|\d{6}|\d{8})$/);

  if (isoMatch) {
    y = Number(isoMatch[1]);
    m = Number(isoMatch[2]);
    d = Number(isoMatch[3]);
  } else if (dmyMatch) {
    d = Number(dmyMatch[1]);
    m = Number(dmyMatch[2]);
    if (dmyMatch[3]) {
      y = Number(dmyMatch[3]);
      if (y < 100) y += y < 70 ? 2000 : 1900;
    }
  } else if (compactMatch) {
    const s = compactMatch[1];
    d = Number(s.slice(0, 2));
    m = Number(s.slice(2, 4));
    if (s.length === 6) {
      const sy = Number(s.slice(4, 6));
      y = sy < 70 ? 2000 + sy : 1900 + sy;
    } else if (s.length === 8) {
      y = Number(s.slice(4, 8));
    }
  } else {
    return null;
  }

  if (m < 1 || m > 12 || d < 1 || d > 31 || y < 1990 || y > 2100) return null;
  const check = new Date(y, m - 1, d);
  if (check.getFullYear() !== y || check.getMonth() !== m - 1 || check.getDate() !== d) return null;
  return `${y}-${pad(m)}-${pad(d)}`;
}

export function formatDateDigitsInput(raw) {
  const digits = String(raw || '').replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) {
    if (digits.length === 2) {
      return String(Math.min(31, Math.max(1, Number(digits)))).padStart(2, '0');
    }
    return digits;
  }
  const d = String(Math.min(31, Math.max(1, Number(digits.slice(0, 2))))).padStart(2, '0');
  if (digits.length <= 4) {
    if (digits.length === 4) {
      const m = String(Math.min(12, Math.max(1, Number(digits.slice(2, 4))))).padStart(2, '0');
      return `${d}/${m}`;
    }
    return `${d}/${digits.slice(2)}`;
  }
  const m = String(Math.min(12, Math.max(1, Number(digits.slice(2, 4))))).padStart(2, '0');
  const y = digits.slice(4, 8);
  if (y.length === 4) {
    const maxDay = new Date(Number(y), Number(m), 0).getDate();
    const safeDay = String(Math.min(maxDay, Math.max(1, Number(d)))).padStart(2, '0');
    return `${safeDay}/${m}/${y}`;
  }
  return `${d}/${m}/${y}`;
}

export function formatIsoToDisplay(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function formatShiftShortDate(week, dayCode) {
  if (!week?.startDate || !/^\d{4}-\d{2}-\d{2}$/.test(week.startDate)) return '';
  const idx = Math.max(0, DAY_CODES.indexOf(dayCode));
  const [, m, d] = addDaysIso(week.startDate, idx).split('-');
  return `${d}/${m}`;
}

export function formatWeekName(weekOrIndex, lang = 'vi', weeks = null) {
  let num = 1;
  if (typeof weekOrIndex === 'number' && Number.isFinite(weekOrIndex)) {
    num = Math.max(1, Math.round(weekOrIndex));
  } else if (Array.isArray(weeks) && weekOrIndex?.id) {
    const idx = weeks.findIndex((w) => w.id === weekOrIndex.id);
    num = idx >= 0 ? idx + 1 : 1;
  } else {
    const match = String(weekOrIndex?.name || '').match(/(\d+)/);
    if (match) num = Math.max(1, Number(match[1]) || 1);
  }
  if (lang === 'en') return `Week ${num}`;
  if (lang === 'ja') return `第${num}週`;
  return `Tuần ${num}`;
}

export function getWeekDateRange(week) {
  if (!week?.startDate || !/^\d{4}-\d{2}-\d{2}$/.test(week.startDate)) return '';
  const start = week.startDate;
  const end = addDaysIso(start, 6);
  const [sy, sm, sd] = start.split('-');
  const [ey, em, ed] = end.split('-');
  return sy === ey ? `${sd}/${sm} – ${ed}/${em}/${ey}` : `${sd}/${sm}/${sy} – ${ed}/${em}/${ey}`;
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

export function formatNumberInput(value) {
  const num = Math.round(Number(value) || 0);
  return num > 0 ? VI_FMT.format(num) : '';
}

export function parseNumericInput(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return 0;
  return Math.min(Number(digits) || 0, 100_000_000);
}

export function formatHoursLong(hours) {
  const totalMins = Math.max(0, Math.round((Number(hours) || 0) * 60));
  return `${Math.floor(totalMins / 60)}h ${String(totalMins % 60).padStart(2, '0')}m`;
}

export function formatHoursColon(hours) {
  const totalMins = Math.max(0, Math.round((Number(hours) || 0) * 60));
  return `${String(Math.floor(totalMins / 60)).padStart(2, '0')}:${String(totalMins % 60).padStart(2, '0')}`;
}

export function parseSmartTime(raw) {
  const str = String(raw || '').trim().toLowerCase();
  if (!str) return null;
  const clamp = (h, m) => {
    if (h > 24 || (h === 24 && m > 0)) return '24:00';
    if (h < 0) return '00:00';
    if (h === 24) return '24:00';
    return `${String(h).padStart(2, '0')}:${String(Math.max(0, Math.min(59, m))).padStart(2, '0')}`;
  };
  const colon = str.match(/^(\d{1,2}):(\d{1,2})$/);
  if (colon) return clamp(Number(colon[1]), colon[2].length === 1 ? Number(colon[2]) * 10 : Number(colon[2]));
  const hFmt = str.match(/^(\d{1,2})h(\d{1,2})?$/);
  if (hFmt) return clamp(Number(hFmt[1]), hFmt[2] ? (hFmt[2].length === 1 ? Number(hFmt[2]) * 10 : Number(hFmt[2])) : 0);
  const dotFmt = str.match(/^(\d{1,2})[.,](\d{1,2})$/);
  if (dotFmt) return clamp(Number(dotFmt[1]), dotFmt[2] === '5' ? 30 : dotFmt[2].length === 1 ? Number(dotFmt[2]) * 10 : Number(dotFmt[2]));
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
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : 0;
}

export function calculateHoursDiff(start, end, breakMinutes = 0) {
  const s = timeToMinutes(start);
  let e = timeToMinutes(end);
  const overnight = e <= s;
  if (overnight) e += 24 * 60;
  const mins = Math.max(0, e - s - Math.max(0, Number(breakMinutes) || 0));
  return { hours: Math.round((mins / 60) * 100) / 100, overnight };
}

export function detectShiftType(start, end) {
  const s = timeToMinutes(start);
  const startBucket = (m) => {
    const mod = ((m % 1440) + 1440) % 1440;
    if (mod >= 5 * 60 && mod < 10 * 60) return 'Morning';
    if (mod >= 10 * 60 && mod < 17 * 60) return 'Noon';
    return 'Evening';
  };
  if (end === undefined || end === null || end === '') return startBucket(s);
  let e = timeToMinutes(end);
  if (e <= s) e += 1440;
  const overlap = (b1, b2) => Math.max(0, Math.min(e, b2) - Math.max(s, b1));
  const morning = overlap(300, 600) + overlap(1740, 2040);
  const noon = overlap(600, 1020) + overlap(2040, 2460);
  const evening = (e - s) - morning - noon;
  const fallback = startBucket(s);
  const scores = { Morning: morning, Noon: noon, Evening: evening };
  const max = Math.max(morning, noon, evening);
  if (scores[fallback] === max) return fallback;
  if (evening === max) return 'Evening';
  if (noon === max) return 'Noon';
  return 'Morning';
}

export function suggestDefaultShiftTimes(state, workplace = '', now = new Date()) {
  const formatMins = (total) => {
    const wrapped = ((total % 1440) + 1440) % 1440;
    return `${String(Math.floor(wrapped / 60)).padStart(2, '0')}:${String(wrapped % 60).padStart(2, '0')}`;
  };
  const currentMins = now.getHours() * 60 + now.getMinutes();
  const endMins = Math.ceil(currentMins / 5) * 5 % 1440;
  const allShifts = Array.isArray(state?.weeks)
    ? state.weeks.flatMap((w) => (Array.isArray(w?.shifts) ? w.shifts : []))
    : [];
  const validDurations = (list) => list
    .map((s) => Math.round((Number(s?.hours) || 0) * 60))
    .filter((m) => m >= 30 && m <= 720);
  const wpName = String(workplace || state?.settings?.defaultWorkplace || '').trim();
  const wpDurations = wpName ? validDurations(allShifts.filter((s) => s?.workplace === wpName)) : [];
  const pool = wpDurations.length >= 2 ? wpDurations : validDurations(allShifts);
  let durationMins = 240;
  if (pool.length > 0) {
    const sorted = [...pool].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    const median = sorted.length % 2 === 1 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
    durationMins = Math.max(60, Math.min(720, Math.round(median / 15) * 15));
  }
  const startMins = ((endMins - durationMins) % 1440 + 1440) % 1440;
  const start = formatMins(startMins);
  const end = formatMins(endMins);
  return { start, end, type: detectShiftType(start, end) };
}

export function getShiftRate(shift, settings) {
  const direct = Number(shift?.rate);
  if (Number.isFinite(direct) && direct >= 0) return direct;
  const wpRate = Number(settings?.workplaceRates?.[shift?.workplace]);
  return Number.isFinite(wpRate) && wpRate >= 0 ? wpRate : 0;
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
  if (!week || !Array.isArray(week.shifts)) return { salary: 0, hours: 0, shiftCount: 0, avgHours: 0 };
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
    return dayDiff !== 0 ? dayDiff : timeToMinutes(a.start) - timeToMinutes(b.start);
  });
}

export function resolvePaletteId(value) {
  if (!value) return '';
  const needle = String(value).trim().toLowerCase();
  const found = WORKPLACE_PALETTES.find((p) => p.id === needle || p.hex.toLowerCase() === needle);
  return found ? found.id : '';
}

export function getFirstUnusedPaletteId(workplaces = [], workplaceColors = {}, excludeName = '') {
  const used = new Set();
  for (const wp of workplaces) {
    if (excludeName && wp === excludeName) continue;
    const id = resolvePaletteId(workplaceColors[wp]);
    if (id) used.add(id);
  }
  const free = WORKPLACE_PALETTES.find((p) => !used.has(p.id));
  return free ? free.id : WORKPLACE_PALETTES[0].id;
}

export function getWorkplaceColor(name, settings) {
  const customId = resolvePaletteId(settings?.workplaceColors?.[name]);
  if (customId) {
    const found = WORKPLACE_PALETTES.find((p) => p.id === customId);
    if (found) return found;
  }
  let hash = 0;
  const str = String(name || '');
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return WORKPLACE_PALETTES[Math.abs(hash) % WORKPLACE_PALETTES.length];
}

export function getDefaultWorkplaceName(language = 'vi') {
  if (language === 'en') return 'Default';
  if (language === 'ja') return 'デフォルト';
  return 'Mặc định';
}

export function createEmptyState(language = 'vi') {
  const safeLang = LANGUAGES.includes(language) ? language : 'vi';
  const defWp = getDefaultWorkplaceName(safeLang);
  return {
    weeks: [
      {
        id: createId('week'),
        name: 'Week 1',
        startDate: getMondayIso(),
        shifts: []
      }
    ],
    settings: {
      workplaces: [defWp],
      workplaceRates: { [defWp]: 0 },
      workplaceColors: { [defWp]: 'sky' },
      defaultWorkplace: defWp,
      avatar: 'wallet',
      avatarDataUrl: '',
      goalDays: 30,
      goalStartDate: getTodayIso(),
      goalAmount: 0,
      language: safeLang,
      currency: 'VND'
    },
    updatedAt: Date.now()
  };
}

export function normalizeState(raw, fallbackLang = 'vi') {
  const fallback = createEmptyState(fallbackLang);
  if (!raw || typeof raw !== 'object') return fallback;

  const rs = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
  const safeLang = LANGUAGES.includes(rs.language) ? rs.language : fallbackLang;
  const workplaces = Array.from(
    new Set(
      (Array.isArray(rs.workplaces) ? rs.workplaces : [])
        .map((w) => (typeof w === 'string' ? w.trim().slice(0, 60) : ''))
        .filter(Boolean)
    )
  );
  const workplaceColors = rs.workplaceColors && typeof rs.workplaceColors === 'object' ? { ...rs.workplaceColors } : {};
  const workplaceRates = {};
  if (workplaces.length === 0) {
    const defWp = getDefaultWorkplaceName(safeLang);
    workplaces.push(defWp);
    workplaceRates[defWp] = 0;
    workplaceColors[defWp] = 'sky';
  } else {
    for (const wp of workplaces) {
      const n = Number(rs.workplaceRates?.[wp]);
      workplaceRates[wp] = Number.isFinite(n) && n >= 0 ? Math.min(n, 100_000_000) : 0;
    }
  }
  const defaultWorkplace = workplaces.includes(rs.defaultWorkplace) ? rs.defaultWorkplace : workplaces[0];

  const rw = Array.isArray(raw.weeks) ? raw.weeks : [];
  const weeks = rw.length > 0
    ? rw.map((w, idx) => ({
        id: typeof w?.id === 'string' && w.id.trim() ? w.id.trim() : createId('week'),
        name: typeof w?.name === 'string' && w.name.trim() ? w.name.trim().slice(0, 60) : `Week ${idx + 1}`,
        startDate: typeof w?.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(w.startDate) ? w.startDate : getMondayIso(),
        shifts: sortShifts(
          (Array.isArray(w?.shifts) ? w.shifts : []).map((s) => {
            const start = typeof s?.start === 'string' && /^\d{2}:\d{2}$/.test(s.start) ? s.start : '08:00';
            const end = typeof s?.end === 'string' && /^\d{2}:\d{2}$/.test(s.end) ? s.end : '12:00';
            const breakMinutes = Math.max(0, Math.min(720, Number(s?.breakMinutes) || 0));
            const computed = calculateHoursDiff(start, end, breakMinutes).hours;
            const rawHours = Number(s?.hours);
            return {
              id: typeof s?.id === 'string' && s.id.trim() ? s.id.trim() : createId('shift'),
              day: DAY_CODES.includes(s?.day) ? s.day : 'Mon',
              type: SHIFT_TYPES.includes(s?.type) ? s.type : detectShiftType(start, end),
              workplace: typeof s?.workplace === 'string' && s.workplace.trim() ? s.workplace.trim().slice(0, 60) : (defaultWorkplace || 'General'),
              start,
              end,
              breakMinutes,
              hours: Number.isFinite(rawHours) && rawHours > 0 && rawHours <= 24 ? rawHours : computed,
              rate: Number.isFinite(Number(s?.rate)) && Number(s?.rate) >= 0 ? Math.min(Number(s.rate), 100_000_000) : 0,
              otRate: Math.max(0.1, Math.min(10, Number(s?.otRate) || 1)),
              allowance: Math.max(0, Math.min(100_000_000, Number(s?.allowance) || 0)),
              deduction: Math.max(0, Math.min(100_000_000, Number(s?.deduction) || 0)),
              note: typeof s?.note === 'string' ? s.note.trim().slice(0, 240) : ''
            };
          })
        )
      }))
    : fallback.weeks;

  return {
    weeks,
    settings: {
      workplaces,
      workplaceRates,
      workplaceColors,
      defaultWorkplace,
      avatar: typeof rs.avatar === 'string' && rs.avatar.trim() ? rs.avatar.trim() : 'wallet',
      avatarDataUrl: typeof rs.avatarDataUrl === 'string' && /^(data:image\/|https?:\/\/)/.test(rs.avatarDataUrl) ? rs.avatarDataUrl : '',
      goalDays: GOAL_DAY_OPTIONS.includes(Number(rs.goalDays))
        ? Number(rs.goalDays)
        : rs.goalPeriod === 'weekly'
          ? 7
          : 30,
      goalStartDate: typeof rs.goalStartDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rs.goalStartDate)
        ? rs.goalStartDate
        : getTodayIso(),
      goalAmount: Math.max(0, Math.min(1_000_000_000, Number(rs.goalAmount) || 0)),
      language: safeLang,
      currency: CURRENCIES.includes(rs.currency) ? rs.currency : 'VND'
    },
    updatedAt: Number(raw.updatedAt) || Date.now()
  };
}

export function getLatestWeek(weeks) {
  if (!Array.isArray(weeks) || weeks.length === 0) return null;
  let latest = weeks[weeks.length - 1];
  let maxDate = latest.startDate || '';
  for (const w of weeks) {
    if (w.startDate && (!maxDate || w.startDate >= maxDate)) {
      maxDate = w.startDate;
      latest = w;
    }
  }
  return latest;
}

export function getDailySeries(week, settings) {
  return DAY_CODES.map((day) => {
    const dayShifts = week ? week.shifts.filter((s) => s.day === day) : [];
    const salary = dayShifts.reduce((sum, s) => sum + getShiftEarnings(s, settings), 0);
    const hours = dayShifts.reduce((sum, s) => sum + (Number(s.hours) || 0), 0);
    return { day, salary, hours: Math.round(hours * 100) / 100 };
  });
}

export function getGoalProgress(state, now = new Date()) {
  const goalDays = GOAL_DAY_OPTIONS.includes(Number(state?.settings?.goalDays))
    ? Number(state.settings.goalDays)
    : state?.settings?.goalPeriod === 'weekly'
      ? 7
      : 30;
  const startDate = typeof state?.settings?.goalStartDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(state.settings.goalStartDate)
    ? state.settings.goalStartDate
    : getTodayIso(now);
  const endDate = addDaysIso(startDate, goalDays - 1);
  const amount = Math.max(0, Number(state?.settings?.goalAmount) || 0);
  let current = 0;
  for (const w of Array.isArray(state?.weeks) ? state.weeks : []) {
    if (!w?.startDate || !/^\d{4}-\d{2}-\d{2}$/.test(w.startDate)) continue;
    for (const s of Array.isArray(w.shifts) ? w.shifts : []) {
      const idx = Math.max(0, DAY_CODES.indexOf(s.day));
      const shiftIso = addDaysIso(w.startDate, idx);
      if (shiftIso >= startDate && shiftIso <= endDate) {
        current += getShiftEarnings(s, state.settings);
      }
    }
  }
  const pct = amount > 0 ? Math.min(100, Math.round((current / amount) * 100)) : 0;
  const remaining = Math.max(0, amount - current);
  return { goalDays, startDate, endDate, amount, current, pct, remaining };
}

export function getMonthlySeries(state) {
  const map = new Map();
  for (const w of state.weeks) {
    const baseIso = w.startDate || getMondayIso();
    for (const s of w.shifts) {
      const idx = Math.max(0, DAY_CODES.indexOf(s.day));
      const iso = addDaysIso(baseIso, idx);
      const monthKey = iso.slice(0, 7);
      const [y, m] = monthKey.split('-');
      const cur = map.get(monthKey) || { monthKey, label: `${m}/${y}`, salary: 0, hours: 0, shifts: 0 };
      cur.salary += getShiftEarnings(s, state.settings);
      cur.hours += Number(s.hours) || 0;
      cur.shifts += 1;
      map.set(monthKey, cur);
    }
  }
  return Array.from(map.values())
    .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
    .map((m) => ({ ...m, hours: Math.round(m.hours * 100) / 100 }));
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

export function buildCsvContent(state) {
  const headers = ['Week', 'Date Range', 'Day', 'Type', 'Workplace', 'Start', 'End', 'Break (min)', 'Hours', 'Rate', 'OT', 'Allowance', 'Deduction', 'Total', 'Note'];
  const rows = [headers.map((h) => `"${sanitizeCsvCell(h)}"`).join(',')];
  let totalHours = 0;
  let totalSalary = 0;
  for (let wi = 0; wi < state.weeks.length; wi += 1) {
    const w = state.weeks[wi];
    const range = getWeekDateRange(w);
    const weekLabel = formatWeekName(wi + 1, state.settings.language);
    for (const s of w.shifts) {
      const earned = getShiftEarnings(s, state.settings);
      totalHours += Number(s.hours) || 0;
      totalSalary += earned;
      rows.push([
        `"${sanitizeCsvCell(weekLabel)}"`,
        `"${sanitizeCsvCell(range)}"`,
        `"${sanitizeCsvCell(s.day)}"`,
        `"${sanitizeCsvCell(s.type)}"`,
        `"${sanitizeCsvCell(s.workplace)}"`,
        `"${sanitizeCsvCell(s.start)}"`,
        `"${sanitizeCsvCell(s.end)}"`,
        Number(s.breakMinutes) || 0,
        (Number(s.hours) || 0).toFixed(2),
        Math.round(getShiftRate(s, state.settings)),
        Number(s.otRate) || 1,
        Math.round(Number(s.allowance) || 0),
        Math.round(Number(s.deduction) || 0),
        Math.round(earned),
        `"${sanitizeCsvCell(s.note || '')}"`
      ].join(','));
    }
  }
  rows.push(`"TOTAL",,,,,,,,${totalHours.toFixed(2)},,,,,${Math.round(totalSalary)},""`);
  return `\uFEFF${rows.join('\r\n')}`;
}

export function validateBackupJson(rawText, fallbackLang = 'vi') {
  try {
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.weeks)) return null;
    return normalizeState(parsed, fallbackLang);
  } catch {
    return null;
  }
}

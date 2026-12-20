import { DAY_CODES, type AppSettings, type Currency, type DayCode, type Shift, type ShiftType, type Week } from './types.ts';

const DAY_INDEX: Record<DayCode, number> = {
  T2: 0,
  T3: 1,
  T4: 2,
  T5: 3,
  T6: 4,
  T7: 5,
  CN: 6
};

const VI_NUMBER = new Intl.NumberFormat('vi-VN');
const EN_NUMBER = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

export function formatMoney(amount: number, currency: Currency = 'VND'): string {
  const value = Math.round(Number.isFinite(amount) ? amount : 0);
  if (currency === 'USD') return `$${EN_NUMBER.format(value)}`;
  if (currency === 'JPY') return `¥${EN_NUMBER.format(value)}`;
  return `${VI_NUMBER.format(value)}đ`;
}

export function formatRate(rate: number, currency: Currency = 'VND'): string {
  return `${formatMoney(rate, currency)}/h`;
}

export function formatNumberInput(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '';
  return VI_NUMBER.format(Math.round(value));
}

export function parseNumericInput(raw: string): number {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return 0;
  const num = Number(digits);
  return Number.isFinite(num) ? Math.min(num, 100_000_000) : 0;
}

export function formatHoursDecimal(hours: number): string {
  const h = Number.isFinite(hours) ? hours : 0;
  return `${h.toFixed(1)}h`;
}

export function formatHoursLong(hours: number): string {
  const totalMinutes = Math.max(0, Math.round((Number.isFinite(hours) ? hours : 0) * 60));
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

export function parseSmartTime(raw: string): string | null {
  const str = String(raw || '').trim().toLowerCase();
  if (!str) return null;

  const clamp = (h: number, m: number): string => {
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
      const h1 = Number(str.slice(0, 1));
      const m1 = Number(str.slice(1));
      if (m1 < 60) return clamp(h1, m1);
      return clamp(Number(str.slice(0, 2)), Number(str.slice(2)) * 10);
    }
    return clamp(Number(str.slice(0, 2)), Number(str.slice(2)));
  }

  return null;
}

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 60 + m;
}

export function calculateHoursDiff(start: string, end: string, breakMinutes = 0): number {
  const s = timeToMinutes(start);
  let e = timeToMinutes(end);
  if (e <= s) e += 24 * 60;
  const total = Math.max(0, e - s - Math.max(0, breakMinutes));
  return Math.round((total / 60) * 100) / 100;
}

export function detectShiftType(start: string): ShiftType {
  const mins = timeToMinutes(start);
  if (mins >= 5 * 60 && mins < 11 * 60 + 30) return 'Sáng';
  if (mins >= 11 * 60 + 30 && mins < 17 * 60) return 'Trưa';
  if (mins >= 17 * 60 || mins < 5 * 60) return 'Tối';
  return 'Khác';
}

export function getShiftRate(shift: Shift, settings: AppSettings, week?: Week): number {
  if (typeof shift.rate === 'number' && Number.isFinite(shift.rate) && shift.rate >= 0) {
    return shift.rate;
  }
  const wpRate = settings.workplaceRates[shift.workplace];
  if (typeof wpRate === 'number' && Number.isFinite(wpRate) && wpRate >= 0) {
    return wpRate;
  }
  return week?.rate ?? 0;
}

export function getShiftEarnings(shift: Shift, settings: AppSettings, week?: Week): number {
  const rate = getShiftRate(shift, settings, week);
  const ot = shift.otRate || 1;
  const allowance = shift.allowance || 0;
  const deduction = shift.deduction || 0;
  return Math.max(0, Math.round(shift.hours * rate * ot + allowance - deduction));
}

export function getWeekTotals(week: Week | null, settings: AppSettings) {
  if (!week) return { salary: 0, hours: 0, shiftCount: 0, avgHours: 0 };
  let salary = 0;
  let hours = 0;
  for (const s of week.shifts) {
    salary += getShiftEarnings(s, settings, week);
    hours += s.hours;
  }
  const shiftCount = week.shifts.length;
  return {
    salary,
    hours: Math.round(hours * 100) / 100,
    shiftCount,
    avgHours: shiftCount > 0 ? Math.round((hours / shiftCount) * 100) / 100 : 0
  };
}

export function sortShifts(shifts: Shift[]): Shift[] {
  return [...shifts].sort((a, b) => {
    const dayDiff = DAY_INDEX[a.day] - DAY_INDEX[b.day];
    if (dayDiff !== 0) return dayDiff;
    return timeToMinutes(a.start) - timeToMinutes(b.start);
  });
}

export function getMondayIso(date: Date = new Date()): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dom = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dom}`;
}

export function addDaysIso(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function parseSmartDate(raw: string): string | null {
  const str = String(raw || '').trim();
  const pad = (n: number) => String(n).padStart(2, '0');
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

export function formatIsoToDisplay(iso?: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function formatShiftShortDate(week: Week, day: DayCode): string {
  if (!week.startDate) return '';
  const iso = addDaysIso(week.startDate, DAY_INDEX[day]);
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
}

export function getWeekDateRange(week: Week | null): string {
  if (!week?.startDate) return '';
  const start = week.startDate;
  const end = addDaysIso(start, 6);
  const [, sm, sd] = start.split('-');
  const [, em, ed] = end.split('-');
  return `${sd}/${sm} – ${ed}/${em}`;
}

export function getTodayDayCode(date: Date = new Date()): DayCode {
  const map: DayCode[] = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  return map[date.getDay()];
}

export function getLatestWeek(weeks: Week[]): Week | null {
  if (weeks.length === 0) return null;
  let latest = weeks[weeks.length - 1];
  let maxDate = latest.startDate ?? '';
  for (const w of weeks) {
    const d = w.startDate ?? '';
    if (d && (!maxDate || d >= maxDate)) {
      maxDate = d;
      latest = w;
    }
  }
  return latest;
}

export function normalizeSettings(raw?: Partial<AppSettings> | null): AppSettings {
  const workplaces = Array.from(
    new Set(
      (raw?.workplaces ?? [])
        .map((w) => (typeof w === 'string' ? w.trim() : ''))
        .filter((w) => w.length > 0)
    )
  );
  const finalWorkplaces = workplaces.length > 0 ? workplaces : ['Mặc định'];
  const defaultWorkplace =
    raw?.defaultWorkplace && finalWorkplaces.includes(raw.defaultWorkplace)
      ? raw.defaultWorkplace
      : finalWorkplaces[0];
  const workplaceRates: Record<string, number> = {};
  for (const wp of finalWorkplaces) {
    const val = Number(raw?.workplaceRates?.[wp]);
    workplaceRates[wp] = Number.isFinite(val) && val >= 0 ? val : 25000;
  }
  return {
    workplaces: finalWorkplaces,
    workplaceRates,
    workplaceColors: raw?.workplaceColors && typeof raw.workplaceColors === 'object' ? { ...raw.workplaceColors } : {},
    defaultWorkplace,
    avatar: typeof raw?.avatar === 'string' && raw.avatar.trim() ? raw.avatar.trim() : 'avatar-1',
    monthlyGoal: Math.max(0, Number(raw?.monthlyGoal) || 0),
    weeklyGoal: Math.max(0, Number(raw?.weeklyGoal) || 0),
    language: raw?.language === 'en' || raw?.language === 'ja' ? raw.language : 'vi',
    currency: raw?.currency === 'USD' || raw?.currency === 'JPY' ? raw.currency : 'VND'
  };
}

export function normalizeWeeks(weeks: Week[]): Week[] {
  if (weeks.length === 0) {
    return [
      {
        id: 'week-1',
        name: 'Tuần 1',
        startDate: getMondayIso(),
        rate: 0,
        shifts: []
      }
    ];
  }
  return weeks.map((w, idx) => ({
    ...w,
    name: w.name.trim() || `Tuần ${idx + 1}`,
    startDate: w.startDate && /^\d{4}-\d{2}-\d{2}$/.test(w.startDate) ? w.startDate : getMondayIso(),
    shifts: sortShifts(w.shifts)
  }));
}

export function getDailySeries(week: Week | null, settings: AppSettings) {
  return DAY_CODES.map((day) => {
    const dayShifts = week ? week.shifts.filter((s) => s.day === day) : [];
    const salary = dayShifts.reduce((sum, s) => sum + getShiftEarnings(s, settings, week ?? undefined), 0);
    const hours = dayShifts.reduce((sum, s) => sum + s.hours, 0);
    return { day, salary, hours: Math.round(hours * 100) / 100 };
  });
}

export interface WorkplaceStat {
  workplace: string;
  salary: number;
  hours: number;
  shifts: number;
  share: number;
}

export function getWorkplaceBreakdown(weeks: Week[], settings: AppSettings): WorkplaceStat[] {
  const map = new Map<string, { salary: number; hours: number; shifts: number }>();
  let totalSalary = 0;
  for (const w of weeks) {
    for (const s of w.shifts) {
      const earned = getShiftEarnings(s, settings, w);
      totalSalary += earned;
      const cur = map.get(s.workplace) ?? { salary: 0, hours: 0, shifts: 0 };
      cur.salary += earned;
      cur.hours += s.hours;
      cur.shifts += 1;
      map.set(s.workplace, cur);
    }
  }
  return Array.from(map.entries())
    .map(([workplace, v]) => ({
      workplace,
      salary: v.salary,
      hours: Math.round(v.hours * 100) / 100,
      shifts: v.shifts,
      share: totalSalary > 0 ? Math.round((v.salary / totalSalary) * 100) : 0
    }))
    .sort((a, b) => b.salary - a.salary);
}

export interface MonthlyStat {
  monthKey: string;
  label: string;
  salary: number;
  hours: number;
  shifts: number;
}

export function getMonthlyBreakdown(weeks: Week[], settings: AppSettings): MonthlyStat[] {
  const map = new Map<string, { salary: number; hours: number; shifts: number }>();
  for (const w of weeks) {
    const baseIso = w.startDate ?? getMondayIso();
    for (const s of w.shifts) {
      const iso = addDaysIso(baseIso, DAY_INDEX[s.day]);
      const monthKey = iso.slice(0, 7);
      const cur = map.get(monthKey) ?? { salary: 0, hours: 0, shifts: 0 };
      cur.salary += getShiftEarnings(s, settings, w);
      cur.hours += s.hours;
      cur.shifts += 1;
      map.set(monthKey, cur);
    }
  }
  return Array.from(map.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([monthKey, v]) => {
      const [y, m] = monthKey.split('-');
      return {
        monthKey,
        label: `${m}/${y}`,
        salary: v.salary,
        hours: Math.round(v.hours * 100) / 100,
        shifts: v.shifts
      };
    });
}

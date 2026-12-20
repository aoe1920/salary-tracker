import { getShiftEarnings, getShiftRate, getWeekDateRange } from './calculator';
import { DAY_LABELS, SHIFT_TYPE_LABELS } from './i18n';
import { exportTextFile } from './native';
import { BackupSchema, type AppSettings, type BackupPayload, type Week } from './types';
import { sanitizeCsvCell, slugify } from './utils';

function stamp(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`;
}

export async function exportAllWeeksCsv(weeks: Week[], settings: AppSettings): Promise<string> {
  const lang = settings.language;
  const rows: string[] = [
    [
      'Week',
      'Date Range',
      'Day',
      'Shift',
      'Workplace',
      'Start',
      'End',
      'Break (min)',
      'Hours',
      'Rate',
      'OT',
      'Allowance',
      'Deduction',
      'Total',
      'Note'
    ]
      .map((c) => `"${sanitizeCsvCell(c)}"`)
      .join(',')
  ];

  let totalHours = 0;
  let totalSalary = 0;

  for (const w of weeks) {
    const range = getWeekDateRange(w);
    for (const s of w.shifts) {
      const rate = getShiftRate(s, settings, w);
      const earned = getShiftEarnings(s, settings, w);
      totalHours += s.hours;
      totalSalary += earned;
      rows.push(
        [
          `"${sanitizeCsvCell(w.name)}"`,
          `"${sanitizeCsvCell(range)}"`,
          `"${sanitizeCsvCell(DAY_LABELS[lang][s.day])}"`,
          `"${sanitizeCsvCell(SHIFT_TYPE_LABELS[lang][s.type])}"`,
          `"${sanitizeCsvCell(s.workplace)}"`,
          `"${sanitizeCsvCell(s.start)}"`,
          `"${sanitizeCsvCell(s.end)}"`,
          String(s.breakMinutes || 0),
          s.hours.toFixed(2),
          String(Math.round(rate)),
          String(s.otRate || 1),
          String(Math.round(s.allowance || 0)),
          String(Math.round(s.deduction || 0)),
          String(Math.round(earned)),
          `"${sanitizeCsvCell(s.note || '')}"`
        ].join(',')
      );
    }
  }

  rows.push(`"TOTAL",,,,,,,,${totalHours.toFixed(2)},,,,,${Math.round(totalSalary)},""`);
  const fileName = `SalaryTracker_${slugify('all-weeks')}_${stamp()}.csv`;
  await exportTextFile(fileName, `\uFEFF${rows.join('\r\n')}`, 'text/csv;charset=utf-8;');
  return fileName;
}

export async function exportJsonBackup(weeks: Week[], settings: AppSettings): Promise<string> {
  const payload: BackupPayload = {
    version: '3.0',
    exportDate: new Date().toISOString(),
    settings,
    weeks
  };
  const fileName = `SalaryTracker_Backup_${stamp()}.json`;
  await exportTextFile(fileName, JSON.stringify(payload, null, 2), 'application/json');
  return fileName;
}

export function parseJsonBackup(rawText: string): BackupPayload | null {
  try {
    const parsed = JSON.parse(rawText);
    const result = BackupSchema.safeParse(parsed);
    if (!result.success) return null;
    return result.data;
  } catch {
    return null;
  }
}

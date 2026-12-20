import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateHoursDiff,
  getMonthlyBreakdown,
  getShiftEarnings,
  getWeekTotals,
  normalizeSettings,
  parseSmartDate,
  parseSmartTime
} from '../src/lib/calculator.ts';
import { BackupSchema } from '../src/lib/types.ts';
import { sanitizeCsvCell } from '../src/lib/utils.ts';

test('parseSmartTime parses compact and shorthand inputs', () => {
  assert.equal(parseSmartTime('17'), '17:00');
  assert.equal(parseSmartTime('1730'), '17:30');
  assert.equal(parseSmartTime('9h5'), '09:50');
  assert.equal(parseSmartTime('17.5'), '17:30');
  assert.equal(parseSmartTime('24:00'), '24:00');
  assert.equal(parseSmartTime('abc'), null);
});

test('calculateHoursDiff supports standard and overnight shifts', () => {
  assert.equal(calculateHoursDiff('17:00', '21:30', 0), 4.5);
  assert.equal(calculateHoursDiff('22:00', '02:00', 0), 4);
  assert.equal(calculateHoursDiff('08:00', '12:00', 30), 3.5);
});

test('getShiftEarnings applies rate, OT, allowance and deduction', () => {
  const settings = normalizeSettings({
    workplaces: ['Cafe'],
    workplaceRates: { Cafe: 30000 },
    defaultWorkplace: 'Cafe'
  });
  const earned = getShiftEarnings(
    {
      id: 's1',
      day: 'T2',
      type: 'Tối',
      workplace: 'Cafe',
      start: '17:00',
      end: '21:00',
      breakMinutes: 0,
      hours: 4,
      otRate: 1.5,
      allowance: 20000,
      deduction: 10000,
      note: ''
    },
    settings
  );
  assert.equal(earned, 190000);
});

test('getWeekTotals and getMonthlyBreakdown aggregate correctly', () => {
  const settings = normalizeSettings({
    workplaces: ['Cafe'],
    workplaceRates: { Cafe: 25000 },
    defaultWorkplace: 'Cafe'
  });
  const week = {
    id: 'w1',
    name: 'Tuần 1',
    startDate: '2026-12-14',
    rate: 0,
    shifts: [
      {
        id: 's1',
        day: 'T2' as const,
        type: 'Sáng' as const,
        workplace: 'Cafe',
        start: '08:00',
        end: '12:00',
        breakMinutes: 0,
        hours: 4,
        otRate: 1,
        allowance: 0,
        deduction: 0,
        note: ''
      }
    ]
  };
  const totals = getWeekTotals(week, settings);
  assert.equal(totals.salary, 100000);
  assert.equal(totals.hours, 4);
  assert.equal(totals.shiftCount, 1);

  const monthly = getMonthlyBreakdown([week], settings);
  assert.equal(monthly[0].monthKey, '2026-12');
  assert.equal(monthly[0].salary, 100000);
});

test('parseSmartDate and BackupSchema validate boundaries', () => {
  assert.equal(parseSmartDate('14/12/2026'), '2026-12-14');
  assert.equal(parseSmartDate('31/02/2026'), null);
  assert.equal(sanitizeCsvCell('=CMD()'), "'=CMD()");
  const valid = BackupSchema.safeParse({
    version: '3.0',
    weeks: [{ id: 'w1', name: 'Week 1', rate: 0, shifts: [] }]
  });
  assert.equal(valid.success, true);
  const invalid = BackupSchema.safeParse({ weeks: [{ id: '', name: '' }] });
  assert.equal(invalid.success, false);
});

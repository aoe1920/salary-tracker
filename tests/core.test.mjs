import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildCsvContent,
  calculateHoursDiff,
  createEmptyState,
  detectShiftType,
  formatDateDigitsInput,
  formatHoursColon,
  formatWeekName,
  getFirstUnusedPaletteId,
  getGoalProgress,
  getMonthlySeries,
  getShiftEarnings,
  getWeekTotals,
  getWorkplaceColor,
  normalizeState,
  parseSmartDate,
  parseSmartTime,
  resolvePaletteId,
  sanitizeCsvCell,
  suggestDefaultShiftTimes,
  validateBackupJson
} from '../src/lib/core.js';

test('createEmptyState has default workplace and zero shifts', () => {
  const s = createEmptyState('vi');
  assert.equal(s.weeks.length, 1);
  assert.equal(s.weeks[0].shifts.length, 0);
  assert.deepEqual(s.settings.workplaces, ['Mặc định']);
  assert.equal(s.settings.defaultWorkplace, 'Mặc định');
  assert.equal(s.settings.workplaceRates['Mặc định'], 0);
  assert.equal(s.settings.workplaceColors['Mặc định'], 'sky');
  const norm = normalizeState({ settings: { workplaces: [] }, weeks: [] }, 'vi');
  assert.deepEqual(norm.settings.workplaces, ['Mặc định']);
});

test('parseSmartTime parses compact and shorthand inputs', () => {
  assert.equal(parseSmartTime('17'), '17:00');
  assert.equal(parseSmartTime('1730'), '17:30');
  assert.equal(parseSmartTime('9h5'), '09:50');
  assert.equal(parseSmartTime('17.5'), '17:30');
  assert.equal(parseSmartTime('24:00'), '24:00');
  assert.equal(parseSmartTime('bad'), null);
});

test('calculateHoursDiff supports overnight shifts and breaks', () => {
  assert.deepEqual(calculateHoursDiff('08:00', '12:00', 0), { hours: 4, overnight: false });
  assert.deepEqual(calculateHoursDiff('22:00', '02:00', 0), { hours: 4, overnight: true });
  assert.deepEqual(calculateHoursDiff('09:00', '14:00', 30), { hours: 4.5, overnight: false });
});

test('earnings, week totals, and monthly series compute accurately', () => {
  const state = normalizeState({
    settings: { workplaces: ['Cafe'], workplaceRates: { Cafe: 30000 } },
    weeks: [
      {
        id: 'w1',
        name: 'Week 1',
        startDate: '2026-12-14',
        shifts: [
          {
            id: 's1',
            day: 'Mon',
            type: 'Evening',
            workplace: 'Cafe',
            start: '17:00',
            end: '21:00',
            hours: 4,
            rate: 30000,
            otRate: 1.5,
            allowance: 20000,
            deduction: 10000,
            note: ''
          }
        ]
      }
    ]
  });

  assert.equal(getShiftEarnings(state.weeks[0].shifts[0], state.settings), 190000);
  const totals = getWeekTotals(state.weeks[0], state.settings);
  assert.equal(totals.salary, 190000);
  assert.equal(totals.hours, 4);
  assert.equal(totals.shiftCount, 1);

  const monthly = getMonthlySeries(state);
  assert.equal(monthly[0].monthKey, '2026-12');
  assert.equal(monthly[0].salary, 190000);
});

test('date parser, CSV sanitization, and JSON backup validation', () => {
  assert.equal(parseSmartDate('14/12/2026'), '2026-12-14');
  assert.equal(parseSmartDate('31/02/2026'), null);
  assert.equal(sanitizeCsvCell('=CMD()'), "'=CMD()");
  const csv = buildCsvContent(createEmptyState('vi'));
  assert.equal(csv.startsWith('\uFEFF'), true);
  assert.equal(validateBackupJson('not json'), null);
  const valid = validateBackupJson(JSON.stringify({ weeks: [{ id: 'w1', name: 'W1', shifts: [] }] }));
  assert.equal(valid?.weeks.length, 1);
});

test('workplace colors resolve by id or hex and avoid collisions', () => {
  assert.equal(resolvePaletteId('emerald'), 'emerald');
  assert.equal(resolvePaletteId('#1E8E3E'), 'emerald');
  assert.equal(resolvePaletteId('unknown'), '');
  const settings = {
    workplaces: ['Cafe', 'Shop'],
    workplaceColors: { Cafe: 'violet', Shop: '#0d9488' }
  };
  assert.equal(getWorkplaceColor('Cafe', settings).id, 'violet');
  assert.equal(getWorkplaceColor('Shop', settings).id, 'teal');
  const nextFree = getFirstUnusedPaletteId(['Cafe', 'Shop'], settings.workplaceColors);
  assert.equal(nextFree, 'sky');
});

test('formatHoursColon formats decimal hours as HH:MM', () => {
  assert.equal(formatHoursColon(0), '00:00');
  assert.equal(formatHoursColon(3.5), '03:30');
  assert.equal(formatHoursColon(16.42), '16:25');
});

test('detectShiftType picks the dominant time window', () => {
  assert.equal(detectShiftType('06:00', '09:30'), 'Morning');
  assert.equal(detectShiftType('09:00', '13:00'), 'Noon');
  assert.equal(detectShiftType('07:00', '11:00'), 'Morning');
  assert.equal(detectShiftType('16:00', '21:00'), 'Evening');
  assert.equal(detectShiftType('22:00', '06:00'), 'Evening');
  assert.equal(detectShiftType('09:00', '11:00'), 'Morning');
});

test('suggestDefaultShiftTimes rounds end up to 5 min and uses work habit', () => {
  const sampleNow = new Date(2026, 11, 21, 18, 39);
  const empty = createEmptyState('vi');
  const def = suggestDefaultShiftTimes(empty, '', sampleNow);
  assert.equal(def.end, '18:40');
  assert.equal(def.start, '14:40');
  assert.equal(def.type, 'Noon');

  const withHabit = {
    ...empty,
    settings: { ...empty.settings, defaultWorkplace: 'Cafe' },
    weeks: [{
      id: 'w1',
      shifts: [
        { workplace: 'Cafe', hours: 3 },
        { workplace: 'Cafe', hours: 3 }
      ]
    }]
  };
  const habit = suggestDefaultShiftTimes(withHabit, 'Cafe', new Date(2026, 11, 21, 21, 1));
  assert.equal(habit.end, '21:05');
  assert.equal(habit.start, '18:05');
  assert.equal(habit.type, 'Evening');
});

test('formatWeekName formats consistently by language and index', () => {
  const weeks = [{ id: 'a', name: 'Old' }, { id: 'b', name: 'Week 99' }];
  assert.equal(formatWeekName(weeks[0], 'vi', weeks), 'Tuần 1');
  assert.equal(formatWeekName(weeks[1], 'en', weeks), 'Week 2');
  assert.equal(formatWeekName(weeks[1], 'ja', weeks), '第2週');
  assert.equal(formatWeekName(3, 'vi'), 'Tuần 3');
});

test('getGoalProgress sums shifts inside custom start and day window', () => {
  const state = normalizeState({
    settings: {
      goalDays: 14,
      goalStartDate: '2026-12-10',
      goalAmount: 1000
    },
    weeks: [
      {
        id: 'w1',
        startDate: '2026-12-07',
        shifts: [
          { day: 'Mon', start: '08:00', end: '12:00', hours: 4, rate: 100 },
          { day: 'Thu', start: '08:00', end: '12:00', hours: 4, rate: 100 }
        ]
      },
      {
        id: 'w2',
        startDate: '2026-12-14',
        shifts: [
          { day: 'Tue', start: '08:00', end: '10:00', hours: 2, rate: 100 }
        ]
      }
    ]
  });
  const prog = getGoalProgress(state, new Date(2026, 11, 16));
  assert.equal(prog.endDate, '2026-12-23');
  assert.equal(prog.current, 600);
  assert.equal(prog.pct, 60);
  assert.equal(prog.remaining, 400);

  const migrated = normalizeState({ settings: { goalPeriod: 'weekly', goalAmount: 500 } });
  assert.equal(migrated.settings.goalDays, 7);
});

test('formatDateDigitsInput caps at 8 digits, auto-formats slashes, and clamps invalid dates', () => {
  assert.equal(formatDateDigitsInput('31022026'), '28/02/2026');
  assert.equal(formatDateDigitsInput('99152026999'), '31/12/2026');
  assert.equal(formatDateDigitsInput('29022024'), '29/02/2024');
  assert.equal(formatDateDigitsInput('0512'), '05/12');
});

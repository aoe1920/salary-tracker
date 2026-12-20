import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateHoursDiff,
  createEmptyState,
  getMonthlySeries,
  getShiftEarnings,
  getWeekTotals,
  normalizeState,
  parseSmartTime,
  sanitizeCsvCell
} from '../js/core.js';

test('createEmptyState starts clean with zero sample data', () => {
  const s = createEmptyState();
  assert.equal(s.weeks.length, 1);
  assert.equal(s.weeks[0].shifts.length, 0);
  assert.equal(s.settings.workplaces.length, 0);
});

test('parseSmartTime parses shorthand time strings', () => {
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

test('getShiftEarnings, getWeekTotals and getMonthlySeries compute accurately', () => {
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

test('sanitizeCsvCell prevents formula injection', () => {
  assert.equal(sanitizeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(sanitizeCsvCell('+cmd'), "'+cmd");
  assert.equal(sanitizeCsvCell('Normal'), 'Normal');
});

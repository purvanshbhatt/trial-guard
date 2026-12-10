// Run: node test.js
const assert = require('node:assert/strict');
const TG = require('./lib.js');

// Month-end clamping and cycles
assert.equal(TG.addCycle('2026-01-31', 'month'), '2026-02-28');
assert.equal(TG.addCycle('2028-01-31', 'month'), '2028-02-29');
assert.equal(TG.addCycle('2026-11-30', 'quarter'), '2027-02-28');
assert.equal(TG.addCycle('2026-12-28', 'week'), '2027-01-04');
assert.equal(TG.addCycle('2024-02-29', 'year'), '2025-02-28');

// A past renewal rolls forward from the original day, not from a clamped one
const s = { id: 'a', name: 'Music', cents: 1099, cycle: 'month', next: '2026-01-31', trial: false, remindDays: 2 };
assert.equal(TG.nextCharge(s, '2026-04-15'), '2026-04-30');
assert.equal(TG.nextCharge(s, '2026-03-01'), '2026-03-31');
assert.equal(TG.nextCharge({ ...s, trial: true, next: '2026-01-05' }, '2026-03-01'), '2026-01-05');

// Totals: integer cents, trials kept apart, cancelled counted as savings
const subs = [
  { ...s, id: 'm', cents: 1099, cycle: 'month', next: '2026-12-20' },
  { ...s, id: 'y', name: 'Storage', cents: 9999, cycle: 'year', next: '2027-06-01' },
  { ...s, id: 'w', name: 'Paper', cents: 300, cycle: 'week', next: '2026-12-12' },
  { ...s, id: 't', name: 'Fitness', cents: 1499, cycle: 'month', next: '2026-12-14', trial: true },
  { ...s, id: 'c', name: 'Old', cents: 500, cycle: 'month', next: '2026-12-11', cancelled: true },
];
const sum = TG.summary(subs, '2026-12-10');
assert.equal(sum.yearly, 1099 * 12 + 9999 + 300 * 52);
assert.equal(sum.monthly, 1099 + Math.round(9999 / 12) + 1300);
assert.equal(sum.trialsYearly, 1499 * 12);
assert.equal(sum.saved, 6000);
assert.deepEqual(sum.upcoming.map(x => [x.s.id, x.date, x.days]), [['w', '2026-12-12', 2], ['t', '2026-12-14', 4], ['m', '2026-12-20', 10]]);

// Calendar file: CRLF, folded lines, escaped text, all-day reminder N days early, recurrence, alarm
const ics = TG.ics([{ ...subs[0], name: 'Music, Family; Plan' }, subs[3]], { on: '2026-12-10', stamp: '20261210T000000Z' });
assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n') && ics.endsWith('END:VCALENDAR\r\n'));
assert.ok(!/[^\r]\n/.test(ics), 'bare LF found');
assert.ok(ics.split('\r\n').every(l => new TextEncoder().encode(l).length <= 75), 'line over 75 octets');
const unfolded = ics.replace(/\r\n /g, '');
assert.match(unfolded, /DTSTART;VALUE=DATE:20261218\r\n/);
assert.ok(unfolded.includes('SUMMARY:Music\\, Family\\; Plan renews: 10.99 on 2026-12-20'));
assert.match(unfolded, /RRULE:FREQ=MONTHLY\r\n/);
assert.match(unfolded, /SUMMARY:Cancel Fitness before the trial converts/);
assert.equal((unfolded.match(/BEGIN:VALARM/g) || []).length, 2);
assert.equal((unfolded.match(/RRULE/g) || []).length, 1, 'trials do not repeat');

// Backup import rejects bad data and cleans the rest
assert.throws(() => TG.validate({ nope: 1 }), /not a Trial Guard backup/);
assert.throws(() => TG.validate([{ name: 'x', cents: 1.5, cycle: 'month', next: '2026-01-01' }]), /price/);
assert.throws(() => TG.validate([{ name: 'x', cents: 100, cycle: 'daily', next: '2026-01-01' }]), /cycle/);
const ok = TG.validate({ subs: [{ id: '<x>', name: ' Gym ', cents: 2500, cycle: 'month', next: '2026-01-01', cancelUrl: 'javascript:alert(1)', remindDays: 99 }] });
assert.deepEqual([ok[0].id, ok[0].name, ok[0].cancelUrl, ok[0].remindDays], ['x', 'Gym', '', 2]);
console.log('all tests pass');

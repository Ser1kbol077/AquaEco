const assert = require('node:assert/strict');
const { dateKey, shiftDay, emptyState, goalFor, dayInfo, parseMl } =
  require('../model.js');

for (const tz of ['Asia/Almaty', 'America/New_York']) {
  process.env.TZ = tz;
  assert.equal(dateKey(new Date(2026, 0, 1, 0, 0, 1)), '2026-01-01');
  assert.equal(dateKey(new Date(2025, 11, 31, 23, 59, 59)), '2025-12-31');
  assert.equal(shiftDay('2026-01-01', -1), '2025-12-31');
  assert.equal(shiftDay('2024-02-28', 1), '2024-02-29');
  assert.equal(shiftDay('2024-03-01', -1), '2024-02-29');
  assert.equal(shiftDay('2025-02-28', 1), '2025-03-01');
  assert.equal(shiftDay('2026-03-07', 2), '2026-03-09');
  assert.equal(shiftDay('2026-11-01', 1), '2026-11-02');
}

for (const n of [1, 250, 500, 9999]) assert.equal(parseMl(String(n)), n);
for (const input of ['', '  ', '0', '-1', '2.5', '1e3', '10000', '250ml']) {
  assert.equal(parseMl(input), null, JSON.stringify(input));
}

const state = emptyState();
const day = '2026-12-19';
function check(total, goal, remaining, percent) {
  const info = dayInfo(state, day);
  for (const [key, value] of Object.entries({ total, goal, remaining, percent })) {
    assert.equal(info[key], value, key + ' for ' + total + '/' + goal);
  }
}
check(0, 2000, 2000, 0);
state.goals['2026-12-20'] = 2200;
state.goals['2026-12-17'] = 1500;
state.goals['2026-12-14'] = 1750;
assert.equal(goalFor(state, '2026-12-13'), 2000);
assert.equal(goalFor(state, '2026-12-14'), 1750);
assert.equal(goalFor(state, day), 1500);
assert.equal(goalFor(state, '2027-01-01'), 2200);
state.entries.push({ id: 'a', day: '2026-12-18', time: '23:59', ml: 500 });
check(0, 1500, 1500, 0);
state.entries.push({ id: 'b', day, time: '00:01', ml: 250 });
check(250, 1500, 1250, 17);
state.goals[day] = 2000;
assert.equal(goalFor(state, '2026-12-18'), 1500);
check(250, 2000, 1750, 13);
state.entries.push({ id: 'c', day, time: '09:05', ml: 1749 });
check(1999, 2000, 1, 99);
state.entries.push({ id: 'd', day, time: '09:05', ml: 1 });
check(2000, 2000, 0, 100);
state.entries.push({ id: 'e', day, time: '22:00', ml: 500 });
check(2500, 2000, 0, 100);
assert.equal(dayInfo(emptyState(), day).total, 0);
console.log('Model checks passed.');

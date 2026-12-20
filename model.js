'use strict';

// Keep calendar dates local. UTC dates can put late or early entries on the wrong day.
const WaterModel = (() => {
  const pad = value => String(value).padStart(2, '0');
  const dateKey = date => [date.getFullYear(), pad(date.getMonth()+1), pad(date.getDate())].join('-');
  const fromKey = key => new Date(key + 'T12:00:00');

  function shiftDay(key, delta) {
    const date = fromKey(key);
    date.setDate(date.getDate() + delta);
    return dateKey(date);
  }

  function parseMl(value) {
    const digits = String(value).trim();
    return /^\d{1,4}$/.test(digits) && +digits > 0 ? +digits : null;
  }

  const emptyState = () => ({ goals: {}, entries: [], amounts: [150, 250, 500] });

  function goalFor(state, day) {
    let latest = '';
    for (const date of Object.keys(state.goals)) {
      if (date <= day && date > latest) latest = date;
    }
    return state.goals[latest] || 2000;
  }

  function dayInfo(state, day) {
    const entries = state.entries.filter(entry => entry.day === day)
      .sort((a, b) => b.time.localeCompare(a.time) || b.id.localeCompare(a.id));
    const total = entries.reduce((sum, entry) => sum + entry.ml, 0);
    const goal = goalFor(state, day);
    const remaining = Math.max(0, goal - total);
    const percent = remaining ? Math.min(99, Math.round(total * 100 / goal)) : 100;
    return { entries, total, goal, remaining, percent };
  }

  function decode(json) {
    const state = emptyState();
    if (!json) return state;
    const raw = JSON.parse(json);
    const validKey = day => typeof day === 'string' && /^\d{4}-\d\d-\d\d$/.test(day)
      && dateKey(fromKey(day)) === day;
    const validMl = n => Number.isInteger(n) && parseMl(n) !== null;
    if (!Array.isArray(raw.entries) || typeof raw.goals !== 'object' || !raw.goals) {
      throw new Error('Invalid records');
    }
    state.entries = raw.entries.filter(e => e && validKey(e.day) && validMl(e.ml)
      && typeof e.id === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(e.time));
    for (const [key, goal] of Object.entries(raw.goals)) {
      if (validKey(key) && validMl(goal)) state.goals[key] = goal;
    }
    if (Array.isArray(raw.amounts) && raw.amounts.length === 3 && raw.amounts.every(validMl)) {
      state.amounts = raw.amounts;
    }
    return state;
  }

  return { pad, dateKey, fromKey, shiftDay, parseMl, emptyState, goalFor, dayInfo, decode };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = WaterModel;

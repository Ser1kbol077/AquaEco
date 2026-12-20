'use strict';

const AquaInsights = (() => {
  const { dayInfo, shiftDay, fromKey } = WaterModel;
  const t = (kk, ru, en) => I18n.t(kk, ru, en);
  const number = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, I18n.lang === 'en' ? ',' : '\u00a0');
  const volume = n => number(n) + ' ' + I18n.unit;
  const paths = {
    calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4m8-4v4M3 10h18m-13 4h.1m4 0h.1m4 0h.1M8 17.5h.1m4 0h.1"/>',
    file: '<path d="M5 4a2 2 0 0 1 2-2h7l5 5v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2Z"/><path d="M14 2v5h5M8.5 11h7M8.5 15h7M8.5 18h3"/>',
    water: '<path d="M12 2C10 6 4.5 11 4.5 14a7.5 7.5 0 0 0 15 0C19.5 11 14 6 12 2ZM8 14a4 4 0 0 0 3 3.8"/>',
    avg: '<path d="M4 20v-7m8 7V5m8 15V9M2 10h20" stroke-linecap="round"/>',
    goal: '<circle cx="12" cy="12" r="9.6"/><circle cx="12" cy="12" r="5.7"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/>',
    book: '<path d="M12 6C9 4 6 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1Zm0 0v14"/>',
    clock: '<circle cx="12" cy="12" r="9.5"/><path d="M12 6.5V12l3.5 2.1"/>'
  };
  const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${paths[name]}</svg>`;
  const dateText = (key, showYear = false) => {
    const date = fromKey(key);
    const month = I18n.months[date.getMonth()];
    if (I18n.lang === 'en') return `${month} ${date.getDate()}${showYear ? ', ' + date.getFullYear() : ''}`;
    return `${date.getDate()} ${month}${showYear ? ' ' + date.getFullYear() : ''}`;
  };
  const dateName = key => I18n.weekdays[fromKey(key).getDay()] + ', ' + dateText(key);

  function rangeText(first, last, today) {
    const sameMonth = first.slice(0, 7) === last.slice(0, 7);
    const crossesYear = first.slice(0, 4) !== last.slice(0, 4);
    const year = crossesYear || last.slice(0, 4) !== today.slice(0, 4);
    if (sameMonth && I18n.lang === 'en') {
      return dateText(first) + '–' + fromKey(last).getDate() + (year ? ', ' + fromKey(last).getFullYear() : '');
    }
    const left = sameMonth ? fromKey(first).getDate() : dateText(first, crossesYear);
    return left + (sameMonth ? '–' : ' – ') + dateText(last, year);
  }

  function getPeriod(state, end, length) {
    const days = Array.from({ length }, (_, i) => {
      const day = shiftDay(end, i - length + 1);
      return { day, ...dayInfo(state, day) };
    });
    const total = days.reduce((sum, day) => sum + day.total, 0);
    return {
      days, total, average: Math.round(total / length),
      reached: days.filter(day => day.remaining === 0).length
    };
  }

  // Numeric data and local ISO calendar dates only. The BOM keeps Kazakh labels readable in Excel.
  function savePeriod(days) {
    const rows = [[
      t('Күні', 'Дата', 'Date'),
      t('Ішкен су (мл)', 'Выпито (мл)', 'Water intake (ml)'),
      t('Күндік мақсат (мл)', 'Цель на день (мл)', 'Daily goal (ml)'),
      t('Орындалуы (%)', 'Выполнение (%)', 'Goal reached (%)'),
      t('Жазба саны', 'Количество записей', 'Entries')
    ]];
    days.forEach(d => rows.push([d.day, d.total, d.goal, d.percent, d.entries.length]));
    const file = new Blob(['\uFEFF', rows.map(row => row.join(',')).join('\r\n') + '\r\n'],
      { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = `AquaEco_${t('Есеп', 'Отчёт', 'Report')}_${days[0].day}_${days[days.length - 1].day}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }

  function metric(type, label, value, unit) {
    return `<div class="ins-metric">
      <span class="ins-mark ins-${type}">${icon(type)}</span>
      <div><p>${label}</p><strong>${number(value)} <small>${unit}</small></strong></div>
    </div>`;
  }

  function chart(days) {
    const shortDays = I18n.shortDays;
    const isWeek = days.length === 7;
    const max = Math.max(...days.map(d => Math.max(d.total, d.goal)));
    const leading = (fromKey(days[0].day).getDay() + 6) % 7;
    const headings = isWeek ? '' : shortDays.slice(1).concat(shortDays[0])
      .map(day => `<span class="ins-dow">${day}</span>`).join('');
    const items = days.map((item, index) => {
      const { day, total, goal, percent, remaining } = item;
      const date = fromKey(day);
      const name = `${dateName(day)}, ${volume(total)}, ${t('мақсат', 'цель', 'goal')} ${volume(goal)}, ${percent}%`;
      const level = !remaining ? 'met' : total === 0 ? 'none' : total * 2 < goal ? 'low' : 'mid';
      const position = !isWeek && index === 0 ? `style="grid-column:${1 + leading}"` : '';
      const bar = isWeek ? `
        <strong>${number(total)}</strong>
        <span class="ins-track">
          <span class="ins-volume" style="height:${total * 100 / max}%"></span>
          <span class="ins-goal-line" style="bottom:${goal * 100 / max}%"></span>
        </span>
        <span class="ins-day-name">${shortDays[date.getDay()]}</span>` : '';
      return `<button type="button" ${position} class="ins-cell ins-${level}" data-day="${day}"
        title="${name}" aria-label="${name}">${bar}<span>${date.getDate()}</span></button>`;
    }).join('');
    const legend = isWeek
      ? '<span><i class="ins-dash"></i>' + t('Күндік мақсат', 'Цель на день', 'Daily goal') + '</span>'
      : '<span><i class="ins-none"></i>0%</span><span><i class="ins-low"></i>&lt;50%</span><span><i class="ins-mid"></i>50–99%</span>';
    return `<section class="card ins-chart">
      <h2>${isWeek ? t('Ішкен су мөлшері', 'Сколько выпито', 'Water intake') : t('Мақсат күнтізбесі', 'Календарь целей', 'Goal calendar')}${isWeek ? '<small>' + I18n.unit + '</small>' : ''}</h2>
      <div role="group" aria-label="${t('Күнді таңдау', 'Выберите день', 'Select a day')}" class="ins-grid ${isWeek ? 'ins-week' : 'ins-month'}">
        ${headings}${items}
      </div>
      <div class="ins-legend">${legend}<span><i class="ins-met"></i>${t('Мақсат орындалды', 'Цель достигнута', 'Goal met')}</span></div>
    </section>`;
  }

  // Retain the chosen range while a record is being edited in the diary.
  let length = 7, end, selected, lastToday;
  function render(root, { state, today, openDay }) {
    if (!end || end > today || end === lastToday) {
      if (selected === end) selected = today;
      end = today;
    }
    lastToday = today;
    const period = getPeriod(state, end, length);
    const previous = getPeriod(state, shiftDay(end, -length), length);
    const start = period.days[0].day;
    if (!selected || selected < start || selected > end) selected = end;
    const delta = period.total - previous.total;
    const amount = volume(Math.abs(delta));
    const comparison = delta
      ? t(`Алдыңғы ${length} күнмен салыстырғанда <b>${amount} ${delta > 0 ? 'көп' : 'аз'}</b>`,
        `<b>На ${amount} ${delta > 0 ? 'больше' : 'меньше'}</b>, чем за предыдущие ${length} дней`,
        `<b>${amount} ${delta > 0 ? 'more' : 'less'}</b> than in the previous ${length} days`)
      : t(`Алдыңғы ${length} күнмен салыстырғанда <b>өзгеріс жоқ</b>`,
        `<b>Столько же</b>, сколько за предыдущие ${length} дней`,
        `<b>No change</b> from the previous ${length} days`);
    const dateLabel = t('Кезеңнің соңғы күнін таңдау', 'Выбрать последний день периода', 'Choose the end date');
    const downloadLabel = t('Есепті CSV түрінде жүктеу', 'Скачать отчёт в CSV', 'Download CSV report');
    const range = rangeText(start, end, today);
    const rerender = () => render(root, {state, today, openDay});
    const find = selector => root.querySelector(selector);
    root.innerHTML = `
      <div class="ins-head">
        <h1>${t('Статистика', 'Статистика', 'Statistics')}</h1>
        <div class="ins-controls">
          <div class="ins-switch" role="group" aria-label="${t('Есеп кезеңі', 'Период отчёта', 'Report period')}">
            ${[7, 30].map(n => `<button type="button" data-period="${n}" aria-pressed="${n === length}">${I18n.days(n)}</button>`).join('')}
          </div>
          <label class="ins-date" title="${dateLabel}">
            ${icon('calendar')}<span>${range}</span>
            <input type="date" min="0001-03-01" max="${today}" value="${end}" aria-label="${dateLabel}">
          </label>
          ${end !== today ? '<button type="button" class="ins-today">' + t('Бүгін', 'Сегодня', 'Today') + '</button>' : ''}
        </div>
        <button type="button" class="ins-export" title="${downloadLabel}" aria-label="${downloadLabel}">
          ${icon('file')} CSV
        </button>
      </div>
      <section class="card ins-overview" aria-label="${range}">
        <div class="ins-metrics">
          ${metric('water', t('Барлығы', 'Всего', 'Total'), period.total, I18n.unit)}
          ${metric('avg', t('Күніне орташа', 'В среднем за день', 'Daily average'), period.average, I18n.unit)}
          ${metric('goal', t('Мақсат орындалды', 'Цель достигнута', 'Goal met'), period.reached, '/ ' + I18n.days(length))}
        </div>
        <p class="ins-compare">${comparison}</p>
      </section>
      <div class="ins-pair">
        ${chart(period.days)}
        <section class="card ins-detail" aria-label="${t('Таңдалған күн', 'Выбранный день', 'Selected day')}">
          <div class="ins-day" aria-live="polite"></div>
          <button type="button" class="ins-open">${icon('book')} ${t('Күнделікте ашу', 'Открыть в дневнике', 'Open in diary')}</button>
        </section>
      </div>`;

    function select(day) {
      const detail = period.days.find(item => item.day === day);
      if (!detail) return;
      selected = day;
      const { total, goal, percent, entries } = detail;
      root.querySelectorAll('[data-day]').forEach(button =>
        button.setAttribute('aria-pressed', String(button.dataset.day === selected)));
      const panel = find('.ins-day');
      panel.innerHTML = `<h2>${dateName(day)}</h2>
        <div class="ins-reading"><span><b>${volume(total)}</b> / ${volume(goal)}</span> <strong>${percent}%</strong></div>
        <div class="ins-meter"><span style="width:${percent}%"></span></div>
        ${entries.length ? '<ul></ul>' : '<p class="ins-empty">' + icon('water') + t('Бұл күні жазба жоқ', 'За этот день нет записей', 'No entries for this day') + '</p>'}`;
      const list = panel.querySelector('ul');
      for (const entry of entries) {
        const row = document.createElement('li');
        row.innerHTML = icon('clock') + '<time></time><b></b>';
        row.querySelector('time').textContent = entry.time;
        row.querySelector('b').textContent = volume(entry.ml);
        list.append(row);
      }
    }

    find('.ins-grid').onclick = event => {
      const day = event.target.closest('[data-day]');
      if (day) select(day.dataset.day);
    };
    find('.ins-switch').onclick = event => {
      const button = event.target.closest('[data-period]');
      if (!button || +button.dataset.period === length) return;
      length = +button.dataset.period;
      rerender();
      find('[data-period="' + length + '"]').focus({preventScroll:true});
    };
    find('.ins-date input').onchange = event => {
      const picker = event.currentTarget;
      if (!picker.value || !picker.validity.valid || picker.value.length !== 10 || picker.value > today) {
        picker.value = end;
        return;
      }
      selected = end = picker.value;
      rerender();
    };
    if (end !== today) find('.ins-today').onclick = () => {
      selected = end = today;
      rerender();
    };
    find('.ins-export').onclick = () => savePeriod(period.days);
    find('.ins-open').onclick = () => openDay(selected);
    select(selected);
  }

  return { render };
})();

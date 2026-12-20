'use strict';

const AquaAwards = (() => {
  const { dayInfo, shiftDay, fromKey } = WaterModel;
  const t = (kk, ru, en) => I18n.t(kk, ru, en);

  // Count each local date once, even if the user has several entries that day.
  function measure(state, today) {
    const byDay = new Map();
    for (const e of state.entries) {
      if (e.day > today) continue;
      if (!byDay.has(e.day)) byDay.set(e.day, []);
      byDay.get(e.day).push(e);
    }
    const percents = new Map();
    let lastMet, run = 0, best = 0, achieved = 0;
    for (const key of [...byDay.keys()].sort()) {
      const info = dayInfo({ ...state, entries: byDay.get(key) }, key);
      percents.set(key, info.percent);
      if (info.remaining > 0) continue;
      run = lastMet === shiftDay(key, -1) ? run + 1 : 1;
      lastMet = key;
      best = Math.max(best, run);
      achieved++;
    }
    // An unfinished day doesn't break yesterday's streak until midnight.
    const streak = lastMet === today || lastMet === shiftDay(today, -1) ? run : 0;
    const series = target => best >= target ? target : streak;
    const cards = [
      ['sail', t('Алғашқы қадам', 'Первый шаг', 'First step'),
        t('Ішкен суыңызды алғаш рет белгілеңіз.', 'Сделайте первую запись в дневнике.', 'Log your first drink of water.'), byDay.size, 1],
      ['beacon', t('Алғашқы меже', 'Первая цель', 'First goal'),
        t('Күндік мақсатқа алғаш рет жетіңіз.', 'Впервые достигните цели на день.', 'Meet your daily goal for the first time.'), achieved, 1],
      ['peaks', t('Үш шың', 'Три вершины', 'Three peaks'),
        t('Мақсатқа 3 күн қатарынан жетіңіз.', 'Выполните цель 3 дня подряд.', 'Meet your goal 3 days in a row.'), series(3), 3],
      ['book', t('Су күнделігі', 'Дневник воды', 'Water diary'),
        t('Ішкен суыңызды 7 күн белгілеңіз.', 'Делайте записи в дневнике в течение 7 дней.', 'Log water on 7 different days.'), byDay.size, 7],
      ['compass', t('Үздік апта', 'Лучшая неделя', 'Perfect week'),
        t('Мақсатқа 7 күн қатарынан жетіңіз.', 'Выполните цель 7 дней подряд.', 'Meet your goal 7 days in a row.'), series(7), 7],
      ['cup', t('AquaEco шебері', 'Мастер AquaEco', 'AquaEco master'),
        t('Күндік мақсатты барлығы 30 рет орындаңыз.', 'Достигните дневной цели 30 раз.', 'Reach your daily goal on 30 different days.'), achieved, 30]
    ].map(([id, title, hint, count, target]) => ({
      id, title, hint, count: Math.min(count, target), target, done: count >= target
    }));
    const locked = cards.filter(c => !c.done);
    const next = locked.sort((a,b) => (a.target - a.count) - (b.target - b.count))[0];
    return {
      cards, percents,
      totals: { streak, best, earned: cards.length - locked.length, total: cards.length,
        earnedIds: cards.filter(card => card.done).map(card => card.id),
        nextTitle: next ? next.title : t('Барлық белгі сіздікі!', 'Все значки получены!', 'All badges earned!'),
        nextHint: next ? next.hint : t('Күнделігіңізді әрі қарай жүргізе беріңіз.', 'Продолжайте вести дневник.', 'Keep up the habit of logging your water.') }
    };
  }

  function summary(state, today) {
    return measure(state, today).totals;
  }

  // Small lake scenes inside each enamel badge. Every gradient/clip ID is unique.
  const designs = {
    sail: ['#8df7f8','#0088ed','#117ae1',`
      <circle cx="68" cy="29" r="9" fill="#fff8ae"/>
      <path fill="#e0feff" d="M8 53 22 38l14 12 9-5 21 4 13-12 14 13v10H6Z"/>
      <path fill="#11bade" d="M4 53q13-7 30 0t30 0 30 0v39H4Z"/>
      <path d="M7 65q12-4 26 0t28 0 28-2v26H7Z" fill="#1066cd"/>
      <path d="M47 18v38" stroke="#244c88" stroke-width="3"/>
      <path fill="#ff6648" d="m47 17 14 5-14 4Z"/>
      <path fill="#fff" d="m44 23-21 28 21-3Z"/>
      <path fill="#fff3b4" d="M51 27v22l20 2Q58 42 51 27Z"/>
      <path fill="#174c92" d="M20 54h56L64 65H32Z"/>
      <path fill="#ff8949" d="M20 54h56l-4 4H24Z"/>
      <path d="M20 68h45m-36 5h17m7 0h5" stroke="#8ee6ff" stroke-width="2.4" stroke-linecap="round"/>`],
    beacon: ['#ffed98','#ff9060','#e2733e',`
      <circle cx="27" cy="44" r="14" fill="#fff7c8"/>
      <path fill="#d37165" d="m5 61 25-9 16 8 26-15 21 9v33H5Z"/>
      <path fill="#2864a9" d="M4 60h86v30H4Z"/>
      <path fill="#25436e" d="m22 70 11-13 20-4 12 2 16 12 5 14H22Z"/>
      <path fill="#1c998e" d="m26 65 10-10 18-4 11 3 9 8-19-3Z"/>
      <path fill="#fff" d="M45 31h12l6 25H39Z"/>
      <path fill="#f65445" d="M43 39h16l1.6 7H41.4ZM40 52h22l1 4H39Z"/>
      <path fill="#f9ffff" d="M44 22h14v9H44Z"/>
      <path fill="#f65445" d="m40 23 11-8 11 8Z"/>
      <path d="M41 32h20m-16-8v7m12-7v7" fill="none" stroke="#344268" stroke-width="2.7" stroke-linecap="round"/>
      <path fill="#ffffd9" opacity=".75" d="M43 25v4L9 37l6-17Zm16 0v4l28 7-4-16Z"/>
      <path d="M18 69h21m13 5h18m-34 2h6" fill="none" stroke="#79e3ff" stroke-width="2.2" stroke-linecap="round"/>`],
    peaks: ['#c5b4fd','#ffb3c6','#7c69de',`
      <circle cx="58" cy="37" r="14" fill="#ffe9a2"/>
      <path fill="#8263d3" d="M4 58 24 32l11 13 33-12 25 34v20H4Z"/>
      <path fill="#f5faff" d="m15 44 9-12 10 12-7-3-3 4-4-4Zm43 1 10-12 11 15-10-7-4 5Z"/>
      <path fill="#615fc3" d="M4 71 27 56 47 20l29 46 14 7v20H4Z"/>
      <path fill="#383996" d="m47 20-3 26 10 14 21 5Z"/>
      <path fill="#fff" d="m33 45 14-25 15 24-12-6-4 6-5-7Z"/>
      <path fill="#303484" d="M5 54q29 5 45 17 18-12 39-14v34H5Z"/>
      <path fill="#82ddf6" d="M22 69q30 1 38-3L48 73l16 2-24 11H28l21-9-17-2 10-5Z"/>
      <path d="m28 26 1.6-4 4-1.5-4-1.4L28 15l-1.5 4-4 1.5 4 1.5Z" fill="#fff"/>`],
    book: ['#97f1df','#23b49f','#0a9988',`
      <path d="M9 64q14-7 31 1t46-5v27H9Z" fill="#119989"/>
      <g transform="rotate(-10 47 50)">
        <rect x="24" y="23" width="43" height="50" rx="6" fill="#144e70"/>
        <rect x="26" y="21" width="43" height="49" rx="5" fill="#ffda81"/>
        <rect x="29" y="24" width="37" height="43" rx="3" fill="#fffcf0"/>
        <path d="M38 22v46" stroke="#ffaf6b" stroke-width="1.6"/>
        <path d="M25 31h6m-6 9h6m-6 10h6m-6 10h6" stroke-width="3.2" stroke-linecap="round" stroke="#256681"/>
        <path d="M44 34h15m-15 8h11m-11 8h8m-8 8h7" stroke="#71a2bb" stroke-width="2.5" stroke-linecap="round"/>
      </g>
      <g transform="rotate(32 65 45)">
        <rect x="61" y="23" width="9" height="34" rx="1" fill="#f4893f"/>
        <path d="M61 24v31h4V24Z" fill="#ffc747"/>
        <path fill="#fff4b9" d="M61 56h9l-4.5 9Z"/>
        <rect x="61" y="19" width="9" height="7" rx="2.5" fill="#e7425a"/>
        <path fill="white" d="M61 25h9v4h-9Z"/>
      </g>
      <path d="m16 36 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#fff6ac"/>`],
    compass: ['#468dff','#4238a3','#455cca',`
      <path fill="#b7f9ff" d="m76 20 1.7 4.6 4.3 1.5-4.3 1.6L76 32l-1.8-4.3L70 26l4.2-1.4ZM17 37l1.8 5.5 5.2 1.4-5.2 1.7L17 51l-1.9-5-5.1-2 5.1-1.5Z"/>
      <circle cx="47" cy="22" r="6" fill="none" stroke="#ffcc5a" stroke-width="4"/>
      <circle cx="47" cy="51" r="27" fill="#bc6e38"/>
      <circle cx="47" cy="49" r="27" fill="#ffcc62"/>
      <circle cx="47" cy="49" r="23" fill="#fff6d2"/>
      <circle cx="47" cy="49" r="19" fill="#315aa5"/>
      <path stroke="#a8e6ff" stroke-width="2" stroke-linecap="round" d="M47 32v4m0 26v4M30 49h4m26 0h4"/>
      <path d="M53 55 33 63l8-20Z" fill="#86f3fd"/>
      <path d="M41 43 61 35l-8 20Z" fill="#ff674c"/>
      <path d="m41 43 20-8-14 14Z" fill="#ffb376"/>
      <path d="m33 63 14-14-6-6Z" fill="#fff"/>
      <circle cx="47" cy="49" r="4" fill="#ffe577"/>`],
    cup: ['#ffad93','#dd3e6b','#df4d6d',`
      <path fill="#b92b5c" d="M14 67q31-11 64 0l-9 20H22Z"/>
      <path fill="none" stroke="#ffe072" stroke-width="4.5" d="M35 31H20q1 17 19 17m21-17h14q0 17-19 17"/>
      <path fill="#ffb92f" d="M29 25h36q-1 23-14 29v6q0 4 7 5v5H36v-5q7-1 7-5v-6Q30 48 29 25Z"/>
      <path fill="#ffe477" d="M30 27h17v27Q33 52 30 27Z"/>
      <rect x="27" y="22" width="40" height="6" rx="3" fill="#fff2a2"/>
      <path d="m47 30 3 6 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z" fill="#fffbe4"/>
      <rect x="32" y="66" width="30" height="7" rx="2.5" fill="#733361"/>
      <rect x="38" y="67" width="18" height="4" rx="1" fill="#ffe786"/>
      <path fill="#fff6ce" d="m22 15 2 5 5 2-5 2-2 5-2-5-5-2 5-2Zm49 34 2.5 6 6.5 2-6.5 2.5L71 66l-2-6.5-6-2.5 6-2Z"/>`]
  };
  const check = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4.5 4.5L19 7" stroke="currentColor" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const lock = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/></svg>';

  function badge(card) {
    const [sky, base, edge, illustration] = designs[card.id];
    const id = 'awd-' + card.id;
    return `<div class="awd-medal" aria-hidden="true">
      <svg viewBox="0 0 94 94">
        <defs>
          <linearGradient id="${id}-sky" x1="0" y1="0" x2=".3" y2="1">
            <stop stop-color="${sky}"/><stop offset="1" stop-color="${base}"/>
          </linearGradient>
          <clipPath id="${id}-face"><circle cx="47" cy="47" r="38"/></clipPath>
        </defs>
        <circle cx="47" cy="47" r="45" fill="${edge}" opacity=".15"/>
        <circle cx="47" cy="47" r="41" fill="white" stroke="${card.done ? '#ffbd38' : edge}" stroke-width="2.6"/>
        <g clip-path="url(#${id}-face)">
          <circle cx="47" cy="47" r="38" fill="url(#${id}-sky)"/>${illustration}
        </g>
      </svg>
      <span>${card.done ? check : lock}</span>
    </div>`;
  }

  function medal(card) {
    const target = card.id === 'sail' ? t('1 жазба', '1 запись', '1 entry') : I18n.days(card.target);
    return `<li class="card awd-card${card.done ? ' awd-earned' : ''}">
      <div class="awd-prize">
        ${badge(card)}
        <span class="awd-points">${t('+5 ұпай', '+5 баллов', '+5 points')}</span>
      </div>
      <div class="awd-copy">
        <h3>${card.title}</h3>
        <p>${card.hint}</p>
        <div class="awd-progress">
          <span aria-hidden="true"><i style="width:${100 * card.count / card.target}%"></i></span>
          ${card.done ? t('Алынды', 'Получено', 'Earned') : card.count + ' / ' + target}
        </div>
      </div>
    </li>`;
  }

  function render(root, { state, today, openDay, openRewards }) {
    const { cards, percents, totals } = measure(state, today);
    const days = Array.from({ length: 7 }, (_, i) => shiftDay(today, i-6));
    const dayButton = key => {
      const date = fromKey(key);
      const progress = percents.get(key) || 0;
      const month = I18n.months[date.getMonth()];
      const day = I18n.lang === 'en' ? month + ' ' + date.getDate() : date.getDate() + ' ' + month;
      const label = day + ', ' + progress + '%. ' + t('Күнделікте ашу', 'Открыть в дневнике', 'Open in diary');
      return `<button type="button" class="awd-day${progress === 100 ? ' awd-met' : ''}"
        data-date="${key}" title="${label}" aria-label="${label}" ${key === today ? 'aria-current="date"' : ''}>
        <span>${I18n.shortDays[date.getDay()]}</span>
        <span class="awd-date" style="--awd-pct:${progress}%"><span>${progress === 100 ? check : date.getDate()}</span></span>
      </button>`;
    };
    root.innerHTML = `<div class="awd-head">
      <h1>${t('Жетістіктер', 'Достижения', 'Achievements')}</h1>
      <div class="awd-total">${t('Алынған белгілер', 'Получено значков', 'Badges earned')} <strong>${totals.earned} / ${totals.total}</strong></div>
      <button type="button" class="awd-shop">
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M12 8v13M12 8c0-2-1.9-5-4.2-5a2.5 2.5 0 1 0 0 5H12Zm0 0c0-2 1.9-5 4.2-5a2.5 2.5 0 1 1 0 5H12Z"/>
          <rect x="2.5" y="8" width="19" height="4.5" rx="1.3"/>
        </svg>
        ${t('Сыйлықтар', 'Подарки', 'Rewards')}
      </button>
    </div>
    <section class="awd-streak" aria-label="${t('Күндік мақсат', 'Цель на день', 'Daily goal')}">
      <div class="awd-stat">
        <svg viewBox="0 0 56 64" aria-hidden="true">
          <path fill="#ff9450" d="M28 2c12 16 2 19 13 25 3-4 3-8 2-11 14 16 10 26 7 33-10 19-40 16-45-4-3-12 3-21 11-28-3 9 1 13 4 14 8-10 0-17 8-29Z"/>
          <path fill="#ffd564" d="M13 46c-1-6 1-10 4-13 2 5 4 6 6 5 7-6 6-11 6-17 7 8 4 16 10 19 3-3 3-5 3-7 11 27-26 35-29 13Z"/>
          <path fill="#fff4b4" d="M27 57c-8-1-9-10 2-19 1 7 7 7 6 13a7 7 0 0 1-8 6Z"/>
        </svg>
        <div><strong>${I18n.days(totals.streak)} ${t('қатарынан', 'подряд', 'in a row')}</strong>
          <p>${t('Жеке рекорд', 'Личный рекорд', 'Personal best')} <b>${I18n.days(totals.best)}</b></p></div>
      </div>
      <div class="awd-week">
        <h2>${t('Соңғы 7 күндегі мақсаттың орындалуы', 'Выполнение цели за 7 дней', 'Goal progress over the last 7 days')}</h2>
        <div class="awd-days">${days.map(dayButton).join('')}</div>
      </div>
    </section>
    <ul class="awd-collection" aria-label="${t('Белгілер', 'Значки', 'Badges')}">${cards.map(medal).join('')}</ul>`;
    root.querySelector('.awd-shop').addEventListener('click', () => openRewards());
    root.querySelectorAll('.awd-day').forEach(button =>
      button.addEventListener('click', () => openDay(button.dataset.date)));
  }

  return { render, summary };
})();

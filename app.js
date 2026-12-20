'use strict';

(() => {
  const { dateKey, fromKey, shiftDay, pad, dayInfo, emptyState, decode, goalFor, parseMl } = WaterModel;
  const $ = selector => document.querySelector(selector);
  const $$ = selector => Array.from(document.querySelectorAll(selector));
  // Keep the original storage key so existing diaries stay available after the rebrand.
  const key = 'tamshy:diary:v1';
  const { t, text } = I18n;
  I18n.apply();
  const number = value => String(value).replace(/\B(?=(\d{3})+(?!\d))/g, I18n.lang === 'en' ? ',' : '\u00a0');
  const ml = value => number(value) + '\u00a0' + I18n.unit;
  const dateLabel = (key, weekday = true) => {
    const date = fromKey(key);
    const {weekdays,months} = I18n;
    const day = date.getDate(), month = months[date.getMonth()];
    return (weekday ? weekdays[date.getDay()] + ', ' : '') +
      (I18n.lang === 'en' ? month + ' ' + day : day + ' ' + month);
  };
  const icon = name => '<svg class="icon" aria-hidden="true"><use href="#' + name + '"/></svg>';

  let today = dateKey(new Date());
  let editing = null;
  let lastCredit = 0;
  let selected = today;
  let mode;
  let undoAction = null;
  let toastTimer;
  let inMemory = false;
  let state = load();
  let tipIndex = fromKey(today).getDay();

  function load() {
    try {
      return decode(localStorage.getItem(key));
    } catch {
      inMemory = true;
      $('#warning').hidden = false;
      return emptyState();
    }
  }

  // Re-read before writing in case another tab logged water.
  function change(update) {
    checkDay();
    if (!inMemory) {
      const current = load();
      if (!inMemory) state = current;
    }
    update(state);
    if (!inMemory) {
      try {
        localStorage.setItem(key, JSON.stringify(state));
      } catch {
        inMemory = true;
        $('#warning').hidden = false;
      }
    }
    render();
  }

  function dismiss() {
    clearTimeout(toastTimer);
    $('#toast').hidden = true;
    undoAction = null;
  }

  function notify(message, reverse) {
    dismiss();
    $('#toast span').textContent = message;
    $('#undo').hidden = !reverse;
    undoAction = reverse;
    $('#toast').hidden = false;
    toastTimer = setTimeout(dismiss, reverse ? 6000 : 2700);
  }

  function removeEntry(id) {
    const entry = state.entries.find(e => e.id === id);
    if (!entry) return;
    change(s => { s.entries = s.entries.filter(e => e.id !== id); });
    notify(t('Жазба өшірілді','Запись удалена','Entry deleted'), () => change(s => {
      if (!s.entries.some(e => e.id === id)) s.entries.push(entry);
    }));
  }


  const currentTime = () => {
    const now = new Date();
    return pad(now.getHours()) + ':' + pad(now.getMinutes());
  };

  function celebrate() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !document.body.animate) return;
    const holder = $('.festive');
    const colors = ['#26f0c8','#ffc859','#1fc1ff','#fb8b56','#87a9ff'];
    holder.replaceChildren();
    for (let i = 0; i < 45; i++) {
      const bit = document.createElement('i');
      bit.style.background = colors[i % colors.length];
      const x = Math.random() * 100;
      holder.append(bit);
      const motion = bit.animate([
        {transform:'translate(' + x + 'vw,-20px) rotate(0)'},
        {transform:'translate(' + (x+15*Math.random()-7) + 'vw,80vh) rotate(460deg)', opacity:0}
      ],{delay:Math.random()*360, duration:1200+Math.random()*950,fill:'backwards',easing:'ease-in'});
      motion.onfinish = () => bit.remove();
    }
  }

  function saveEntry(amount, day = selected, time = currentTime(), old = null) {
    const id = old ? old.id : Date.now() + '-' + Math.random().toString(36).slice(2,10);
    const record = { id, day, time, ml: amount };
    const before = dayInfo(state,day);
    selected = day;
    change(s => {
      const i = s.entries.findIndex(e => e.id === id);
      if (i < 0) s.entries.push(record);
      else s.entries[i] = record;
    });
    const hit = before.remaining > 0 && !dayInfo(state,day).remaining;
    if (hit) celebrate();
    let message = old ? t('Жазба түзетілді','Запись изменена','Entry updated') :
      t(ml(amount)+' қосылды','Добавлено '+ml(amount),ml(amount)+' added');
    if (hit) message = t('Күндік мақсат орындалды!','Цель достигнута!','Daily goal reached!');
    if (lastCredit) message += ' · +' + I18n.points(lastCredit);
    notify(message, () => change(s => {
      s.entries = s.entries.filter(e => e.id !== id);
      if (old) s.entries.push(old);
    }));
    const row = $$('#todayLog li').find(el => el.dataset.id === id);
    if (row) $('#todayLog').scrollTop = row.getBoundingClientRect().top - $('#todayLog').getBoundingClientRect().top + $('#todayLog').scrollTop;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches && $('#total').animate) {
      $('#total').animate([{transform:'translateY(4px)',color:'#7bfff0'}, {transform:'translateY(0)',color:'#fff'}], { duration:460, easing:'ease-out' });
    }
  }

  function renderWeek() {
    const end = selected < shiftDay(today,-6) ? selected : today;
    const fragment = document.createDocumentFragment();
    for(let i=-6; i<=0; i++) {
      const key = shiftDay(end,i);
      const dt = fromKey(key);
      const {percent,total} = dayInfo(state,key);
      const button = document.createElement('button');
      const caption = key === today ? text('today') : I18n.weekdays[dt.getDay()];
      button.dataset.day = key;
      button.setAttribute('aria-label',dateLabel(key) + ', ' + ml(total) + ', ' + percent + '%');
      button.setAttribute('aria-pressed',key === selected);
      button.title = dateLabel(key) + ' · ' + ml(total) + ' · ' + percent + '%';
      button.classList.toggle('met',percent===100);
      button.style.setProperty('--pct',percent+'%');
      button.innerHTML = '<b>'+dt.getDate()+'</b><span aria-hidden="true" data-short="'+I18n.shortDays[dt.getDay()]+'">'+caption+'</span>';
      button.addEventListener('click',() => openDay(key,true));
      fragment.append(button);
    }
    const focused = document.activeElement?.dataset.day;
    $('#week').replaceChildren(fragment);
    if(focused) $$('#week button').find(btn=>btn.dataset.day===focused)?.focus({preventScroll:true});
  }

  function renderList(container, entries) {
    container.replaceChildren();
    if (!entries.length) {
      const empty = document.createElement('div');
      empty.className = 'empty';
      empty.innerHTML = '<svg viewBox="0 0 96 74" aria-hidden="true">' +
        '<ellipse cx="48" cy="59" rx="36" ry="8" fill="#f3f9ff" stroke="#d6eaff" stroke-width="1.6"/>' +
        '<ellipse cx="48" cy="58" rx="23" ry="4.5" fill="#e2f0ff" stroke="#c4e1ff" stroke-width="1.6"/>' +
        '<path d="M48 6C45 13 31 26 31 36a17 17 0 1 0 34 0C65 26 51 13 48 6Z" fill="#ecf7ff" stroke="#94c9fb" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path d="M38 36a10 10 0 0 0 8 10" fill="none" stroke="#afd7fe" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M19 22v8m-4-4h8m52 10v6m-3-3h6" fill="none" stroke="#b3d8ff" stroke-width="2.5" stroke-linecap="round"/>' +
        '<circle cx="70" cy="17" r="3" fill="#d6eaff"/><circle cx="23" cy="45" r="2.5" fill="#d6eaff"/></svg>' +
        (selected === today ? t('Әзірге жазба жоқ','Пока нет записей','No entries yet') : t('Бұл күні жазба жоқ','В этот день записей нет','No entries for this day'));
      container.append(empty);
      return;
    }
    const list = document.createElement('ul');
    for (const entry of entries) {
      const row = document.createElement('li');
      row.className = 'record';
      row.dataset.id = entry.id;
      row.innerHTML = '<span class="dropBadge">' + icon('droplet') + '</span><strong></strong><time></time>' +
        '<button type="button" class="round modify" title="'+text('edit')+'">' + icon('pencil') + '</button>' +
        '<button type="button" class="round remove" title="'+text('remove')+'">' + icon('delete') + '</button>';
      row.querySelector('strong').textContent = ml(entry.ml);
      const time = row.querySelector('time');
      time.dateTime = entry.day + 'T' + entry.time;
      time.textContent = entry.time;
      const modify = row.querySelector('.modify');
      modify.setAttribute('aria-label',text('edit')+' · '+entry.time+' · '+ml(entry.ml));
      modify.addEventListener('click',() => showForm('edit',entry));
      const remove = row.querySelector('.remove');
      remove.setAttribute('aria-label', text('remove')+' · '+entry.time+' · '+ml(entry.ml));
      remove.addEventListener('click', () => removeEntry(entry.id));
      list.append(row);
    }
    container.append(list);
  }

  function renderToday() {
    const {goal, total, remaining, entries, percent} = dayInfo(state, selected);
    $('#todayDate').textContent = dateLabel(selected) + (selected.slice(0,4) !== today.slice(0,4) ? ' ' + selected.slice(0,4) : '');
    $('#todayDate').dateTime = selected;
    $('#diaryDate').value = selected;
    $('#diaryDate').max = today;
    $('#editGoal').hidden = selected !== today;
    $('#goToday').hidden = selected === today;
    $('#logTitle').textContent = selected === today ? text('log') : dateLabel(selected,false);
    $('#boat').style.left = Math.min(100,total*100/goal)+'%';
    $('#total').textContent = number(total);
    $('.summary h1').classList.toggle('long', total >= 1000);
    $('.summary h1').classList.toggle('wide', total >= 10000);
    $('#goal').textContent = ml(goal);
    $('#percent').textContent = percent + '%';
    $('.track').setAttribute('aria-valuenow', percent);
    $('#fill').style.width = Math.min(100, total * 100 / goal) + '%';
    $('.hero').classList.toggle('completed', !remaining);
    $('.remaining use').setAttribute('href', remaining ? '#target' : '#done');
    const left = '<b>' + ml(remaining) + '</b>';
    $('#remaining').innerHTML = remaining ?
      t('Мақсатқа дейін '+left+' қалды','До цели осталось '+left,left+' left to reach your goal') :
      t('Күндік мақсатыңызға жеттіңіз!','Вы достигли цели на день!','You reached your daily goal!');
    $$('[data-dose]').forEach((button, i) => {
      button.querySelector('span').textContent = '+' + number(state.amounts[i]) + ' ' + I18n.unit;
      button.setAttribute('aria-label', text('addWater') + ' · ' + ml(state.amounts[i]));
      button.classList.toggle('big-dose', state.amounts[i] >= 1000);
    });
    $('#tipText').textContent = I18n.tip(tipIndex);
    $('#count').hidden = !entries.length;
    $('#count').textContent = entries.length;
    renderList($('#todayLog'), entries);
  }


  function openDay(day, stay = false) {
    selected = day;
    if (location.hash !== '#today') history.pushState(null,'','#today');
    dismiss();
    render();
    if (!stay) window.scrollTo(0,0);
  }

  function render() {
    const hash = location.hash.slice(1);
    const page = ['stats','awards','game'].includes(hash) ? hash : 'today';
    for (const [name,link] of [['today','home'],['stats','stats'],['awards','awards'],['game','game']]) {
      $('#'+name+'View').hidden = name !== page;
      if (name === page) $('#'+link+'Link').setAttribute('aria-current','page');
      else $('#'+link+'Link').removeAttribute('aria-current');
    }
    const {earnedIds} = AquaAwards.summary(state,today);
    lastCredit = AquaRewards.credit(earnedIds);
    const openRewards = AquaRewards.open;
    if (page === 'stats') AquaInsights.render($('#statsView'),{state,today,openDay});
    if (page === 'awards') AquaAwards.render($('#awardsView'),{state,today,openDay,openRewards});
    if (page === 'game') AquaGame.render($('#gameView'),{
      progress:AquaRewards.progress, complete:AquaRewards.complete, openRewards
    });
    if (page === 'today') {
      renderToday();
      renderWeek();
    } else {
      $('#week').replaceChildren();
    }
    AquaReminder.refresh();
  }

  function showForm(kind, entry = null) {
    checkDay();
    dismiss();
    mode = kind;
    editing = entry;
    const log = mode === 'custom' || mode === 'edit';
    $('#dialogTitle').textContent = text(kind === 'custom' ? 'newEntry' : kind);
    $('#inputLabel').textContent = text(log ? 'volume' : 'goalAmount');
    $('#amount').value = log ? (entry?.ml ?? '') : goalFor(state, today);
    $('#amount').placeholder = log ? t('Мысалы, 300','Например, 300','For example, 300') : '2000';
    $('.when').hidden = !log;
    $('#entryDay').max = today;
    $('#entryDay').value = entry?.day || selected;
    $('#entryTime').value = entry?.time || currentTime();
    $('#presets').hidden = kind !== 'settings';
    $$('#presets input').forEach((input, i) => { input.value = state.amounts[i]; });
    $('#confirm').textContent = text(kind === 'custom' ? 'add' : 'save');
    clearError();
    $('#modal').showModal();
    $('#amount').focus();
    $('#amount').select();
  }

  function clearError() {
    $('#error').hidden = true;
    $$('#form input').forEach(input => input.removeAttribute('aria-invalid'));
  }

  function invalid(field,message) {
    $('#error').textContent = message;
    $('#error').hidden = false;
    field.setAttribute('aria-invalid','true');
    field.focus();
  }

  $('#form').addEventListener('input', clearError);
  $('#form').addEventListener('submit', event => {
    event.preventDefault();
    checkDay();
    const inputs = [$('#amount')];
    if (mode === 'settings') inputs.push(...$$('#presets input'));
    const values = inputs.map(input => parseMl(input.value));
    const bad = values.indexOf(null);
    if (bad !== -1) return invalid(inputs[bad], t('1 мен 9 999 аралығындағы бүтін санды енгізіңіз.','Введите целое число от 1 до 9 999.','Enter a whole number from 1 to 9,999.'));
    if (mode === 'custom' || mode === 'edit') {
      const day = $('#entryDay').value;
      const time = $('#entryTime').value;
      if (day.length !== 10 || day > today || !$('#entryDay').validity.valid) {
        return invalid($('#entryDay'),t('Бүгінгі немесе өткен күнді таңдаңыз.','Выберите сегодняшнюю или прошедшую дату.','Choose today or an earlier date.'));
      }
      if (!/^\d{2}:\d{2}$/.test(time) || (day === today && time > currentTime())) {
        return invalid($('#entryTime'),t('Су ішкен уақытты көрсетіңіз. Болашақ уақытты таңдауға болмайды.','Укажите время, когда вы пили воду. Нельзя выбрать будущее время.','Enter the time you drank the water. It cannot be in the future.'));
      }
      $('#modal').close();
      return saveEntry(values[0],day,time,editing);
    }
    $('#modal').close();
    const before = dayInfo(state,today);
    change(s => {
      if (values[0] !== goalFor(s, today)) s.goals[today] = values[0];
      if (mode === 'settings') s.amounts = values.slice(1);
    });
    if (before.remaining && before.total>=values[0]) celebrate();
    const result = mode === 'settings' ? t('Баптаулар сақталды','Настройки сохранены','Settings saved') :
      t('Күндік мақсат жаңартылды','Цель обновлена','Daily goal updated');
    notify(result + (lastCredit ? ' · +' + I18n.points(lastCredit) : ''));
  });

  function checkDay() {
    const localDay = dateKey(new Date());
    if (localDay === today) return;
    if (selected === today || selected > localDay) selected = localDay;
    today = localDay;
    tipIndex = fromKey(today).getDay();
    render();
  }

  // Theme preferences do not affect diary entries.
  const themeKey = 'aidyn:panorama';
  function chooseScene(theme) {
    const name = AquaRewards.canUseScene(theme) ? theme : 'day';
    $('.hero').dataset.scene = name;
    $$('#scenes button').forEach((btn,i) => {
      const on = btn.dataset.theme === name;
      btn.setAttribute('aria-pressed',on);
      $$('.backdrop')[i].classList.toggle('chosen',on);
    });
  }
  function setScene(name) {
    if (!AquaRewards.canUseScene(name)) return;
    chooseScene(name);
    try { localStorage.setItem(themeKey,name); }
    catch { notify(t('Көрініс осы бет жабылғанға дейін сақталады','Пейзаж сохранится только до закрытия страницы','The scene lasts until you close the page')); }
  }
  AquaRewards.init({setScene,openDiary:()=>openDay(today)});
  try { chooseScene(localStorage.getItem(themeKey)); } catch { chooseScene('day'); }
  $$('#scenes button').forEach((btn,i) => {
    btn.querySelector('img').src = $$('.backdrop')[i].src;
    btn.addEventListener('click', () => {
      setScene(btn.dataset.theme);
      $('#sceneDialog').close();
    });
  });
  $('#changeScene').addEventListener('click', () => $('#sceneDialog').showModal());
  $$('.close').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
  $$('dialog').forEach(dialog => dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const {left,right,top,bottom} = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
  }));
  $('#diaryDate').addEventListener('change', event => {
    const picker = event.target;
    if(picker.value.length === 10 && picker.value <= today && picker.validity.valid) openDay(picker.value,true);
    else picker.value = selected;
  });
  $('#goToday').addEventListener('click', () => openDay(today,true));
  $('#editGoal').addEventListener('click', () => showForm('goal'));
  $('#settings').addEventListener('click', () => showForm('settings'));
  $('#custom').addEventListener('click', () => showForm('custom'));
  $$('[data-dose]').forEach((button,i) => button.addEventListener('click', () => {
    checkDay();
    if (selected === today) saveEntry(state.amounts[i]);
    else {
      showForm('custom');
      $('#amount').value = state.amounts[i];
      $('#entryTime').focus();
    }
  }));
  $('#undo').addEventListener('click', () => {
    if (undoAction) undoAction();
    dismiss();
  });
  $('#nextTip').addEventListener('click', () => {
    tipIndex = (tipIndex + 1) % I18n.tipCount;
    $('#tipText').textContent = I18n.tip(tipIndex);
  });
  function changePage() {
    dismiss();
    $$('dialog[open]').forEach(dialog=>dialog.close());
    if (!location.hash || location.hash === '#today') selected = today;
    render();
    window.scrollTo(0,0);
  }
  $$('#homeLink,.brand').forEach(link => link.addEventListener('click',event => {
    if (event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    openDay(today);
  }));
  $('#language').addEventListener('change',event => {
    dismiss();
    I18n.apply(event.target.value);
    AquaReminder.translate();
    render();
  });
  window.addEventListener('hashchange',changePage);
  window.addEventListener('storage', event => {
    if ((event.key === key || event.key === null) && !inMemory) {
      state = load();
      dismiss();
      render();
    }
    if (event.key === themeKey || !event.key) chooseScene(event.newValue);
  });
  window.addEventListener('pageshow', checkDay);
  document.addEventListener('visibilitychange', checkDay);
  setInterval(checkDay, 15000);
  AquaReminder.init($('#reminder'), {
    add: amount => saveEntry(amount,today),
    getAmount: () => state.amounts[1],
    goalReached: () => !dayInfo(state,dateKey(new Date())).remaining,
    openToday: () => openDay(today)
  });
  render();
})();

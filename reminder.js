'use strict';

// Reminders run inside the diary. No permission or background service needed.
const AquaReminder = (() => {
  // Keep existing schedules after the AquaEco rename.
  const key = 'aidyn:reminder:v1';
  const minute = 60000;
  const defaults = { enabled:false, start:'09:00', end:'21:00', interval:60, due:0 };
  const intervals = [30, 60, 90, 120];
  const sameDay = (a,b) => a.toDateString() === b.toDateString();
  const clock = date => String(date.getHours()).padStart(2,'0') + ':' + String(date.getMinutes()).padStart(2,'0');
  const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;
  const valid = cfg => cfg && timePattern.test(cfg.start) && timePattern.test(cfg.end)
    && cfg.start < cfg.end && intervals.includes(cfg.interval);
  const minutes = time => Number(time.slice(0,2)) * 60 + Number(time.slice(3));
  let settings, api, bell, panel, prompt, timer, localOnly = false;
  const field = id => panel.querySelector('#rem-' + id);
  const cross = '<svg viewBox="0 0 24 24" class="icon" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6"/></svg>';
  const bellIcon = '<svg viewBox="0 0 24 24" class="icon" aria-hidden="true"><path d="M12 2V4M5 10a7 7 0 0 1 14 0c0 5 2 5 2 7H3c0-2 2-2 2-7Zm4 10a4 4 0 0 0 6 0"/></svg>';
  const messages = {
    title: ['Еске салғыш','Напоминания','Reminders'],
    active: ['Еске салғыш қосулы','Напоминания включены','Reminders on'],
    close: ['Жабу','Закрыть','Close'],
    enabled: ['Су ішуді еске салу','Напоминать о воде','Remind me to drink water'],
    note: ['Еске салғыш сайт ашық тұрғанда ғана жұмыс істейді.','Напоминания появляются только на открытой странице сайта.','Reminders appear here only while the site is open.'],
    interval: ['Уақыт аралығы','Интервал','Interval'],
    m30: ['30 мин','30 мин','30 min'],
    m60: ['1 сағ','1 ч','1 hr'],
    m90: ['1,5 сағ','1,5 ч','1.5 hrs'],
    m120: ['2 сағ','2 ч','2 hrs'],
    start: ['Басталуы','Начало','Start time'],
    end: ['Аяқталуы','Конец','End time'],
    off: ['Еске салғыш өшірулі.','Напоминания выключены.','Reminders are off.'],
    setTimes: ['Басталу және аяқталу уақытын көрсетіңіз.','Укажите время начала и окончания.','Set both the start and end times.'],
    laterEnd: ['Аяқталу уақыты басталу уақытынан кейін болуы керек.','Время окончания должно быть позже времени начала.','The end time must be later than the start time.'],
    goalMet: ['Бүгінгі мақсат орындалды.','Цель на сегодня достигнута.','You reached today’s goal.'],
    today: ['Келесі еске салу бүгін','Следующее напоминание сегодня в','Next reminder today at'],
    tomorrow: ['Келесі еске салу ертең','Следующее напоминание завтра в','Next reminder tomorrow at'],
    notice: ['Баптаулар осы бет жабылғанға дейін ғана сақталады.','Настройки сохранятся только до закрытия страницы.','These settings will be lost when you close this page.'],
    preview: ['Үлгісін көру','Показать пример','Preview reminder'],
    hide: ['Үлгіні жасыру','Скрыть пример','Hide preview'],
    headline: ['Су ішуге уақыт бөлейік','Пора попить воды','Time for a water break'],
    message: ['Су ішсеңіз, мөлшерін белгілеп қойыңыз.','Если вы выпили воду, запишите объём.','If you’ve had some water, log the amount.'],
    cancel: ['Бас тарту','Отмена','Cancel'],
    save: ['Сақтау','Сохранить','Save'],
    alert: ['Су ішуді еске салу','Напоминание о воде','Water reminder'],
    dismiss: ['Еске салуды жабу','Закрыть напоминание','Dismiss reminder'],
    later: ['10 минуттан соң','Через 10 мин','In 10 min']
  };
  const text = id => I18n.t(...messages[id]);

  // Only update labels. The inputs, event handlers and running schedule stay intact.
  function translate() {
    if (!panel) return;
    for (const element of [panel, prompt]) {
      element.lang = I18n.lang;
      element.querySelectorAll('[data-rem-text]').forEach(label => {
        label.textContent = text(label.dataset.remText);
      });
      element.querySelectorAll('[data-rem-label]').forEach(button => {
        button.setAttribute('aria-label',text(button.dataset.remLabel));
      });
    }
    prompt.setAttribute('aria-label',text('alert'));
    field('test').textContent = text(field('sample').hidden ? 'preview' : 'hide');
    if (panel.open) showNext();
    refresh();
  }

  // Anchor reminders at local wall-clock times instead of accumulating timer drift.
  function nextSlot(cfg, now, skipToday = false) {
    const start = minutes(cfg.start);
    const end = minutes(cfg.end);
    const date = new Date(now);
    if (!skipToday) {
      for (let t = start; t <= end; t += cfg.interval) {
        date.setHours(0,t,0,0);
        if (date > now && clock(date) <= cfg.end) return date.getTime();
      }
    }
    date.setDate(now.getDate() + 1);
    date.setHours(0,start,0,0);
    return date.getTime();
  }

  function read() {
    try {
      const cfg = JSON.parse(localStorage.getItem(key));
      if (valid(cfg) && typeof cfg.enabled === 'boolean') {
        if (!Number.isSafeInteger(cfg.due) || cfg.due < 0 || cfg.due > Date.now() + 3*86400000) cfg.due = 0;
        return cfg;
      }
    } catch { localOnly = true; }
    return {...defaults};
  }

  function save() {
    try { localStorage.setItem(key, JSON.stringify(settings)); }
    catch { localOnly = true; }
  }

  function amountText() {
    const amount = api.getAmount().toLocaleString(I18n.lang) + '\u00a0' + I18n.unit;
    return I18n.t(amount + ' қосу','Добавить ' + amount,'Log ' + amount);
  }

  function scheduleNext(snooze) {
    const now = new Date();
    const later = new Date(now.getTime() + 10 * minute);
    const allowed = sameDay(later,now) && clock(later) <= settings.end;
    settings.due = snooze && allowed ? later.getTime() : nextSlot(settings,now);
    prompt.hidden = true;
    save();
  }

  function refresh() {
    if (!bell) return;
    window.clearTimeout(timer);
    bell.classList.toggle('rem-enabled',settings.enabled);
    bell.title = text(settings.enabled ? 'active' : 'title');
    bell.setAttribute('aria-label',text('title'));
    if (!settings.enabled) {
      prompt.hidden = true;
      return;
    }
    const now = new Date();
    const due = new Date(settings.due);
    const met = api.goalReached();
    const inWindow = clock(now) >= settings.start && clock(now) <= settings.end;
    const expired = !sameDay(due,now) || !inWindow || now - due >= settings.interval * minute;
    // Keep the next slot when the goal is met, so a corrected log or a higher
    // daily goal can re-enable reminders before the day ends.
    if (!settings.due || (due <= now && (expired || met))) {
      settings.due = nextSlot(settings,now);
      save();
    }
    const blocked = document.hidden || document.querySelector('dialog[open]');
    prompt.hidden = Boolean(blocked || met || settings.due > now.getTime());
    if (!prompt.hidden) {
      const later = new Date(now.getTime() + 10 * minute);
      prompt.querySelector('.rem-later').hidden = !sameDay(later,now) || clock(later) > settings.end;
      prompt.querySelector('.rem-log').textContent = amountText();
    }
    const delay = settings.due - now.getTime();
    timer = window.setTimeout(refresh, delay > 0 ? Math.min(delay + 10, minute) : 5000);
  }

  function readForm() {
    return {
      enabled:field('enabled').checked,
      start:field('start').value, end:field('end').value,
      interval:Number(panel.querySelector('input[name="rem-period"]:checked').value)
    };
  }

  function showNext() {
    const cfg = readForm();
    field('options').disabled = !cfg.enabled;
    const status = field('status');
    const invalid = cfg.enabled && !valid(cfg);
    status.classList.toggle('rem-error',invalid);
    field('start').setAttribute('aria-invalid',String(invalid && !cfg.start));
    field('end').setAttribute('aria-invalid',String(invalid && (!cfg.end || !!cfg.start)));
    if (!cfg.enabled) status.textContent = text('off');
    else if (invalid) status.textContent = text(!cfg.start || !cfg.end ? 'setTimes' : 'laterEnd');
    else {
      const now = new Date();
      const met = api.goalReached();
      const next = new Date(nextSlot(cfg,now,met));
      const time = next.toLocaleTimeString(I18n.lang,{hour:'2-digit',minute:'2-digit'});
      status.textContent = (met ? text('goalMet') + ' ' : '') +
        text(sameDay(now,next) ? 'today' : 'tomorrow') + ' ' + time;
    }
  }

  function open() {
    if (!panel || panel.open) return;
    field('enabled').checked = settings.enabled;
    field('start').value = settings.start;
    field('end').value = settings.end;
    panel.querySelector('input[value="' + settings.interval + '"]').checked = true;
    field('notice').hidden = !localOnly;
    field('sample').hidden = true;
    field('test').setAttribute('aria-expanded','false');
    field('test').textContent = text('preview');
    showNext();
    prompt.hidden = true;
    panel.showModal();
  }

  function submit(event) {
    event.preventDefault();
    const cfg = readForm();
    if (cfg.enabled && !valid(cfg)) {
      showNext();
      field(cfg.start ? 'end' : 'start').focus();
      return;
    }
    settings = cfg.enabled
      ? {...cfg,due:nextSlot(cfg,new Date())}
      : {...settings,enabled:false,due:0};
    save();
    panel.close();
    refresh();
  }

  function init(bellButton, callbacks) {
    if (bell) return;
    bell = bellButton;
    api = callbacks;
    settings = read();
    bell.classList.add('rem-trigger');
    bell.setAttribute('aria-haspopup','dialog');
    bell.addEventListener('click',open);
    panel = document.createElement('dialog');
    panel.className = 'rem-panel';
    panel.setAttribute('aria-labelledby','rem-title');
    panel.innerHTML = `
      <form novalidate>
        <div class="sectionHead">
          <h2 id="rem-title">${bellIcon}<span data-rem-text="title"></span></h2>
          <button type="button" class="round rem-dismiss" data-rem-label="close">${cross}</button>
        </div>
        <label class="rem-toggle">
          <span data-rem-text="enabled"></span>
          <input id="rem-enabled" role="switch" type="checkbox">
        </label>
        <p class="rem-note" data-rem-text="note"></p>
        <fieldset id="rem-options">
          <legend data-rem-text="interval"></legend>
          <div class="rem-periods">
            ${intervals.map(value => '<label><input type="radio" name="rem-period" value="' + value +
              '"><span data-rem-text="m' + value + '"></span></label>').join('')}
          </div>
          <div class="rem-hours">
            <label><span data-rem-text="start"></span><input type="time" id="rem-start" required aria-describedby="rem-status"></label>
            <label><span data-rem-text="end"></span><input type="time" id="rem-end" required aria-describedby="rem-status"></label>
          </div>
        </fieldset>
        <p id="rem-status" role="status"></p>
        <p id="rem-notice" hidden data-rem-text="notice"></p>
        <button type="button" id="rem-test" aria-controls="rem-sample" aria-expanded="false"></button>
        <div id="rem-sample" hidden>
          ${bellIcon}
          <div><strong data-rem-text="headline"></strong><p data-rem-text="message"></p></div>
        </div>
        <div class="actions">
          <button type="button" class="secondary rem-dismiss" data-rem-text="cancel"></button>
          <button type="submit" class="primary" data-rem-text="save"></button>
        </div>
      </form>`;
    prompt = document.createElement('aside');
    prompt.className = 'rem-prompt';
    prompt.hidden = true;
    prompt.innerHTML = `
      <div class="rem-message" role="status">
        <span>${bellIcon}</span>
        <div><strong data-rem-text="headline"></strong><p data-rem-text="message"></p></div>
        <button type="button" class="round rem-hide" data-rem-label="dismiss">${cross}</button>
      </div>
      <div class="actions">
        <button type="button" class="secondary rem-later" data-rem-text="later"></button>
        <button type="button" class="primary rem-log"></button>
      </div>`;
    document.body.append(panel,prompt);
    panel.querySelectorAll('.rem-dismiss').forEach(btn => btn.addEventListener('click',()=>panel.close()));
    panel.addEventListener('close',refresh);
    panel.addEventListener('click',event => {
      if (event.target !== panel) return;
      const rect = panel.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) panel.close();
    });
    panel.addEventListener('input',showNext);
    panel.addEventListener('submit',submit);
    field('test').addEventListener('click',()=>{
      const preview = field('sample');
      preview.hidden = !preview.hidden;
      field('test').textContent = text(preview.hidden ? 'preview' : 'hide');
      field('test').setAttribute('aria-expanded',String(!preview.hidden));
      if (!preview.hidden) preview.scrollIntoView({block:'nearest'});
    });
    prompt.querySelector('.rem-later').addEventListener('click',()=>{ scheduleNext(true); refresh(); });
    prompt.querySelector('.rem-hide').addEventListener('click',()=>{ scheduleNext(false); refresh(); });
    prompt.querySelector('.rem-log').addEventListener('click',()=>{
      if (prompt.hidden || api.goalReached()) return refresh();
      const amount = api.getAmount();
      scheduleNext(false);
      api.openToday();
      api.add(amount);
      refresh();
    });
    document.addEventListener('visibilitychange',refresh);
    window.addEventListener('pageshow',refresh);
    window.addEventListener('storage',event => {
      if (event.key === key || event.key === null) {
        settings = read();
        refresh();
      }
    });
    translate();
  }
  return {init,open,refresh,translate};
})();

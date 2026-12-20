'use strict';

const I18n = (() => {
  const key = 'aquaeco:lang';
  const supported = ['kk','ru','en'];
  let lang = 'kk';
  try {
    const pref = localStorage.getItem(key);
    if (supported.includes(pref)) lang = pref;
  } catch { /* Language can still be changed for this session. */ }

  const t = (kk, ru, en) => lang === 'kk' ? kk : lang === 'ru' ? ru : en;
  function plural(n, one, few, many) {
    const last = n % 10;
    return n%100 >= 11 && n%100 <= 14 ? many : last === 1 ? one : last >= 2 && last <= 4 ? few : many;
  }
  const days = n => n + ' ' + t('күн', plural(n,'день','дня','дней'), n===1?'day':'days');
  const points = n => n + ' ' + t('ұпай', plural(n,'балл','балла','баллов'), n===1?'point':'points');
  const words = {
    title:['AquaEco — Су күнделігі','AquaEco — Дневник воды','AquaEco — Water Diary'],
    description:['Ішкен суыңызды белгілеп, күндік мақсатыңызды қадағалаңыз. Ойын ойнап, сыйлықтар ашыңыз.','Записывайте, сколько воды вы пьёте, следите за целью, играйте и открывайте подарки.','Log your water, track your goal, play Water Path and unlock rewards.'],
    home:['AquaEco. Басты бет','AquaEco. Главная','AquaEco home'],
    nav:['Негізгі мәзір','Главное меню','Main navigation'],
    today:['Бүгін','Сегодня','Today'],
    diary:['Күнделік','Дневник','Diary'],
    stats:['Статистика','Статистика','Statistics'],
    badges:['Жетістіктер','Достижения','Achievements'],
    statsShort:['Есеп','Отчёты','Stats'],
    badgesShort:['Белгілер','Награды','Badges'],
    game:['Ойын','Игра','Game'],
    gameName:['Су жолы','Путь воды','Water Path'],
    gameLine:['Өсімдікке су жеткізіп, ұпай жинаңыз.','Проведите воду к ростку и получите баллы.','Guide water to the sprout to earn points.'],
    play:['Ойнау','Играть','Play'],
    rewards:['Сыйлықтар','Подарки','Rewards'],
    rewardIntro:['Ұпайға сыйлық алып, күнделікті безендіріңіз.','Меняйте баллы на украшения для дневника.','Spend points to customize your diary.'],
    language:['Тілді таңдау','Выбрать язык','Choose language'],
    reminder:['Еске салғыш','Напоминания','Reminders'],
    settings:['Баптаулар','Настройки','Settings'],
    saveError:['Браузер жазбаларды сақтай алмады. Бетті жапқанда жаңа жазбалар жоғалуы мүмкін.','Не удалось сохранить данные в браузере. После закрытия страницы новые записи могут исчезнуть.','Your browser could not save the data. New entries may be lost when you close this page.'],
    summary:['Күндік су есебі','Вода за день','Daily water intake'],
    scenery:['Көрініс','Пейзаж','Scene'],
    sceneryTitle:['Көл көрінісін таңдау','Выбрать пейзаж','Choose a scene'],
    sceneHint:['Күндік мақсатқа жақындаған сайын желкенді қайық та арғы жағалауға жақындайды.','Чем ближе вы к цели, тем ближе лодка к другому берегу.','As you get closer to your daily goal, your boat moves closer to the far shore.'],
    day:['Күн сәулесі','Солнечный день','Sunlight'],
    dusk:['Күн батуы','Закат','Sunset'],
    night:['Түнгі шұғыла','Северное сияние','Northern lights'],
    sakura:['Шие гүлі','Цветущая сакура','Cherry blossom'],
    lagoon:['Көгілдір шығанақ','Голубая лагуна','Blue lagoon'],
    selectDate:['Күнді таңдау','Выбрать дату','Choose a date'],
    intake:['Ішкен су мөлшері','Выпито','Water consumed'],
    goal:['Күндік мақсат','Цель на день','Daily goal'],
    editGoal:['Күндік мақсатты өзгерту','Изменить цель','Edit daily goal'],
    progress:['Күндік мақсаттың орындалуы','Выполнение цели','Daily progress'],
    week:['Жеті күндік күнделік','Дневник за семь дней','Seven-day diary'],
    addWater:['Су қосу','Добавить воду','Add water'],
    custom:['Басқа','Свой объём','Custom'],
    log:['Бүгінгі жазбалар','Записи за сегодня','Today’s entries'],
    tip:['Күн кеңесі','Совет дня','Tip of the day'],
    next:['Келесі кеңес','Следующий совет','Next tip'],
    entryDate:['Күні','Дата','Date'],
    time:['Уақыты','Время','Time'],
    quick:['Жылдам қосу мөлшерлері (мл)','Быстрые порции (мл)','Quick add amounts (ml)'],
    small:['Шағын стақан, мл','Маленький стакан, мл','Small glass, ml'],
    large:['Үлкен стақан, мл','Большой стакан, мл','Large glass, ml'],
    bottle:['Бөтелке, мл','Бутылка, мл','Bottle, ml'],
    storage:['Жазбалар осы браузерде сақталады.','Записи хранятся в этом браузере.','Entries are stored in this browser.'],
    cancel:['Бас тарту','Отмена','Cancel'],
    close:['Жабу','Закрыть','Close'],
    save:['Сақтау','Сохранить','Save'],
    add:['Қосу','Добавить','Add'],
    undo:['Болдырмау','Отменить','Undo'],
    edit:['Жазбаны түзету','Изменить запись','Edit entry'],
    remove:['Жазбаны өшіру','Удалить запись','Delete entry'],
    newEntry:['Қанша су іштіңіз?','Сколько воды вы выпили?','How much did you drink?'],
    volume:['Су мөлшері (мл)','Объём воды (мл)','Amount of water (ml)'],
    goalAmount:['Күндік су мөлшері (мл)','Цель на день (мл)','Daily water goal (ml)'],
    ml:['мл','мл','ml']
  };
  const text = id => t(...words[id]);
  const tips = [
    ['Су ішуді ұмытпау үшін стақаныңызды көзге көрінетін жерге қойыңыз.','Оставьте стакан воды на виду, чтобы не забывать пить.','Keep a glass of water in sight as a reminder to drink.'],
    ['Үйден шығарда су құйылған бөтелкеңізді ала шығыңыз.','Выходя из дома, берите с собой бутылку воды.','Take a bottle of water with you when you leave home.'],
    ['Стақаныңызға қанша су сыятынын өлшеп, сол мөлшерді баптауларда сақтаңыз.','Измерьте объём любимого стакана и сохраните его в настройках.','Measure how much your favorite glass holds and save it in settings.'],
    ['Су ішкен бойда мөлшерін белгілеп қойыңыз. Сонда кешке бәрін еске түсірудің қажеті болмайды.','Отмечайте воду сразу после того, как выпили её. Тогда вечером не придётся всё вспоминать.','Log each drink as you go so you don’t have to remember them all tonight.'],
    ['Бөтелкеңізді кешке толтырып қойсаңыз, таңертең суыңыз дайын тұрады.','Наполните бутылку вечером, чтобы утром вода уже была под рукой.','Fill your bottle in the evening so it’s ready in the morning.'],
    ['Жұмыс үстеліңізге су құйылған құмыра қойыңыз. Стақанды толтыру оңай болады.','Поставьте кувшин с водой на рабочий стол, чтобы было удобно наполнять стакан.','Keep a pitcher on your desk so it’s easy to refill your glass.'],
    ['Дастарқан жайғанда стақанға су құйып қойыңыз. Сонда ас үстінде су ішуді ұмытпайсыз.','Накрывая на стол, поставьте рядом с тарелкой стакан воды.','When you set the table, put a glass of water next to your plate.']
  ];

  function apply(value) {
    if (supported.includes(value)) {
      lang = value;
      try { localStorage.setItem(key,lang); } catch {}
    }
    document.documentElement.lang = lang;
    document.title = text('title');
    document.querySelector('meta[name="description"]').content = text('description');
    document.querySelectorAll('[data-t]').forEach(el => el.textContent = text(el.dataset.t));
    document.querySelectorAll('[data-label]').forEach(el => el.setAttribute('aria-label',text(el.dataset.label)));
    document.querySelectorAll('[data-title]').forEach(el => el.title = text(el.dataset.title));
    document.querySelector('#language').value = lang;
    document.querySelector('#langCode').textContent = t('ҚАЗ','РУС','EN');
  }
  return {
    t, text, apply, days, points, tip: i => t(...tips[i]), tipCount:tips.length,
    get lang(){return lang;},
    get unit(){return text('ml');},
    get weekdays(){return t('Жексенбі Дүйсенбі Сейсенбі Сәрсенбі Бейсенбі Жұма Сенбі','Воскресенье Понедельник Вторник Среда Четверг Пятница Суббота','Sunday Monday Tuesday Wednesday Thursday Friday Saturday').split(' ');},
    get shortDays(){return t('Жс Дс Сс Ср Бс Жм Сб','Вс Пн Вт Ср Чт Пт Сб','Sun Mon Tue Wed Thu Fri Sat').split(' ');},
    get months(){return t('қаңтар ақпан наурыз сәуір мамыр маусым шілде тамыз қыркүйек қазан қараша желтоқсан','января февраля марта апреля мая июня июля августа сентября октября ноября декабря','January February March April May June July August September October November December').split(' ');}
  };
})();

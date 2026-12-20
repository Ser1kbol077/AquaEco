'use strict';

// Each badge and level is credited once. Water volume itself never buys points.
const AquaRewards = (() => {
  const { t, text, points } = I18n;
  const $ = selector => document.querySelector(selector);
  const key = 'aquaeco:collection:1';
  const badgeIds = ['sail','beacon','peaks','book','compass','cup'];
  const items = [
    {id:'classic',cost:0,sprite:'sailBoat',name:()=>t('Классика','Классика','Classic sail')},
    {id:'mint',cost:5,sprite:'sailBoat',name:()=>t('Жасыл желкен','Мятный парус','Mint sail')},
    {id:'paper',cost:20,sprite:'origamiBoat',name:()=>t('Қағаз қайық','Оригами','Paper boat')},
    {id:'swan',cost:25,sprite:'swanBoat',name:()=>t('Ақ аққу','Белый лебедь','White swan')},
    {id:'sakura',cost:40,name:()=>text('sakura')},
    {id:'lagoon',cost:50,name:()=>text('lagoon')}
  ];
  const blank = () => ({badges:[],levels:[],gifts:[],boat:'classic'});
  let bag = blank();
  let memoryOnly = false;
  let actions;

  const balance = () => bag.badges.length * 5 + bag.levels.length * 20 -
    items.reduce((spent,item) => spent + (bag.gifts.includes(item.id) ? item.cost : 0),0);
  const owned = id => id === 'classic' || bag.gifts.includes(id);
  const canUseScene = id => ['day','dusk','night'].includes(id) || (['sakura','lagoon'].includes(id) && owned(id));
  function read() {
    if (memoryOnly) return;
    try {
      const data = JSON.parse(localStorage.getItem(key)) || blank();
      bag = blank();
      bag.badges = badgeIds.filter(id => data.badges?.includes(id));
      bag.levels = Array.from({length:AquaGame.count},(_,i)=>i+1).filter(x=>data.levels?.includes(x));
      for (const product of items) {
        if (product.cost && product.cost <= balance() && data.gifts?.includes(product.id)) bag.gifts.push(product.id);
      }
      if (items.some(p=>p.sprite && p.id === data.boat && owned(p.id))) bag.boat = data.boat;
    } catch { memoryOnly = true; }
  }
  function save() {
    try { localStorage.setItem(key,JSON.stringify(bag)); }
    catch { memoryOnly = true; }
  }

  function refreshBadge() {
    const val = balance();
    const title = text('rewards') + ' · ' + points(val);
    $('#balance').textContent = val;
    $('#wallet').setAttribute('aria-label',title);
    $('#wallet').title = title;
    const boat = items.find(p=>p.id===bag.boat);
    $('#boat').dataset.design = boat.id;
    const use = $('#boat use');
    if (use.getAttribute('href') !== '#'+boat.sprite) use.setAttribute('href','#'+boat.sprite);
    for(const name of ['sakura','lagoon']) {
      document.querySelector('[data-theme="'+name+'"]').hidden = !owned(name);
    }
    $('.playPoints').hidden = bag.levels.length >= AquaGame.count;
    if ($('dialog#rewards').open) draw();
  }

  function credit(ids) {
    read();
    let value = 0;
    for (const id of ids) {
      if (!badgeIds.includes(id) || bag.badges.includes(id)) continue;
      bag.badges.push(id);
      value+=5;
    }
    if (value) save();
    refreshBadge();
    return value;
  }

  function complete(level) {
    read();
    if (!Number.isInteger(level) || level<1 || level>AquaGame.count || bag.levels.includes(level)) return 0;
    bag.levels.push(level);
    save();
    refreshBadge();
    return 20;
  }

  function redeem(item) {
    read();
    const purchased = !owned(item.id);
    if (purchased && balance() < item.cost) return draw();
    if (purchased) bag.gifts.push(item.id);
    if (item.sprite) bag.boat = item.id;
    save();
    if (!item.sprite) actions.setScene(item.id);
    refreshBadge();
    const status = purchased ? t('Сыйлық ашылды','Подарок открыт','Reward unlocked') : t('Таңдалды','Выбрано','Selected');
    $('#shopStatus').textContent = status + ' · ' + item.name();
    const card = $('#products [data-gift="'+item.id+'"]');
    card.focus({preventScroll:true});
    if (purchased && !matchMedia('(prefers-reduced-motion: reduce)').matches && card.animate) {
      card.animate([{transform:'scale(.96)'},{transform:'scale(1.03)'},{transform:'scale(1)'}],{duration:400});
    }
  }

  const icon = name => '<svg aria-hidden="true" class="'+(name === 'token' ? 'coin':'icon')+'"><use href="#'+name+'"/></svg>';
  function draw() {
    const n = balance();
    $('#shopBalance').textContent = points(n);
    $('#earnInfo').textContent = t(
      'Жаңа деңгей үшін +20, әр жаңа белгі үшін +5 ұпай. Ұпай бір рет беріледі.',
      'За новый уровень +20, за новый значок +5 баллов. Бонус начисляется один раз.',
      'Earn 20 points per level and 5 per badge. Each bonus is awarded once.');
    $('#shopStatus').textContent = memoryOnly ? t('Сыйлықтар бет жабылғанша ғана сақталады.','Подарки сохранятся только до закрытия страницы.','Rewards last only until you close the page.') : text('rewardIntro');
    const area = $('#products');
    area.replaceChildren();
    for (const item of items) {
      const active = item.sprite ? bag.boat === item.id : $('.hero').dataset.scene === item.id;
      const has = owned(item.id);
      const locked = !has && n < item.cost;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.gift = item.id;
      btn.className = 'giftCard'+(active?' current':'') + (locked?' locked':'');
      const caption = active ? t('Таңдалды','Выбрано','In use') : has ? t('Таңдау','Выбрать','Use') : t('Ашу','Открыть','Unlock');
      let preview;
      if (item.sprite) preview='<svg aria-hidden="true" data-design="'+item.id+'" viewBox="0 0 160 164"><use href="#'+item.sprite+'"/></svg>';
      else preview='<img alt="">';
      const afford = has ? caption : (locked?icon('padlock'):caption) + ' ' + item.cost + icon('token');
      btn.innerHTML = '<span class="giftArt">'+ preview +'</span><strong>'+item.name()+'</strong><span class="giftAction">'+(active?icon('done'):'')+afford+'</span>';
      if (!item.sprite) btn.querySelector('img').src = $('[data-theme="'+item.id+'"] img').src;
      btn.setAttribute('aria-label',item.name()+' · '+ (has?caption:caption+' · '+points(item.cost)));
      if (active || locked) {
        btn.setAttribute('aria-disabled','true');
        if (locked) btn.title = t('Қажет','Необходимо','Cost') + ' · ' + points(item.cost);
      } else btn.addEventListener('click',()=>redeem(item));
      area.append(btn);
    }
  }
  function open() {
    read();
    refreshBadge();
    draw();
    if (!$('#rewards').open) $('#rewards').showModal();
  }
  function init(callbacks) {
    actions = callbacks;
    read();
    $('#wallet').addEventListener('click',open);
    $('#sceneGifts').addEventListener('click',()=>{
      $('#sceneDialog').close();
      open();
    });
    $('#shopGame').addEventListener('click',()=>{
      $('#rewards').close();
      location.hash='game';
    });
    $('#shopDiary').addEventListener('click',()=>{
      $('#rewards').close();
      actions.openDiary();
    });
    window.addEventListener('storage',event=>{
      if(event.key === key || event.key === null) {
        read();
        refreshBadge();
        if(!canUseScene($('.hero').dataset.scene)) actions.setScene('day');
      }
    });
  }
  return {init,credit,open,complete,canUseScene,get progress(){return [...bag.levels];}};
})();

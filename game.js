'use strict';

const AquaGame = (() => {
  const t = (...words) => I18n.t(...words);

  // Each route visits cells in row-major numbering, starting with the spring and
  // ending at the seedling. The digits describe the initial turns out of place.
  const levels = [
    [3, [3,4,5], '1', [0,2,6,8]],
    [3, [0,1,4,7,8], '110', [2,6]],
    [3, [6,3,0,1,4,5,2], '01211', [8]],
    [4, [0,1,2,6,5,9,13,14,15], '1211101', [3,8,11]],
    [4, [0,4,8,12,13,9,10,6,2,3,7,11,15], '10122103110', [1]],
    [4, [12,13,9,8,4,0,1,5,6,2,3,7,11,10,14,15], '21012201131211', []],
    [5, [0,1,6,5,10,15,16,11,12,7,2,3,4,9,14,13,18,23,24], '23113221213011211', [17,22]],
    [5, [0,1,6,5,10,11,16,15,20,21,22,17,12,13,8,7,2,3,4,9,14,19,18,23,24], '13122031101221120112121', []]
  ];

  const offsets = n => [-n,1,n,-1]; // Clockwise N, E, S, W
  const port = i => 1 << (i & 3);
  const mask = tile => ((tile.shape << (tile.turn & 3)) | (tile.shape >> (4 - (tile.turn & 3)))) & 15;

  function makeBoard(level) {
    const [n,route,initial,stones] = levels[level-1];
    const delta = offsets(n);
    const cells = Array.from({length:n*n}, (_,i) => {
      const k = route.indexOf(i);
      if (k < 0) {
        if (stones.includes(i)) return {kind:'stone',shape:0,turn:0};
        return {kind:'pipe',shape:(level+i)%3 ? 3 : 5,turn:(level+3*i)%4};
      }
      if (k === 0 || k === route.length - 1) {
        return {kind:k ? 'plant' : 'spring',shape:1,turn:delta.indexOf(route[k ? k-1 : 1]-i)};
      }
      const target = port(delta.indexOf(route[k-1]-i)) | port(delta.indexOf(route[k+1]-i));
      const pipe = {kind:'pipe',shape:target===5 || target===10 ? 5 : 3,turn:0,target};
      while(mask(pipe)!==target) pipe.turn++;
      pipe.turn = (pipe.turn - +initial[k-1] + 4) % 4;
      return pipe;
    });
    return {level,n,route,cells,moves:0,hint:-1,win:false,points:0};
  }

  // Water follows only reciprocal openings. An alternate route is also a win.
  function flow(board) {
    const {n,route,cells} = board;
    const queue = [route[0]];
    const wet = new Map([[route[0],-1]]);
    for (const i of queue) {
      offsets(n).forEach((d,dir) => {
        const j = i+d;
        if (!cells[j] || wet.has(j) || Math.abs(j%n-i%n)>1) return;
        if (mask(cells[i]) & port(dir) && mask(cells[j]) & port(dir+2)) {
          wet.set(j,(dir+2)%4);
          queue.push(j);
        }
      });
    }
    return wet;
  }

  function getHint(board) {
    for (const i of board.route) {
      const cell = board.cells[i];
      if (!cell.target || mask(cell)===cell.target) continue;
      for(let turns=1;turns<=3;turns++) {
        if (mask({...cell,turn:cell.turn+turns})===cell.target) return {i,turns};
      }
    }
    return null;
  }

  const art = {
    gift:'<rect x="2" y="8" width="20" height="5" rx="1.5"/><path d="M12 8v13m-8-8v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M12 8C12 3 6 0 5 4s7 4 7 4 8 0 7-4-7-1-7 4Z"/>',
    lamp:'<path d="M9 18c0-3-4-4-4-9a7 7 0 0 1 14 0c0 5-4 6-4 9H9Zm1 4h4m-2-4v-6l-2-2m2 2 2-2"/>',
    retry:'<path d="M3 10a9 9 0 1 1 1 7M3 4v6h6"/>',
    check:'<path d="m4 12 5 5L20 6" stroke-width="3"/>'
  };
  const icon = name => '<svg viewBox="0 0 24 24" class="icon" aria-hidden="true">'+art[name]+'</svg>';
  const spring = `
    <ellipse cx="50" cy="84" rx="36" ry="8" fill="#0e95c9" opacity=".23"/>
    <ellipse cx="50" cy="83" rx="30" ry="6" fill="none" stroke="#fff" stroke-width="2.2" opacity=".82"/>
    <path d="M52 10C44 26 23 40 23 57a27 27 0 0 0 54 0c0-17-20-35-25-47Z" fill="url(#ag-drop)" stroke="#fff" stroke-width="3"/>
    <path d="M44 35 37 45" stroke="#e7ffff" stroke-width="5" stroke-linecap="round"/>
    <g fill="#063f80"><ellipse cx="40" cy="57" rx="3" ry="4"/><ellipse cx="60" cy="57" rx="3" ry="4"/></g>
    <path d="M45 65q5 6 10 0" stroke="#063f80" stroke-width="2.8" fill="none" stroke-linecap="round"/>
    <path d="M31 63h5m28 0h5" stroke="#ffd3ba" stroke-width="4" stroke-linecap="round"/>
    <path fill="#fff" d="m74 15 2 7 7 2-7 2-2 7-2-7-7-2 7-2Z"/>`;
  const plant = `
    <ellipse cx="50" cy="87" rx="29" ry="6" fill="#157c65" opacity=".25"/>
    <path d="M51 64C51 48 53 38 50 26" fill="none" stroke="#137244" stroke-width="4.5" stroke-linecap="round"/>
    <path fill="#179860" d="M50 51C26 56 14 44 13 29c19-2 33 4 37 22Z"/>
    <path fill="#94d949" d="M50 51Q29 27 13 29q33-5 37 22Z"/>
    <path fill="#2bb869" d="M52 45C53 26 68 20 85 21 83 39 70 47 52 45Z"/>
    <path fill="#9ae65f" d="M52 45Q64 26 85 21q-32-4-33 24Z"/>
    <path d="M29 60h42l-6 24q-15 6-30 0Z" fill="#dd6235"/>
    <path d="M29 60h32l-4 25-22-1Z" fill="#ff9854"/>
    <rect x="25" y="54" width="50" height="11" rx="4" fill="#ffb665" stroke="#d76c44" stroke-width="1.5"/>
    <path d="M31 58h28" stroke="#ffe29c" stroke-width="2" stroke-linecap="round"/>
    <g class="ag-flower">${Array.from({length:6},(_,i)=>'<ellipse cx="50" cy="14" rx="7.5" ry="10.5" fill="#ff6583" stroke="#fff2eb" stroke-width="1.8" transform="rotate('+60*i+' 50 25)"/>').join('')}
      <circle cx="50" cy="25" r="9.5" fill="#ffd736" stroke="#fff6be" stroke-width="2"/>
      <path d="M23 14v10m-5-5h10m52 21v14m-7-7h14" stroke="white" stroke-width="3.5" stroke-linecap="round"/>
    </g>`;
  const rock = `
    <ellipse cx="48" cy="72" rx="34" ry="6" fill="#529b9b" opacity=".22"/>
    <g fill="#42b67f"><path d="M29 63q-23-12-18-29 14 2 18 29Zm0-3q-10-36 3-39 14 11-3 39Z"/><path fill="#a0dc52" d="M59 52q8-22 20-21-4 17-20 21Z"/></g>
    <path fill="#7b9eaa" d="M17 68 34 41 56 38 72 61 59 73 28 73Z"/>
    <path fill="#b2cfcd" d="M17 68 34 41 56 38 41 60Z"/>
    <path fill="#89acb0" d="m51 74 9-18 19-4 10 18-20 5Z"/>
    <path fill="#d3e5d6" d="m51 74 9-18 19-4-10 11Z"/>
    <path fill="#53bc62" d="m19 75-6-19q10 1 10 13 2-12 11-14l-7 20Z"/>`;

  // A deliberately continuous stroke across adjoining cells makes both the
  // open ends and the growing water path easy to distinguish on small boards.
  function piece(cell,index) {
    const d=cell.shape===3 ? 'M50 -3V24Q50 50 76 50H103' :
      cell.shape===5 ? 'M50 -3V103' : 'M50 -3V50';
    const item=cell.kind;
    const fixed=item!=='pipe';
    const direction = cell.shape===3 ? 90 : 180;
    const ring = '<rect x="30" y="6" width="40" height="9" rx="3" fill="#d7f1f6" stroke="#769db4" stroke-width="2"/>';
    const pipe = item==='stone' ? '' : `
      <g class="ag-spin" style="transform:rotate(${90*cell.turn}deg)">
        <path d="${d}" stroke="#86a6b9" stroke-width="34" fill="none"/>
        <path d="${d}" stroke="#f3fdff" stroke-width="29" fill="none"/>
        ${ring}${fixed?'':'<g transform="rotate('+direction+' 50 50)">'+ring+'</g>'}
        <path d="${d}" stroke="#5b88a5" stroke-width="21" fill="none"/>
        <path class="ag-water" d="${d}" stroke-width="17.5" fill="none"/>
        <path class="ag-stream" d="${d}" fill="none" stroke-linecap="round" stroke-width="4.5"/>
      </g>`;
    const picture = '<svg class="ag-tile-art" aria-hidden="true" viewBox="0 0 100 100">'+pipe+
        ({spring,plant,stone:rock}[item]||'')+'</svg>';
    if (fixed) {
      const label = item==='spring' ? t('Бұлақ','Источник','Spring') :
        item==='plant' ? t('Өскін','Росток','Seedling') : '';
      return '<div class="ag-cell ag-'+item+'" '+(label?'role="img" aria-label="'+label+'"':'aria-hidden="true"')+'>'+picture+'</div>';
    }
    return '<button type="button" class="ag-cell ag-pipe" data-turn="'+index+'">'+picture+'</button>';
  }

  const valley = `<svg class="ag-valley" viewBox="0 0 760 560" aria-hidden="true" preserveAspectRatio="none">
    <defs>
      <linearGradient id="ag-sky" x2="0" y2="1"><stop stop-color="#8ddafc"/><stop offset=".55" stop-color="#e5fbff"/><stop offset="1" stop-color="#81e5b3"/></linearGradient>
      <linearGradient id="ag-drop" x1=".1" y1="0" x2=".55" y2="1"><stop stop-color="#5bf6ff"/><stop offset=".55" stop-color="#14bdff"/><stop offset="1" stop-color="#0873ef"/></linearGradient>
      <linearGradient id="ag-river" x2="0" y2="1"><stop stop-color="#3abfd9"/><stop offset="1" stop-color="#74e9ed"/></linearGradient>
      <g id="ag-pine">
        <path fill="#187d5e" d="M-3 0h6v-30h-6Z"/>
        <path fill="#169579" d="M0-129-22-77h10l-19 32h11l-23 36q43 9 86 0L20-45h11L12-77h10Z"/>
        <path fill="#56cb85" d="m0-129-22 52h10l-19 32h11l-23 36 43-6-13-4 13-8-9-3 9-19-16-2L0-66l-9-5 9-13Z"/>
      </g>
    </defs>
    <path d="M0 0h760v560H0Z" fill="url(#ag-sky)"/>
    <circle cx="73" cy="84" r="56" fill="#fff7b3" opacity=".38"/><circle cx="73" cy="84" r="40" fill="#fff9bb"/>
    <g fill="white" opacity=".85">
      <path d="M-20 133q0-30 33-30c7-37 55-31 60-2 20-8 39 4 40 15 20-2 33 7 35 17Z"/>
      <path d="M607 94q5-14 31-15c4-18 28-23 41-14 2-36 58-48 72-10q22-3 28 12v27Z"/>
    </g>
    <path d="M0 191 54 139 169 246 583 242 694 122 760 185v180H0Z" fill="#72bccb"/>
    <path d="m54 139 37 89-39-16-52 41v-62Zm640-17 19 74 47 36v-47Z" fill="#59a6c2"/>
    <path d="m54 139-29 28 25-7 9 14 5-10 28 10Zm640-17-45 49 31-13 7 16 13-18 32 3Z" fill="#f4ffff"/>
    <path d="M0 217Q66 225 152 317L614 275Q708 210 760 211V395H0Z" fill="#41bbb1"/>
    <path d="M0 249Q79 270 156 367H557Q690 269 760 274V401H0Z" fill="#7eda92"/>
    <path d="M0 329Q161 390 346 383T760 319V560H0Z" fill="url(#ag-river)"/>
    <path d="M0 359h75m-58 15h36m688 22h-61m33-19h49M16 454h89m575-21h33m-96 108h94" stroke="#ecffff" opacity=".85" stroke-width="4" stroke-linecap="round"/>
    <g opacity=".83">
      <use href="#ag-pine" transform="translate(51 328) scale(.59)"/>
      <use href="#ag-pine" transform="translate(76 335) scale(.35)"/>
      <use href="#ag-pine" transform="translate(22 332) scale(.79)"/>
      <use href="#ag-pine" transform="translate(715 313) scale(.56)"/>
      <use href="#ag-pine" transform="translate(747 303) scale(.85)"/>
    </g>
    <path d="M0 467Q137 464 216 560H0Zm760-56q-90 21-182 149h182Z" fill="#2cae8d"/>
    <path d="M0 457Q137 454 207 560H0Zm760-50q-82 18-154 153h154Z" fill="#a4e568"/>
    <use href="#ag-pine" transform="translate(743 448) scale(1.17)"/>
    <use href="#ag-pine" transform="translate(28 492) scale(1.1)"/>
    <use href="#ag-pine" transform="translate(82 516) scale(.64)"/>
    <path d="M0 504q51-16 114 56H0Zm760-27q-64-10-128 83h128Z" fill="#47c980"/>
    <g stroke-width="4" stroke="#fff9d9" fill="#ffc036"><circle cx="40" cy="534" r="6"/><circle cx="95" cy="533" r="5"/><circle cx="688" cy="523" r="7"/><circle cx="713" cy="508" r="5"/></g>
  </svg>`;

  const coin = `<svg aria-hidden="true" viewBox="0 0 56 56">
    <circle cx="28" cy="30" r="23" fill="#e79122"/><circle cx="28" cy="27" r="23" fill="#ffdf65"/>
    <circle cx="28" cy="27" r="17.5" fill="#ffb52f" stroke="#f5a027" stroke-width="2"/>
    <path d="m28 13 4 9 10 1-7.5 7 2 10-8.5-5-8.5 5 2-10-7.5-7 10-1Z" fill="#fff9ad"/>
    <path d="M9 17q4-7 11-9" stroke="#fff7cb" stroke-width="3" stroke-linecap="round"/>
  </svg>`;

  let root, callbacks, board;
  const cleared = new Set();
  const find = selector => root.querySelector(selector);
  const finished = () => cleared.size === levels.length;
  const caption = n => t(n+'-деңгей','Уровень '+n,'Level '+n);
  const instruction = () => t('Құбырларды басып бұрыңыз да, суды өскінге жеткізіңіз.',
    'Нажимайте на трубы, чтобы повернуть их и провести воду к ростку.',
    'Tap the pipes to turn them and guide water to the seedling.');

  function accessibleName(cell,i) {
    const row = Math.floor(i/board.n)+1, col = i%board.n+1;
    const openings = t(['үсті','оң жағы','асты','сол жағы'],['верх','справа','низ','слева'],['up','right','down','left'])
      .filter((_,j)=>mask(cell)&port(j)).join(', ');
    return t(row+'-қатар, '+col+'-баған. Құбырды бұру', 'Ряд '+row+', столбец '+col+'. Повернуть трубу',
      'Row '+row+', column '+col+'. Rotate pipe') + '. ' + openings;
  }

  function update() {
    const wet = flow(board);
    const nodes = find('.ag-board').children;
    board.cells.forEach((tile,i) => {
      const node = nodes[i];
      node.classList.toggle('ag-wet',wet.has(i));
      node.classList.toggle('ag-mark',board.hint===i);
      node.classList.toggle('ag-reverse',wet.has(i) && (tile.turn & 3) !== wet.get(i));
      if (tile.kind==='pipe') {
        node.querySelector('.ag-spin').style.transform='rotate('+90*tile.turn+'deg)';
        node.setAttribute('aria-label',accessibleName(tile,i)+(wet.has(i) ? t('. Су бар','. С водой','. Water connected') : ''));
        node.disabled=board.win;
      }
    });
    find('.ag-board').classList.toggle('ag-won',board.win);
    find('.ag-moves').textContent=t('Жүріс','Ходы','Moves')+'  '+board.moves;
    const clue = board.hint<0 ? null : getHint(board);
    const description = find('.ag-message');
    description.classList.toggle('ag-victory',board.win);
    description.textContent = board.win ? t('Су жетті! Гүл ашылды.','Вода дошла! Цветок распустился.','Water reached the roots! The flower bloomed.') :
      clue ? t('Белгіленген құбырды '+clue.turns+' рет бұрыңыз.',
      'Поверните выделенную трубу '+clue.turns+(clue.turns===1?' раз.':' раза.'),
      'Turn the highlighted pipe '+(clue.turns===1?'once.':clue.turns+' times.')) : instruction();

    const main = find('.ag-primary');
    const next = board.win && finished();
    main.innerHTML = board.win ? (next ? icon('gift') + t('Сыйлықтар','Подарки','Rewards') :
      t('Келесі деңгей','Дальше','Next level')) : icon('lamp') + t('Көмек','Подсказка','Hint');
    find('.ag-reset').innerHTML = icon('retry') + (board.win ? t('Қайта ойнау','Ещё раз','Replay') : t('Қайта бастау','Сначала','Restart'));
    const prize = board.points ? t('20 ұпай алдыңыз!','Вы получили 20 баллов!','You earned 20 points!') :
      cleared.has(board.level) ? t('Ұпай алынды. Қайта ойнасаңыз, ұпай қосылмайды.', 'За повторное прохождение баллы не начисляются.', 'Reward claimed. Replays earn no extra points.') :
      t('Деңгейді алғаш өткенде +20 ұпай','+20 баллов за первое прохождение','+20 points for your first win on this level');
    find('.ag-bonus span').textContent=prize;
    find('.ag-count').textContent=cleared.size+' / '+levels.length;
    root.querySelectorAll('[data-level]').forEach(node => {
      const level=Number(node.dataset.level);
      const done=cleared.has(level);
      node.setAttribute('aria-label',caption(level)+(done ? t('. Өттіңіз','. Пройден','. Completed') : ''));
      node.setAttribute('aria-pressed',level===board.level);
      node.classList.toggle('ag-cleared',done);
    });
  }

  function turn(i) {
    const cell = board.cells[i];
    if (board.win || !cell || cell.kind!=='pipe') return;
    cell.turn++;
    board.moves++;
    if (board.hint!==i || mask(cell)===cell.target) board.hint=-1;
    if(flow(board).has(board.route.at(-1))) {
      board.win=true;
      board.hint=-1;
      if (!cleared.has(board.level)) {
        board.points=callbacks.complete(board.level);
        cleared.add(board.level);
      }
    }
    update();
    if(board.win) find('.ag-primary').focus({preventScroll:true});
  }

  function loadFrame() {
    root.innerHTML = `
      <div class="ag-title">
        <h1>${t('Су жолы','Путь воды','Water Path')}</h1>
        <button class="ag-gifts" type="button">${icon('gift')}${t('Сыйлықтар','Подарки','Rewards')}</button>
      </div>
      <div class="ag-game">
        <div class="ag-field">
          ${valley}
          <div class="ag-board" role="group" aria-label="${t('Ойын алаңы','Игровое поле','Game board')}" style="--ag-n:${board.n}">
            ${board.cells.map(piece).join('')}
          </div>
        </div>
        <div class="ag-side">
          <section class="ag-intro">
            <div class="ag-label"><h2>${caption(board.level)}</h2><span class="ag-moves"></span></div>
            <p class="ag-message" aria-live="polite"></p>
          </section>
          <div class="ag-btns">
            <button type="button" class="ag-primary"></button>
            <button type="button" class="ag-reset"></button>
          </div>
          <div class="ag-bonus" role="status">${coin}<span></span></div>
          <section class="ag-selector">
            <div class="ag-label"><h3>${t('Деңгейлер','Уровни','Levels')}</h3><span class="ag-count"></span></div>
            <div class="ag-levels">
              ${levels.map((_,i)=>'<button type="button" data-level="'+(i+1)+'">'+(i+1)+icon('check')+'</button>').join('')}
            </div>
          </section>
        </div>
      </div>`;
    find('.ag-gifts').onclick=()=>callbacks.openRewards();
    find('.ag-board').onclick = e => {
      const tile=e.target.closest('[data-turn]');
      if (tile) turn(+tile.dataset.turn);
    };
    find('.ag-primary').onclick=()=>{
      if (board.win) {
        if(finished()) return callbacks.openRewards();
        let next=board.level%levels.length+1;
        while(cleared.has(next)) next=next%levels.length+1;
        start(next);
      } else {
        const clue = getHint(board);
        if (!clue) return;
        board.hint=clue.i;
        update();
        find('[data-turn="'+clue.i+'"]').focus({preventScroll:true});
      }
    };
    find('.ag-reset').onclick=()=>start(board.level);
    find('.ag-levels').onclick=e=>{
      const button=e.target.closest('[data-level]');
      if(button && +button.dataset.level!==board.level) start(+button.dataset.level);
    };
    update();
  }

  function start(level) {
    board=makeBoard(level);
    loadFrame();
    if (root.getBoundingClientRect().top < 0) root.scrollIntoView({block:'start'});
    find('[data-turn]').focus({preventScroll:true});
  }

  function render(rootElement,api) {
    root=rootElement;
    callbacks=api;
    for (const n of api.progress) if(Number.isInteger(n) && n>=1 && n<=levels.length) cleared.add(n);
    if (!board) board=makeBoard(levels.findIndex((_,i)=>!cleared.has(i+1))+1 || 1);
    loadFrame();
  }
  return {render,count:levels.length};
})();

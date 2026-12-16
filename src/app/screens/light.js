// Игровой экран режима «Лайт»: четыре варианта ответа и таймер.
(function () {
  var T = window.__tv, U = T.u, K = T.K, site = T.site, el = U.el;

  // zone: bar (кнопка внизу) | rows (варианты)
  var st = { R: null, kind: null, zone: 'bar', row: 0, btn: 1, sig: null };
  var root = null;

  var S = T.screen({ name: 'light', every: 200, tick: tick, key: key });

  function render() {
    var R = st.R;
    // Перерисовываем только когда что-то изменилось: таймер тикает раз в секунду, а опрос идёт чаще.
    var sig = JSON.stringify([R.kind, R.sec, R.pts, R.track, R.mode, R.score, R.nextText, st.zone, st.row, st.btn, R.rows.map(function (r) { return [r.t, r.a, r.on, r.mark]; })]);
    if (sig === st.sig) return; st.sig = sig;
    root.textContent = '';
    var hd = el('div', 'hd'), lg = el('div', 'lg', 'СОНГЛЕСС');
    lg.appendChild(el('i', null, (R.mode || '') + (R.track ? '  ·  ' + R.track : ''))); hd.appendChild(lg);
    var sc = el('div', 'sc', 'ОЧКИ'); sc.appendChild(el('b', null, R.score || '0')); hd.appendChild(sc); root.appendChild(hd);

    var bd = el('div', 'bd'), ls = el('div', 'ls');
    R.rows.forEach(function (r, i) {
      var c = 'rw';
      if (R.kind === 'result') c += r.mark > 0 ? ' ok' : r.mark < 0 ? ' no' : ' dim';
      else { if (!r.on) c += ' off'; if (st.zone === 'rows' && st.row === i) c += ' f'; }
      var w = el('div', c); w.appendChild(el('div', 'nm', String(i + 1)));
      var x = el('div', 'tx'); x.appendChild(el('div', 'tt', r.t)); x.appendChild(el('div', 'ar', r.a)); w.appendChild(x); ls.appendChild(w);
    });
    bd.appendChild(ls);

    var pn = el('div', 'pn');
    if (R.kind === 'guess') {
      pn.appendChild(el('div', 'tm', R.sec || '–')); pn.appendChild(el('div', 'cp', 'секунд'));
      if (R.pts) pn.appendChild(el('div', 'pt', R.pts));
      pn.appendChild(el('div', 'tp', R.rows[0] && R.rows[0].on ? 'Выберите ответ стрелками или цифрами 1–4' : 'Нажмите «Слушать», потом выберите ответ'));
    } else {
      var right = R.rows.some(function (r) { return r.mark > 0; }), wrong = R.rows.some(function (r) { return r.mark < 0; });
      pn.appendChild(el('div', 'pt', wrong ? 'Мимо' : right ? 'Верно!' : 'Время вышло'));
      if (R.pts) pn.appendChild(el('div', 'tp', R.pts));
    }
    bd.appendChild(pn); root.appendChild(bd);

    var br = el('div', 'br');
    if (R.kind === 'guess') br.appendChild(el('div', 'bt f0' + (st.zone === 'bar' ? ' f' : ''), '▶  Слушать'));
    else {
      if (answer()) br.appendChild(el('div', 'bt' + (st.btn === 0 ? ' f' : ''), '▶  Слушать на YouTube'));
      br.appendChild(el('div', 'bt' + (st.btn === 1 || !answer() ? ' f' : ''), R.nextText || 'Дальше'));
    }
    root.appendChild(br);
    root.appendChild(el('div', 'ft', 'Стрелки — выбор  ·  OK — нажать  ·  1–4 — быстрый ответ  ·  Назад — выход'));
  }

  // Верный вариант после ответа — его и предлагаем послушать целиком.
  function answer() { var R = st.R; if (!R) return null; for (var i = 0; i < R.rows.length; i++) { if (R.rows[i].mark > 0) return R.rows[i]; } return null; }
  function listen() { var R = st.R; if (!R || !R.play) return; T.fire(R.play); st.zone = 'rows'; if (st.row >= R.rows.length) st.row = 0; }
  // Варианты неактивны, пока отрывок не запущен: первое нажатие запускает его.
  function pick(i) { var R = st.R, r = R && R.rows[i]; if (!r || R.kind !== 'guess') return; st.row = i; if (r.on) T.fire(r.e); else listen(); }

  function tick() {
    var R = null; try { R = site.readLight(); } catch (e) { R = null; }
    if (!R) { if (S.act) { S.act = false; st.R = null; st.sig = null; if (root) root.style.display = 'none'; } return; }
    if (!document.body) return;
    if (!root) root = T.ui.root('tv-light', 'tvl');
    if (!S.act) { S.act = true; root.style.display = 'block'; st.zone = 'bar'; st.row = 0; }
    if (R.kind !== st.kind) { st.kind = R.kind; st.zone = 'bar'; st.row = 0; st.btn = 1; }
    st.R = R; render();
  }

  function key(ev) {
    var k = ev.keyCode, R = st.R;
    if (K.isBack(k)) { T.stop(ev); T.back(); return; }
    if (!R) return;
    var digit = k >= 49 && k <= 52 ? k - 49 : k >= 97 && k <= 100 ? k - 97 : -1;
    if (!K.isNav(k) && !K.isPlay(k) && digit < 0) return;
    T.stop(ev);
    if (R.kind === 'result') {
      var a = answer();
      if (k === K.LEFT || k === K.RIGHT) { if (a) st.btn = 1 - st.btn; render(); }
      else if (k === K.OK) { if (a && st.btn === 0) T.youtube((a.a + ' ' + a.t).trim()); else if (R.next) T.fire(R.next); }
      return;
    }
    if (digit >= 0) pick(digit);
    else if (K.isPlay(k)) listen();
    else if (st.zone === 'bar') { if (k === K.OK) listen(); else if (k === K.UP) { st.zone = 'rows'; st.row = R.rows.length - 1; } }
    else if (k === K.UP) { if (st.row > 0) st.row--; }
    else if (k === K.DOWN) { if (st.row < R.rows.length - 1) st.row++; else st.zone = 'bar'; }
    else if (k === K.OK) pick(st.row);
    render();
  }
})();

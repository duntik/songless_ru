// Игровой экран для Классики и Реверса. Рисуется поверх страницы /play и управляет
// настоящими кнопками сайта; состояние каждый тик читается заново (site.readClassic).
(function () {
  var T = window.__tv, U = T.u, K = T.K, site = T.site, esc = U.esc;
  var LAYOUTS = { ru: ['йцукенгшщзхъ', 'фывапролджэё', 'ячсмитьбю'], en: ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'], num: ['1234567890', '-.,!?&()+:'] };
  var SPECIAL = ['lang', 'num', 'space', 'bs', 'clr'];
  var ROWS = 6, SUGGEST = 8;

  // zone: bar (кнопки внизу) | tabs (треки 1–5 ежедневного режима)
  // panel — открыта ли панель ответа; kz: k (клавиатура) | s (подсказки)
  var st = { R: null, kind: null, zone: 'bar', bi: 0, ti: 0, bar: [], panel: false, kz: 'k', kr: 0, kc: 0, si: 0, text: '', lang: 'ru', sug: [], html: null };
  var root = null;

  var S = T.screen({ name: 'game', every: 180, tick: tick, key: key });

  // ---------- панель ответа ----------
  function layout() { return LAYOUTS[st.lang]; }
  function specialLabel(k) {
    return k === 'lang' ? (st.lang === 'ru' ? 'ENG' : 'РУС') : k === 'num' ? (st.lang === 'num' ? 'АБВ' : '123') : k === 'space' ? 'ПРОБЕЛ' : k === 'bs' ? '⌫ СТЕРЕТЬ' : 'ОЧИСТИТЬ';
  }
  function setText(v) { st.text = v; st.si = 0; if (st.R && st.R.inp) site.setInput(st.R.inp, v); }
  function type(ch) { if (st.text.length < 60) setText(st.text + ch); }
  function openPanel() {
    var R = st.R; if (!R || !R.inp) return;
    st.panel = true; st.kz = 'k'; st.kr = 0; st.kc = 0; st.sug = [];
    site.focusInput(R.inp);
    setText('');
  }
  function closePanel() { st.panel = false; st.sug = []; setText(''); if (st.R && st.R.inp) { try { st.R.inp.blur(); } catch (e) {} } }
  function pickSuggestion() {
    var b = st.R && st.R.suggestions[st.si]; if (!b) return;
    T.fire(b); st.bi = 0;
    // Сайту нужно мгновение, чтобы принять ответ; потом убираем панель.
    setTimeout(function () { st.panel = false; st.text = ''; if (st.R && st.R.inp) { try { st.R.inp.blur(); } catch (e) {} } }, 350);
  }

  // ---------- нижние кнопки ----------
  function makeBar() {
    var R = st.R, b = [];
    if (R.kind === 'guess') {
      b.push({ label: '▶ Слушать', run: function () { T.fire(st.R.play); } });
      b.push({ label: '⌨ Ответить', run: openPanel });
      if (R.skip) b.push({ label: U.txt(R.skip), run: function () { setText(''); setTimeout(function () { if (st.R && st.R.skip) T.fire(st.R.skip); }, 120); } });
    } else {
      // «Послушать трек» на сайте открывает плеер Яндекс Музыки, которым с пульта не управлять, — вместо него YouTube.
      var yt = false;
      R.btns.forEach(function (x, i) {
        var label = U.txt(x) || x.getAttribute('aria-label') || '', up = label.toUpperCase();
        if (up.indexOf('РЕКЛАМА') === 0 || up.indexOf('СКОПИРОВАТЬ') === 0) return; // на телевизоре бесполезны
        if (up.indexOf('ПОСЛУШАТЬ') === 0) {
          if (!yt && R.title) { yt = true; b.push({ label: '▶ Слушать на YouTube', run: function () { T.youtube((st.R.artist + ' ' + st.R.title).trim()); } }); }
          return;
        }
        b.push({ label: label, run: function () { var y = st.R && st.R.btns[i]; if (y) T.fire(y); } });
      });
      b = b.slice(0, 4);
    }
    st.bar = b;
  }

  // ---------- отрисовка ----------
  function progress(t) {
    try {
      var a = t.split('/'), sec = function (x) { var q = x.trim().split(':'); return parseFloat(q[0]) * 60 + parseFloat(q[1]); };
      var c = sec(a[0]), d = sec(a[1]); if (d > 0) return Math.max(0, Math.min(100, Math.round(c / d * 100)));
    } catch (e) {}
    return 0;
  }
  function f(on) { return on ? ' f' : ''; }
  function html() {
    var R = st.R, h = '', i;
    h += '<div class="hd"><div class="lg">СОНГЛЕСС<span class="md">' + esc(R.mode) + '</span></div><div class="sc">' + esc(R.score) + '<small>ОЧКИ</small></div></div>';
    h += '<div class="tb">';
    R.tabView.forEach(function (t, n) { h += '<div class="chip' + f(st.zone === 'tabs' && st.ti === n) + '" style="background:' + t.bg + ';color:' + t.c + ';border-color:' + t.bd + '">' + esc(t.t) + '</div>'; });
    if (!R.tabView.length && R.track) h += '<div class="chip plain">' + esc(R.track) + '</div>';
    h += '</div><div class="mid"><div class="rows">';
    for (i = 0; i < ROWS; i++) { var r = R.rows[i]; h += '<div class="row' + (r ? ' x' : '') + '"><span class="n">' + (i + 1) + '</span>' + (r ? '<span style="color:' + r.c + '">' + esc(r.t) + '</span>' : '') + '</div>'; }
    h += '</div><div class="side">';
    if (R.kind === 'guess') h += '<div class="big">' + esc(R.len || '—') + '</div><div class="cap">длина отрывка</div><div class="pbar"><i style="width:' + progress(R.time) + '%"></i></div><div class="tm">' + esc(R.time) + '</div>';
    else h += (R.cover ? '<img class="cov">' : '') + '<div class="rt">' + esc(R.title) + '</div><div class="ra">' + esc(R.artist) + '</div>';
    h += '</div></div><div class="bar">';
    st.bar.forEach(function (b, n) { h += '<div class="btn' + f(st.zone === 'bar' && st.bi === n && !st.panel) + '">' + esc(b.label) + '</div>'; });
    h += '</div><div class="ft">◀ ▶ выбор · OK нажать' + (R.tabView.length ? ' · ▲ треки' : '') + ' · Play слушать · Назад выход</div>';
    if (st.panel) h += panelHtml();
    return h;
  }
  function panelHtml() {
    var L = layout(), h = '<div class="pn"><div class="pL"><div class="ph">Название трека или исполнитель</div><div class="fld">' + esc(st.text) + '<b></b></div><div class="kb">';
    L.forEach(function (row, a) { h += '<div class="kr">'; for (var b = 0; b < row.length; b++) h += '<div class="key' + f(st.kz === 'k' && st.kr === a && st.kc === b) + '">' + esc(row.charAt(b)) + '</div>'; h += '</div>'; });
    h += '<div class="kr">';
    SPECIAL.forEach(function (s, c) { h += '<div class="key ' + (s === 'space' ? 'ws' : 'w') + f(st.kz === 'k' && st.kr === L.length && st.kc === c) + '">' + specialLabel(s) + '</div>'; });
    h += '</div></div></div><div class="pR"><div class="ph">Выберите трек ▶</div><div class="sl">';
    if (!st.sug.length) h += '<div class="em">' + (st.text.length < 2 ? 'Наберите 2–3 буквы — здесь появятся подсказки. Выберите трек стрелкой вправо и нажмите OK.' : 'Ищу…') + '</div>';
    var from = Math.max(0, Math.min(st.si - 3, st.sug.length - SUGGEST));
    for (var e = from; e < st.sug.length && e < from + SUGGEST; e++) {
      // Подсказка сайта выглядит как «Исполнитель - Трек».
      var parts = st.sug[e].split(' - '), artist = parts[0], title = parts.slice(1).join(' - ');
      h += '<div class="sg' + f(st.kz === 's' && st.si === e) + '"><u>' + esc(title || artist) + '</u><s>' + esc(title ? artist : '') + '</s></div>';
    }
    return h + '</div></div></div>';
  }

  function tick() {
    var R = null; try { R = site.readClassic(); } catch (e) { R = null; }
    if (!R) { if (S.act) { S.act = false; st.panel = false; st.html = null; if (root) root.style.display = 'none'; } return; }
    if (!document.body) return;
    if (!root) root = T.ui.root('tv-game', 'tvg');
    if (R.inp) { site.lockInput(R.inp); if (!st.panel && document.activeElement === R.inp) { try { R.inp.blur(); } catch (e) {} } }
    var was = st.kind; st.R = R; st.kind = R.kind; makeBar();
    if (!S.act) { S.act = true; root.style.display = 'flex'; }
    // Новая фаза (угадываем → результат → следующий трек): фокус на главное действие.
    if (was !== R.kind) { st.zone = 'bar'; st.bi = R.kind === 'guess' ? 0 : st.bar.length - 1; if (R.kind !== 'guess') st.panel = false; }
    if (st.bi >= st.bar.length) st.bi = st.bar.length - 1;
    if (st.ti >= R.tabView.length) st.ti = 0;
    if (st.panel) {
      if (!R.inp) st.panel = false;
      else {
        if (document.activeElement !== R.inp) site.focusInput(R.inp);
        st.sug = R.suggestions.map(U.txt);
        if (st.si >= st.sug.length) st.si = Math.max(0, st.sug.length - 1);
        if (st.kz === 's' && !st.sug.length) st.kz = 'k';
      }
    }
    var h = html();
    if (h !== st.html) { st.html = h; root.innerHTML = h; if (R.cover) { var im = root.querySelector('img.cov'); if (im) im.src = R.cover; } }
  }

  // ---------- кнопки ----------
  function panelKey(k, ev) {
    var L = layout(), rows = L.length + 1, len = function (r) { return r < L.length ? L[r].length : SPECIAL.length; };
    // При переходе между рядами разной длины сохраняем положение по горизонтали.
    function jump(to) { var o = len(st.kr); st.kr = to; st.kc = Math.min(len(to) - 1, Math.round(st.kc * (len(to) - 1) / Math.max(1, o - 1))); }
    if (K.isBack(k)) { closePanel(); return; }
    if (st.kz === 's') {
      if (k === K.UP) { if (st.si > 0) st.si--; } else if (k === K.DOWN) { if (st.si < st.sug.length - 1) st.si++; } else if (k === K.LEFT) st.kz = 'k'; else if (k === K.OK) pickSuggestion();
      return;
    }
    if (k === K.LEFT) { if (st.kc > 0) st.kc--; }
    else if (k === K.RIGHT) { if (st.kc < len(st.kr) - 1) st.kc++; else if (st.sug.length) st.kz = 's'; }
    else if (k === K.UP) { if (st.kr > 0) jump(st.kr - 1); }
    else if (k === K.DOWN) { if (st.kr < rows - 1) jump(st.kr + 1); }
    else if (k === K.OK) {
      if (st.kr < L.length) { type(L[st.kr].charAt(st.kc)); return; }
      var s = SPECIAL[st.kc];
      if (s === 'lang') { st.lang = st.lang === 'ru' ? 'en' : 'ru'; st.kr = layout().length; }
      else if (s === 'num') { st.lang = st.lang === 'num' ? 'ru' : 'num'; st.kr = layout().length; }
      else if (s === 'space') type(' ');
      else if (s === 'bs') setText(st.text.slice(0, -1));
      else setText('');
    }
    // Обычная клавиатура и цифры пульта.
    else if (k === 8) setText(st.text.slice(0, -1));
    else if (k >= 48 && k <= 57 && !(ev.key && ev.key.length === 1)) type(String(k - 48));
    else if (ev.key && ev.key.length === 1) type(ev.key.toLowerCase());
  }
  function key(ev) {
    var k = ev.keyCode;
    if (K.isImeEnd(k)) return;
    T.stop(ev);
    if (st.panel) { panelKey(k, ev); tick(); return; }
    if (K.isBack(k)) { T.back(); return; }
    if (K.isPlay(k)) { if (st.bar[0]) st.bar[0].run(); return; }
    if (st.zone === 'bar') {
      if (k === K.UP) { if (st.R && st.R.tabView.length) st.zone = 'tabs'; }
      else if (k === K.OK) { var b = st.bar[st.bi]; if (b) b.run(); }
      else st.bi = T.ui.rowStep(k, st.bi, st.bar.length, true);
    } else {
      if (k === K.DOWN) st.zone = 'bar';
      else if (k === K.OK) { var tb = st.R && st.R.tabs[st.ti]; if (tb) T.fire(tb); st.zone = 'bar'; }
      else st.ti = T.ui.rowStep(k, st.ti, st.R ? st.R.tabView.length : 0, true);
    }
    tick();
  }
})();

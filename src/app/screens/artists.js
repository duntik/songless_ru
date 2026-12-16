// Артисты: выбор одного или нескольких исполнителей и запуск марафона по их трекам.
(function () {
  var T = window.__tv, U = T.u, K = T.K, UI = T.ui, site = T.site, el = U.el;
  var COLS = 6, PAGE = 48, MAX = 10, STORE = 'tv-artists';

  // zone: top (кнопки и поиск) | grid
  var st = { zone: 'top', top: 0, card: 0, all: null, list: [], cards: [], picked: [], q: '' };
  var V = null, ime = null;

  var S = T.screen({
    name: 'artists',
    owns: function (p) { return p === '/artists'; },
    tick: function () {
      if (!S.owns(location.pathname)) { if (S.act) { S.act = false; V.root.style.display = 'none'; } return; }
      if (S.act || !document.body) return;
      S.act = true;
      if (!V) { build(); load(); }
      V.root.style.display = 'block'; paint();
    },
    key: key
  });

  function id(a) { return a.yandexId; }
  function isPicked(a) { return st.picked.some(function (x) { return id(x) === id(a); }); }
  function names(list) { return list.map(function (a) { return a.name; }).join(', '); }
  function save() { try { sessionStorage.setItem(STORE, JSON.stringify(st.picked.map(id))); } catch (e) {} }

  function build() {
    V = UI.browse('tv-artists', 'АРТИСТЫ', 'OK — исполнитель  ·  Play — играть подборку  ·  Назад — в меню');
    var fr = el('div', 'row top'); V.top = [UI.chip('Играть подборку'), UI.chip('Очистить'), UI.search('Поиск исполнителя')];
    V.top.forEach(function (c) { fr.appendChild(c); }); V.sc.appendChild(fr);
    V.line = el('div', 'sl'); V.sc.appendChild(V.line);
    V.grid = el('div', 'gr'); V.sc.appendChild(V.grid);
    ime = UI.ime(S, V.top[2], function (v) { if (v !== st.q) { st.q = v; if (st.all) refill(); } paint(); });
  }

  function load() {
    UI.note(V.grid, 'Загрузка исполнителей…'); line();
    site.artists(function (list) {
      V.grid.textContent = '';
      if (!list) { UI.note(V.grid, 'Не удалось загрузить список'); return; }
      st.all = list;
      try { var ids = JSON.parse(sessionStorage.getItem(STORE) || '[]'); st.picked = list.filter(function (a) { return ids.indexOf(id(a)) >= 0; }); } catch (e) {}
      st.zone = 'grid'; refill(); line();
    });
  }
  // Список большой (тысячи исполнителей), поэтому карточки добавляем порциями по мере прокрутки.
  function addPage() {
    var from = st.cards.length, to = Math.min(st.list.length, from + PAGE);
    for (var i = from; i < to; i++) {
      var a = st.list[i], d = UI.card(UI.cover([a.avatarUrl], a.name, true), a.name, U.tracks(a.trackCount || 0));
      UI.mark(d, 'on', isPicked(a)); V.grid.appendChild(d); st.cards.push(d);
    }
  }
  function refill() {
    V.grid.textContent = ''; st.cards = []; st.card = 0;
    var q = st.q.toLowerCase();
    st.list = !q ? st.all : st.all.filter(function (a) { return String(a.searchString || a.normalized || a.name || '').toLowerCase().indexOf(q) >= 0; });
    if (st.list.length) addPage(); else UI.note(V.grid, 'Никого не найдено');
    paint();
  }
  function line() {
    V.line.textContent = '';
    if (!st.picked.length) { V.line.textContent = 'Выберите одного или до ' + MAX + ' исполнителей — в игре будут только их треки'; return; }
    V.line.appendChild(el('b', null, 'Подборка (' + st.picked.length + '/' + MAX + '): ')); V.line.appendChild(document.createTextNode(names(st.picked)));
  }
  function marks() { st.cards.forEach(function (d, i) { UI.mark(d, 'on', isPicked(st.list[i])); }); line(); }

  function current() { return st.zone === 'top' ? V.top[st.top] : st.cards[st.card] || null; }
  function paint() {
    if (!V || V.modal.open) return;
    var e = current();
    if (!e && st.zone === 'grid') { st.zone = 'top'; e = current(); }
    UI.focus(V.root, e);
    UI.scrollTo(V.sc, st.zone === 'grid' ? e : null, 300);
  }

  // a — исполнитель под курсором или null (играть уже собранную подборку).
  function openModes(a) {
    var set = st.picked.slice(); if (a && !isPicked(a)) set.push(a);
    if (!set.length) return;
    var first = a || set[0];
    var options = site.MODES.map(function (m) { return { title: m.title, sub: m.sub, run: function () { save(); T.nav(site.artistsUrl(set, m)); } }; });
    if (a) {
      var inSet = isPicked(a);
      if (inSet) options.push({ title: 'Убрать из подборки', sub: 'Исполнитель больше не будет в игре', run: function () { st.picked = st.picked.filter(function (x) { return id(x) !== id(a); }); done(); } });
      else if (st.picked.length < MAX) options.push({ title: 'Добавить в подборку', sub: 'Чтобы выбрать ещё исполнителей', run: function () { st.picked.push(a); done(); } });
    }
    V.modal.show({ cover: UI.cover([first.avatarUrl], first.name, true), title: a ? a.name : 'Подборка', sub: set.length > 1 ? 'В игре: ' + names(set) : 'Марафон по трекам исполнителя', options: options });
  }
  function done() { save(); V.modal.hide(); marks(); paint(); }

  function pickTop() {
    if (st.top === 0) openModes(null);
    else if (st.top === 1) { st.picked = []; save(); marks(); }
    else ime.begin();
  }

  function key(ev) {
    if (ime.key(ev)) return;
    var k = ev.keyCode;
    if (K.isPlay(k) && !V.modal.open) { T.stop(ev); openModes(null); return; }
    if (!K.isNav(k)) return;
    T.stop(ev);
    if (V.modal.open) { if (V.modal.key(k)) paint(); return; }
    if (K.isBack(k)) { if (st.zone === 'grid' && st.card >= COLS * 2) { st.zone = 'top'; paint(); } else T.back(); return; }
    if (st.zone === 'top') {
      if (k === K.OK) { pickTop(); return; }
      if (k === K.DOWN) { if (st.cards.length) { st.zone = 'grid'; st.card = Math.min(st.card % COLS, st.cards.length - 1); } }
      else st.top = UI.rowStep(k, st.top, V.top.length);
    } else {
      if (k === K.OK) { if (st.list[st.card]) openModes(st.list[st.card]); return; }
      var n = UI.gridStep(k, st.card, st.cards.length, COLS);
      if (n === 'up') st.zone = 'top'; else st.card = n;
      if (st.card >= st.cards.length - COLS * 2 && st.cards.length < st.list.length) addPage();
    }
    paint();
  }
})();

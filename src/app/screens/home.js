// Главное меню: плитки режимов и каталог плейлистов. Заменяет главную, «Соло» и каталог сайта.
(function () {
  var T = window.__tv, U = T.u, K = T.K, UI = T.ui, site = T.site, el = U.el;
  var COLS = 6;
  var TILES = [
    { title: 'Ежедневный', sub: 'Пять новых треков каждый день', url: site.dailyUrl() },
    { title: 'Онлайн', sub: 'Битва с другими игроками', url: '/battle' },
    { title: 'Артисты', sub: 'Марафон по любимому исполнителю', url: '/artists' },
    { title: 'Чемпионы', sub: 'Таблица лидеров', url: '/leaderboard' },
    { title: 'Профиль', sub: 'Вход и статистика', url: '/profile' }
  ];
  var SORTS = [['trending', 'Топ за сутки'], ['top', 'Популярные'], ['rating', 'По рейтингу'], ['new', 'Новые']];
  var KINDS = [[null, 'Все'], ['music', 'Музыка'], ['picture', 'Картинки'], ['emoji', 'Эмодзи']];
  var STORE = 'tv-home';

  // zone: tiles | filters | grid
  var st = { zone: 'tiles', tile: 0, filter: 0, card: 0, sort: 'trending', kind: null, q: '', list: [], cards: [], cursor: null, loading: false, seq: 0, want: null };
  var V = null, ime = null;

  var S = T.screen({
    name: 'home',
    owns: function (p) { return p === '/' || p === '/single' || p === '/playlists'; },
    tick: function () {
      if (!S.owns(location.pathname)) { if (S.act) { S.act = false; V.root.style.display = 'none'; } return; }
      if (S.act || !document.body) return;
      S.act = true;
      if (!V) { restore(); build(); load(false); }
      V.root.style.display = 'block'; paint();
    },
    key: key
  });

  function meta(p) { return U.tracks(p.trackCount) + ' · ' + U.fmt(p.uniquePlayers || 0) + ' игроков'; }

  function build() {
    V = UI.browse('tv-home', 'СОНГЛЕСС', 'Стрелки — выбор  ·  OK — открыть  ·  Назад — выход');
    var sc = V.sc;
    sc.appendChild(el('div', 'st', 'Режимы'));
    var tiles = el('div', 'row'); V.tiles = [];
    TILES.forEach(function (t, i) { var d = el('div', i === 0 ? 'mt a' : 'mt'); d.appendChild(el('b', null, t.title)); d.appendChild(el('i', null, t.sub)); tiles.appendChild(d); V.tiles.push(d); });
    sc.appendChild(tiles);
    sc.appendChild(el('div', 'st', 'Плейлисты'));
    var fr = el('div', 'row'); V.filters = [];
    function chip(x) { var c = UI.chip(x[1]); fr.appendChild(c); V.filters.push(c); }
    SORTS.forEach(chip); fr.appendChild(el('div', 'sp')); KINDS.forEach(chip); fr.appendChild(el('div', 'sp'));
    V.input = UI.search('Поиск плейлиста'); V.input.value = st.q; fr.appendChild(V.input); V.filters.push(V.input);
    sc.appendChild(fr);
    V.grid = el('div', 'gr'); sc.appendChild(V.grid);
    ime = UI.ime(S, V.input, function (v) { if (v !== st.q) { st.q = v; st.card = 0; save(); load(false); } paint(); });
  }

  function load(more) {
    if (more && (st.loading || !st.cursor)) return;
    var seq = ++st.seq; st.loading = true;
    if (!more) { st.list = []; st.cards = []; st.cursor = null; V.grid.textContent = ''; UI.note(V.grid, 'Загрузка…'); }
    site.catalog({ sort: st.sort, kind: st.kind, q: st.q, cursor: more ? st.cursor : null }, function (j) {
      if (seq !== st.seq) return; // пришёл ответ на уже устаревший запрос
      st.loading = false;
      if (!more) V.grid.textContent = '';
      if (!j || !j.playlists) { if (!more) UI.note(V.grid, 'Не удалось загрузить плейлисты'); paint(); return; }
      st.cursor = j.nextCursor || null;
      j.playlists.forEach(function (p) { var d = UI.card(UI.cover(p.covers, p.name), p.name, meta(p)); V.grid.appendChild(d); st.cards.push(d); st.list.push(p); });
      if (!st.list.length) UI.note(V.grid, 'Ничего не найдено');
      // Возврат из игры: ставим фокус туда, где он был.
      if (st.want !== null) { if (st.want < st.list.length) { st.zone = 'grid'; st.card = st.want; } st.want = null; }
      paint();
    });
  }

  function current() { return st.zone === 'tiles' ? V.tiles[st.tile] : st.zone === 'filters' ? V.filters[st.filter] : st.cards[st.card] || null; }
  function paint() {
    if (!V) return;
    for (var i = 0; i < 8; i++) UI.mark(V.filters[i], 'on', i < 4 ? SORTS[i][0] === st.sort : KINDS[i - 4][0] === st.kind);
    if (V.modal.open) return;
    var e = current();
    if (!e && st.zone === 'grid') { st.zone = 'filters'; e = current(); }
    UI.focus(V.root, e);
    UI.scrollTo(V.sc, st.zone === 'grid' ? e : null, 300);
  }

  function save() { try { sessionStorage.setItem(STORE, JSON.stringify({ s: st.sort, k: st.kind, q: st.q, z: st.zone, t: st.tile, c: st.card })); } catch (e) {} }
  function restore() {
    try {
      var j = JSON.parse(sessionStorage.getItem(STORE) || 'null'); if (!j) return;
      st.sort = j.s || 'trending'; st.kind = j.k || null; st.q = j.q || ''; st.tile = j.t || 0; st.want = j.z === 'grid' ? j.c || 0 : null;
    } catch (e) {}
  }
  function go(url) { save(); T.nav(url); }

  function openPlaylist(p) {
    V.modal.show({
      cover: UI.cover(p.covers, p.name), title: p.name, sub: 'от ' + p.author + '  ·  ' + meta(p),
      options: site.MODES.map(function (m) { return { title: m.title, sub: m.sub, run: function () { go(site.playlistUrl(p.id, m)); } }; })
    });
  }
  function pickFilter() {
    var i = st.filter;
    if (i === 8) { ime.begin(); return; }
    if (i < 4) st.sort = SORTS[i][0]; else st.kind = KINDS[i - 4][0];
    st.card = 0; save(); load(false); paint();
  }

  function key(ev) {
    if (ime.key(ev)) return;
    var k = ev.keyCode; if (!K.isNav(k)) return;
    T.stop(ev);
    if (V.modal.open) { if (V.modal.key(k)) paint(); return; }
    if (K.isBack(k)) { if (st.zone !== 'tiles') { st.zone = 'tiles'; paint(); } else T.back(); return; }
    if (st.zone === 'tiles') {
      if (k === K.OK) { go(TILES[st.tile].url); return; }
      if (k === K.DOWN) st.zone = 'filters'; else st.tile = UI.rowStep(k, st.tile, TILES.length);
    } else if (st.zone === 'filters') {
      if (k === K.OK) { pickFilter(); return; }
      if (k === K.UP) st.zone = 'tiles';
      else if (k === K.DOWN) { if (st.cards.length) { st.zone = 'grid'; st.card = Math.min(st.card % COLS, st.cards.length - 1); } }
      else st.filter = UI.rowStep(k, st.filter, V.filters.length);
    } else {
      if (k === K.OK) { if (st.list[st.card]) openPlaylist(st.list[st.card]); return; }
      var n = UI.gridStep(k, st.card, st.cards.length, COLS);
      if (n === 'up') st.zone = 'filters'; else st.card = n;
      if (st.card >= st.cards.length - COLS * 2) load(true);
    }
    paint();
  }
})();

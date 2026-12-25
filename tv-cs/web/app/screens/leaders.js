// Чемпионы: четыре таблицы лидеров.
(function () {
  var T = window.__tv, U = T.u, K = T.K, UI = T.ui, site = T.site, el = U.el;
  var COLS = 2, t = T.t;
  var TABS = [['duels', t('lbDuels')], ['levels', t('lbLevels')], ['streaks', t('lbStreaks')], ['predictors', t('lbPredictors')]];

  // zone: tabs | list
  var st = { zone: 'tabs', tab: 0, row: 0, data: null, failed: false, rows: [] };
  var V = null;

  var S = T.screen({
    name: 'leaders',
    owns: function (p) { return p === '/leaderboard'; },
    tick: function () {
      if (!S.owns(location.pathname)) { if (S.act) { S.act = false; V.root.style.display = 'none'; } return; }
      if (S.act || !document.body) return;
      S.act = true;
      if (!V) { build(); fill(); site.leaderboard(function (j) { st.data = j; st.failed = !j; fill(); paint(); }); }
      V.root.style.display = 'block'; paint();
    },
    key: key
  });

  function build() {
    V = UI.browse('tv-leaders', t('leadersTitle'), t('leadersHint'));
    var fr = el('div', 'row top'); V.tabs = TABS.map(function (t) { var c = UI.chip(t[1]); fr.appendChild(c); return c; });
    V.sc.appendChild(fr);
    V.list = el('div', 'lb'); V.sc.appendChild(V.list);
  }
  function fill() {
    V.list.textContent = ''; st.rows = []; st.row = 0;
    if (st.failed) { UI.note(V.list, t('loadFailLb')); return; }
    if (!st.data) { UI.note(V.list, t('loading')); return; }
    var a = st.data[TABS[st.tab][0]] || [];
    if (!a.length) { UI.note(V.list, t('empty')); return; }
    a.forEach(function (u, i) {
      var d = el('div', i < 3 ? 'lr t3' : 'lr'); d.appendChild(el('div', 'rk', '#' + (i + 1)));
      var src = site.abs(u.photoUrl);
      if (src) { var im = el('img'); im.loading = 'lazy'; site.img(im, src); d.appendChild(im); } else d.appendChild(el('div', 'av'));
      d.appendChild(el('div', 'un', u.username)); d.appendChild(el('div', 'sv', U.num(u.score || 0)));
      V.list.appendChild(d); st.rows.push(d);
    });
  }
  function paint() {
    if (!V) return;
    V.tabs.forEach(function (c, i) { UI.mark(c, 'on', i === st.tab); });
    var e = st.zone === 'tabs' ? V.tabs[st.tab] : st.rows[st.row] || null;
    if (!e) { st.zone = 'tabs'; e = V.tabs[st.tab]; }
    UI.focus(V.root, e);
    UI.scrollTo(V.sc, st.zone === 'list' ? e : null, 420);
  }
  function key(ev) {
    var k = ev.keyCode; if (!K.isNav(k)) return;
    T.stop(ev);
    if (K.isBack(k)) { T.back(); return; }
    if (st.zone === 'tabs') {
      if (k === K.DOWN) { if (st.rows.length) st.zone = 'list'; }
      else { var t = UI.rowStep(k, st.tab, TABS.length); if (t !== st.tab) { st.tab = t; fill(); } }
    } else {
      var n = UI.gridStep(k, st.row, st.rows.length, COLS);
      if (n === 'up') st.zone = 'tabs'; else st.row = n;
    }
    paint();
  }
})();

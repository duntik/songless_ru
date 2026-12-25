// Всё, что знает про songless.ru: адреса, API и чтение состояния игры из вёрстки.
// Если сайт поменяется, чинить нужно здесь; экраны от вёрстки не зависят.
(function () {
  var T = window.__tv, U = T.u;
  var S = (T.site = {});

  S.base = function () { var o = String(location.origin); return o.indexOf('http') === 0 ? o : 'https://songless.ru'; };
  S.isPlay = function () { return location.pathname.indexOf('/play') === 0; };
  S.isLight = function () { return S.isPlay() && location.search.indexOf('light=1') >= 0; };

  // Форматы игры: одинаковы для плейлистов и марафона по артистам.
  S.MODES = [
    { title: T.t('mClassic'), sub: T.t('mClassicSub'), q: '' },
    { title: T.t('mLight'), sub: T.t('mLightSub'), q: '&light=1' },
    { title: T.t('mReverse'), sub: T.t('mReverseSub'), q: '&reverse=1' }
  ];
  S.dailyUrl = function () { return '/play?mode=daily'; };
  S.playlistUrl = function (id, mode) { return '/play?mode=playlist&id=' + id + mode.q; };
  S.artistsUrl = function (list, mode) {
    var lang = list[0] && list[0].language === 'en' ? 'en' : 'ru';
    return '/play?mode=infinite&artists=' + encodeURIComponent(list.map(function (a) { return a.yandexId; }).join(',')) + '&lang=' + lang + mode.q;
  };

  // ---------- API ----------
  // На странице сайта запросы идут к нему же. На локальной странице меню их выполняет оболочка (C#):
  // она ходит на songless.ru сама и держит кэш на диске, поэтому меню открывается сразу.
  // Если оболочка не смогла достучаться до сайта и кэша нет, просим её открыть меню прямо на сайте.
  var failed = false;
  S.get = function (path, cb) {
    var x = new XMLHttpRequest(); x.open('GET', S.base() + path); x.timeout = 25000;
    function fail() { if (T.isLocal && !failed) { failed = true; T.post({ action: 'proxyFail', path: path, status: x.status }); } cb(null); }
    x.onload = function () { var j = null; try { j = JSON.parse(x.responseText); } catch (e) {} if (j === null || x.status >= 500) { fail(); return; } cb(j); };
    x.onerror = fail; x.ontimeout = fail;
    x.send();
  };
  // o: { sort, kind, q, cursor } -> { playlists, nextCursor, total }
  S.catalog = function (o, cb) {
    var q = ['sort=' + o.sort];
    if (o.kind) q.push('kind=' + o.kind);
    if (o.q) q.push('q=' + encodeURIComponent(o.q));
    if (o.cursor) q.push('cursor=' + encodeURIComponent(o.cursor));
    S.get('/api/playlists/catalog?' + q.join('&'), cb);
  };
  S.artists = function (cb) { S.get('/api/artists', function (j) { cb(j && j.artists ? j.artists : null); }); };
  S.leaderboard = function (cb) { S.get('/api/leaderboard', cb); };
  // Относительные адреса картинок сайта: на локальной странице — тоже к сайту.
  S.abs = function (u) { return !u ? null : String(u).indexOf('http') === 0 ? u : (T.isLocal ? T.shell.site : S.base()) + u; };
  // Обложки Яндекса отдаются в любом размере: меняем хвост /400x400.
  S.sized = function (u, n) { var k = u.lastIndexOf('/'); return u.indexOf('avatars.yandex') > 0 && u.slice(k + 1).indexOf('x') > 0 ? u.slice(0, k + 1) + n + 'x' + n : u; };
  // Картинка: на локальной странице — через кэш оболочки на диске; если он не ответил, грузим напрямую.
  S.img = function (im, u) {
    if (!u) return;
    if (T.isLocal && /^https?:/.test(u)) {
      im.onerror = function () { im.onerror = null; im.src = u; };
      im.src = '/img?u=' + encodeURIComponent(u);
    } else im.src = u;
  };

  // ---------- чтение игры ----------
  function all(sel) { return [].slice.call(document.querySelectorAll(sel)).filter(function (e) { return !U.ours(e); }); }
  function isDigits(t) { return /^[0-9]{1,2}$/.test(t); }
  function isLen(o) { return o.length > 1 && o.length < 7 && o.charAt(o.length - 1) === 'с' && parseFloat(o) >= 0; }
  function nosp(s) { return String(s).split(' ').join(''); }
  // Отладка: раз в 15 с, если попыток меньше, чем пройдено шагов, пишем в журнал оболочки, что лежит после якоря.
  var lastDump = 0;
  function dumpOnce(anchor, R) {
    var now = Date.now(); if (now - lastDump < 15000) return;
    var step = parseFloat(R.len || '0'); if (!(step > 1) || R.rows.length) return;
    lastDump = now;
    var out = [], n = 0;
    all('*').forEach(function (e) {
      if (n > 80 || !U.after(anchor, e)) return;
      var o = U.own(e); if (!o) return; n++;
      out.push(e.tagName.toLowerCase() + (e.closest && e.closest('button') ? '@btn' : '') + (U.vis(e) ? '' : '(hid)') + ':' + o.slice(0, 40));
    });
    try { T.post({ action: 'log', msg: 'rows-dump len=' + R.len + ' ' + out.join(' | ') }); } catch (x) {}
  }

  // Шапка игры: режим, очки, счётчик треков.
  function header(R) {
    var h = document.querySelector('h1'), p = h && h.parentElement && h.parentElement.querySelector('p');
    R.mode = U.txt(p); R.score = ''; R.track = '';
    all('p').some(function (e) { if (U.txt(e).toUpperCase() !== 'ОЧКИ') return false; R.score = U.txt(e.parentElement).split(U.txt(e)).join('').split(' ').join('').split('/').join(' / '); return true; });
    all('span').some(function (e) { if (U.own(e) !== 'Трек') return false; R.track = U.txt(e.parentElement); return true; });
  }

  // Классика и Реверс (ежедневный, плейлист, марафон): поле ввода, шесть попыток, кнопка «слушать».
  // Возвращает null, если страница не похожа на игру — тогда она показывается как обычный сайт.
  S.readClassic = function () {
    if (!S.isPlay() || S.isLight()) return null;
    var R = {};
    var bs = all('button').filter(U.vis);
    // Вкладки треков 1–5 есть только в ежедневном режиме.
    R.tabs = bs.filter(function (b) { return isDigits(U.txt(b)) && b.getBoundingClientRect().width > 50; });
    var inp = document.querySelector('input[type=text]'); R.inp = inp && !U.ours(inp) && U.vis(inp) ? inp : null;
    // Якорь: всё, что в вёрстке после него, относится к самой игре.
    var anchor = R.tabs[R.tabs.length - 1] || null;
    if (!anchor) { var likes = bs.filter(function (b) { return (b.getAttribute('aria-label') || '').indexOf('плейлист') >= 0; }); anchor = likes[likes.length - 1] || null; }
    if (!anchor) anchor = all('span').filter(function (e) { return U.own(e) === 'Трек'; })[0] || null;
    if (!anchor) return null;
    var aft = bs.filter(function (b) { return R.tabs.indexOf(b) < 0 && U.after(anchor, b) && !(R.inp && R.inp.parentElement.contains(b)); });
    if (R.inp) {
      var ir = R.inp.getBoundingClientRect(), icy = ir.top + ir.height / 2;
      R.play = null; R.skip = null;
      aft.forEach(function (b) {
        var r = b.getBoundingClientRect();
        if (!R.skip && Math.abs(r.top + r.height / 2 - icy) < ir.height / 2 && U.txt(b)) R.skip = b;
        else if (!R.play && Math.abs(r.width - r.height) < 4 && r.width >= 50 && !U.txt(b)) R.play = b;
      });
      if (!R.play) return null;
      R.kind = 'guess';
      R.suggestions = [].slice.call(R.inp.parentElement.querySelectorAll('button[type=button]'));
    } else {
      var lab = function (b) { return (U.txt(b) || b.getAttribute('aria-label') || '').toUpperCase(); };
      var named = aft.filter(function (b) { return U.txt(b) && !b.getAttribute('aria-label'); });
      // Кнопки результата без дублей; первая текстовая — это название трека, а не действие.
      R.btns = aft.filter(function (b, i) {
        if (!lab(b)) return false;
        if (named.length > 1 && b === named[0]) return false;
        for (var z = 0; z < i; z++) { var lz = lab(aft[z]); if (lz && lz.indexOf(lab(b)) === 0) return false; }
        return true;
      });
      if (!R.btns.length) return null;
      R.kind = 'result';
      R.title = named.length > 1 ? U.txt(named[0]) : '';
      R.artist = all('a[href*=artists]').filter(U.vis).map(U.txt).join(' & ');
      var im = aft[0] && aft[0].querySelector('img'); R.cover = im ? im.src : null;
    }
    var end = aft[0] || R.inp; R.rows = [];
    // Попытки: любой видимый текст между якорем и первой кнопкой. Время плеера (0:00.0) и длина отрывка — не попытки.
    // Текст попытки бывает и прямо в div, и во вложенном span — берём самый внешний элемент с текстом.
    var seen = [];
    all('div,span,p').forEach(function (d) {
      if (!end || !U.after(anchor, d) || !U.after(d, end) || !U.vis(d) || (d.closest && d.closest('button'))) return;
      var o = U.own(d); if (!o || /^[0-9:.\s\/]+$/.test(o) || isLen(o)) return;
      for (var z = 0; z < seen.length; z++) if (seen[z].contains(d)) return;
      seen.push(d); R.rows.push({ t: o, c: nosp(getComputedStyle(d).color) });
    });
    R.len = ''; R.time = '';
    all('span').forEach(function (s) {
      if (!U.after(anchor, s)) return;
      var t = U.txt(s);
      if (!R.len && isLen(U.own(s))) R.len = U.own(s);
      if (!R.time && t.indexOf(':') > 0 && t.indexOf('/') > 0 && t.length < 24) R.time = t;
    });
    header(R);
    dumpOnce(anchor, R);
    R.tabView = R.tabs.map(function (b) { var cs = getComputedStyle(b); return { t: U.txt(b), bg: nosp(cs.backgroundColor), c: nosp(cs.color), bd: nosp(cs.borderTopColor) }; });
    return R;
  };

  // Лайт: четыре варианта ответа (div[aria-disabled]) и таймер.
  S.readLight = function () {
    if (!S.isLight()) return null;
    var rows = all('div[aria-disabled]').filter(U.vis);
    if (rows.length < 2) return null;
    var R = { rows: [], play: null, next: null };
    rows.forEach(function (r) {
      var ls = String(r.innerText || '').split('\n').map(function (x) { return x.trim(); }).filter(function (x) { return x && x !== '&' && x.toUpperCase() !== 'ПОСЛУШАТЬ'; });
      // После ответа у обложки верного варианта зелёная рамка, у ошибочного — красная.
      var b = r.querySelector('button'), mark = 0;
      if (b && b.getAttribute('aria-label')) { var c = U.rgb(getComputedStyle(b).borderTopColor); if (c) { if (c[1] > 180 && c[0] < 230) mark = 1; else if (c[0] > 180 && c[1] < 140) mark = -1; } }
      R.rows.push({ e: r, t: ls[0] || '', a: ls.slice(1).join(' & '), on: r.getAttribute('aria-disabled') === 'false', mark: mark });
    });
    var last = rows[rows.length - 1];
    all('button').filter(function (b) { return U.vis(b) && U.after(last, b) && !last.contains(b); }).forEach(function (b) {
      var r = b.getBoundingClientRect(), t = U.txt(b);
      if (!R.next && r.width > 300 && t) R.next = b;
      else if (!R.play && Math.abs(r.width - r.height) < 4 && r.width >= 50 && !t) R.play = b;
    });
    R.kind = R.next ? 'result' : R.play ? 'guess' : null;
    if (!R.kind) return null;
    R.nextText = R.next ? U.txt(R.next) : '';
    R.sec = ''; R.pts = '';
    all('span,p,div').forEach(function (s) {
      var o = U.own(s); if (!o || o.length > 18) return;
      if (!R.sec && o === 'сек') { var n = parseInt(U.txt(s.parentElement), 10); if (n >= 0) R.sec = String(n); }
      else if (!R.pts && o.indexOf('очк') >= 0) R.pts = o;
    });
    header(R);
    return R;
  };

  // Поле ответа сайта: держим его «только для чтения», чтобы телевизор не открывал свою клавиатуру,
  // а значение ставим в обход React.
  S.lockInput = function (inp) { try { inp.readOnly = true; inp.setAttribute('inputmode', 'none'); } catch (e) {} };
  // Сайт сам ставит курсор в поле ответа (после запуска отрывка, после перерисовки) — и телевизор тут же открывает
  // свою клавиатуру, перехватывая пульт. Поэтому на странице игры чужой focus() для полей ввода отключён,
  // а фокус ставим только мы и только на заблокированное поле.
  var rawFocus = HTMLInputElement.prototype.focus, allow = false;
  HTMLInputElement.prototype.focus = function () { if (S.isPlay() && !allow && !U.ours(this)) return; return rawFocus.apply(this, arguments); };
  S.focusInput = function (inp, locked) { if (locked !== false) S.lockInput(inp); allow = true; try { inp.focus(); } catch (e) {} allow = false; };
  S.setInput = function (inp, v) {
    try { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(inp, v); inp.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {}
  };

  // Плашка про cookie закрывает пол-экрана — соглашаемся только на необходимые.
  S.dismissCookies = function () {
    all('button').some(function (b) { if (b.innerText.trim().toUpperCase().indexOf('ТОЛЬКО НЕОБХОДИМЫЕ') !== 0) return false; b.click(); return true; });
  };
})();

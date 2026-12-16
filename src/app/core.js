// Ядро: пространство имён, утилиты, связь с загрузчиком, реестр экранов,
// заставка и маршрутизация кнопок пульта.
(function () {
  var T = (window.__tv = { screens: [], zoom: 1.5, t0: Date.now(), tc: 0 });
  var NL = '\n';

  // Коды кнопок пульта Samsung.
  var K = (T.K = { LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, OK: 13, BACK: 10009, ESC: 27, EXIT: 10182, IME_DONE: 65376, IME_CANCEL: 65385 });
  K.isBack = function (k) { return k === K.BACK || k === K.ESC; };
  K.isPlay = function (k) { return k === 415 || k === 19 || k === 10252; };
  K.isImeEnd = function (k) { return k === K.IME_DONE || k === K.IME_CANCEL; };
  K.isNav = function (k) { return (k >= 37 && k <= 40) || k === K.OK || K.isBack(k); };

  // ---------- утилиты ----------
  var U = (T.u = {});
  U.vis = function (e) { if (!e) return false; var r = e.getBoundingClientRect(); return r.width > 3 && r.height > 3; };
  U.txt = function (e) { return e ? String(e.innerText || e.textContent || '').split(NL).join(' ').split(' ').join(' ').trim() : ''; };
  // Собственный текст элемента, без текста потомков.
  U.own = function (e) { var s = ''; for (var i = 0; i < e.childNodes.length; i++) { if (e.childNodes[i].nodeType === 3) s += e.childNodes[i].nodeValue; } return s.trim(); };
  U.after = function (a, b) { return !!(a.compareDocumentPosition(b) & 4); };
  U.el = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; };
  U.esc = function (s) { return String(s).split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split('"').join('&quot;'); };
  U.fmt = function (n) { if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M'; if (n >= 1000) return (n / 1000).toFixed(1) + 'K'; return String(n); };
  U.num = function (n) { var s = String(Math.round(n)), o = ''; while (s.length > 3) { o = ' ' + s.slice(-3) + o; s = s.slice(0, -3); } return s + o; };
  U.tracks = function (n) { var a = n % 10, b = n % 100; return n + ' ' + (a === 1 && b !== 11 ? 'трек' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'трека' : 'треков'); };
  U.rgb = function (s) { var m = String(s).match(/[0-9.]+/g) || []; return m.length >= 3 && (m.length < 4 || parseFloat(m[3]) > 0.3) ? [+m[0], +m[1], +m[2]] : null; };
  // Наши собственные экраны лежат в элементах с классом tvx — сайт под ними читаем, их самих пропускаем.
  U.ours = function (e) { return !!(e.closest && e.closest('.tvx')); };

  // ---------- связь с загрузчиком ----------
  function hasParent() { try { return !!(window.__tvWritten || (window.opener && window.opener !== window)); } catch (x) { return false; } }
  function post(m) { try { (window.opener || window.parent).postMessage(m, '*'); return true; } catch (x) { return false; } }
  T.hasParent = hasParent;
  // Журнал для отладочной сборки: уходит загрузчику, а тот пересылает его на компьютер.
  T.log = function (m) { post({ action: 'log', msg: String(m) }); };
  T.nav = function (url) { if (url.charAt(0) === '/') url = T.site.base() + url; if (hasParent()) post({ action: 'nav', url: url }); else location.href = url; };
  T.back = function () { T.log('back hasParent=' + hasParent() + ' opener=' + !!window.opener + ' written=' + !!window.__tvWritten + ' at ' + location.href); if (hasParent()) post({ action: 'back' }); else if (location.pathname === '/' || history.length <= 1) T.exit(); else history.back(); };
  // Послушать трек целиком: загрузчик находит его на YouTube и открывает в отдельном окне (Назад — закрыть).
  T.youtube = function (q) {
    T.log('youtube ' + q);
    if (hasParent()) post({ action: 'yt', q: q }); else window.open('https://www.youtube.com/results?search_query=' + encodeURIComponent(q));
  };
  T.exit = function () { post({ action: 'exit' }); try { tizen.application.getCurrentApplication().exit(); } catch (x) {} };
  T.stop = function (ev) { ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation(); };

  // Нажатие на настоящий элемент сайта. React-компонентам мало click(): нужны и события указателя.
  T.fire = function (e) {
    if (!e) return;
    var an = e.closest ? e.closest('a[href]') : null;
    if (hasParent() && an && an.host === location.host && !an.target && an.protocol.indexOf('http') === 0) { T.nav(an.href); return; }
    var r = e.getBoundingClientRect();
    var o = { bubbles: true, cancelable: true, composed: true, view: window, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, button: 0, buttons: 1, pointerId: 1, pointerType: 'mouse', isPrimary: true };
    try { e.dispatchEvent(new PointerEvent('pointerdown', o)); } catch (x) {}
    try { e.dispatchEvent(new MouseEvent('mousedown', o)); } catch (x) {}
    o.buttons = 0;
    try { e.dispatchEvent(new PointerEvent('pointerup', o)); } catch (x) {}
    try { e.dispatchEvent(new MouseEvent('mouseup', o)); } catch (x) {}
    e.click();
  };

  // Сайт делает жёсткие переходы — перехватываем и отдаём загрузчику, иначе новая страница откроется без наших скриптов.
  if (hasParent() && window.navigation) {
    try {
      navigation.addEventListener('navigate', function (e) {
        try {
          T.log('navigate ' + e.destination.url + ' same=' + e.destination.sameDocument + ' type=' + e.navigationType);
          if (window.__tvPass || e.hashChange || e.downloadRequest || e.destination.sameDocument || !e.cancelable) return;
          e.preventDefault(); post({ action: 'nav', url: e.destination.url });
        } catch (x) {}
      });
    } catch (x) {}
  }

  // ---------- экраны ----------
  // Экран: { name, every, owns(path), tick(), key(ev) } + состояние act / ime.
  // owns — страницы, которые экран закрывает целиком (нужно заставке); tick сам решает, активен ли экран.
  T.screen = function (s) { s.act = false; s.ime = false; s.last = 0; T.screens.push(s); return s; };
  T.active = function () { for (var i = 0; i < T.screens.length; i++) { if (T.screens[i].act) return T.screens[i]; } return null; };
  function owned(p) { for (var i = 0; i < T.screens.length; i++) { var s = T.screens[i]; if (s.owns && s.owns(p)) return true; } return false; }

  // ---------- заставка ----------
  var splash = null;
  function showSplash() { splash = U.el('div', 'tv-splash', 'СОНГЛЕСС'); document.documentElement.appendChild(splash); }
  function hideSplash() { if (splash && splash.parentNode) splash.parentNode.removeChild(splash); splash = null; }
  // Держим заставку, пока наш экран не готов; для обычных страниц — пока сайт не загрузится и не применится масштаб.
  function splashTick() {
    if (!splash) return;
    if (T.active()) { hideSplash(); return; }
    var now = Date.now();
    if (document.readyState !== 'complete') { if (now - T.t0 > 15000) hideSplash(); return; }
    if (!T.tc) T.tc = now;
    var wait = owned(location.pathname) || T.site.isPlay() ? 6000 : 900;
    if (now - T.tc > wait) hideSplash();
  }
  T.splashOn = function () { return !!splash; };

  function applyZoom() {
    var z = T.active() ? 1 : T.zoom;
    try { document.documentElement.style.zoom = z; if (splash) splash.style.zoom = 1 / z; } catch (x) {}
  }

  // ---------- кнопки ----------
  function onKey(ev) {
    var s = T.active();
    T.log('key ' + ev.keyCode + ' screen=' + (s ? s.name : '-') + ' ae=' + (document.activeElement ? document.activeElement.tagName : '-') + ' rs=' + document.readyState + ' focus=' + document.hasFocus());
    if (!s) { T.spatial.key(ev); return; }
    if (!s.ime && ev.keyCode === K.EXIT) { T.stop(ev); T.exit(); return; }
    s.key(ev);
  }
  // keyup/keypress глушим, чтобы сайт не реагировал на пульт сам.
  function eat(ev) { var s = T.active(); if (s) { if (!s.ime) T.stop(ev); return; } T.spatial.eat(ev); }

  function loop() {
    var now = Date.now();
    for (var i = 0; i < T.screens.length; i++) {
      var s = T.screens[i];
      if (now - s.last < (s.every || 150) - 10) continue;
      s.last = now;
      try { s.tick(); } catch (x) {}
    }
    applyZoom(); splashTick();
  }

  T.start = function () {
    var st = document.createElement('style'); st.id = 'tv-css'; st.textContent = T.cssText || ''; document.documentElement.appendChild(st);
    showSplash();
    T.log('start ' + location.href + ' opener=' + !!window.opener + ' written=' + !!window.__tvWritten);
    ['focus', 'blur', 'load', 'pagehide'].forEach(function (n) { window.addEventListener(n, function () { T.log('window ' + n); }); });
    document.addEventListener('focusin', function (e) { T.log('focusin ' + e.target.tagName + ' ro=' + e.target.readOnly); }, true);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('keyup', eat, true);
    window.addEventListener('keypress', eat, true);
    try { ['MediaPlayPause', 'MediaPlay', 'MediaPause', 'Exit'].forEach(function (n) { try { tizen.tvinputdevice.registerKey(n); } catch (x) {} }); } catch (x) {}
    setInterval(loop, 60); loop();
    T.spatial.start();
  };
})();

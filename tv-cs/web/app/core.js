// Ядро: пространство имён, утилиты, связь с оболочкой на C#, реестр экранов,
// заставка и маршрутизация кнопок пульта.
(function () {
  // Оболочка (C#) кладёт сюда сведения о себе до запуска кода: { local, site, lang, version, menuOnSite }.
  var SH = window.__tvShell || null;
  var T = (window.__tv = { screens: [], zoom: 1.5, t0: Date.now(), tc: 0, shell: SH });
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
  U.txt = function (e) { return e ? String(e.innerText || e.textContent || '').split(NL).join(' ').split(' ').join(' ').trim() : ''; };
  // Собственный текст элемента, без текста потомков.
  U.own = function (e) { var s = ''; for (var i = 0; i < e.childNodes.length; i++) { if (e.childNodes[i].nodeType === 3) s += e.childNodes[i].nodeValue; } return s.trim(); };
  U.after = function (a, b) { return !!(a.compareDocumentPosition(b) & 4); };
  U.el = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; };
  U.esc = function (s) { return String(s).split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split('"').join('&quot;'); };
  U.fmt = function (n) { if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M'; if (n >= 1000) return (n / 1000).toFixed(1) + 'K'; return String(n); };
  U.num = function (n) { var s = String(Math.round(n)), o = ''; while (s.length > 3) { o = ' ' + s.slice(-3) + o; s = s.slice(0, -3); } return s + o; };
  U.rgb = function (s) { var m = String(s).match(/[0-9.]+/g) || []; return m.length >= 3 && (m.length < 4 || parseFloat(m[3]) > 0.3) ? [+m[0], +m[1], +m[2]] : null; };
  // Наши собственные экраны лежат в элементах с классом tvx — сайт под ними читаем, их самих пропускаем.
  U.ours = function (e) { return !!(e.closest && e.closest('.tvx')); };

  // Где мы: локальная страница оболочки (меню), сайт songless.ru или чужой сайт (вход через Яндекс и т. п.).
  T.isLocal = !!(SH && SH.local && String(location.origin) === SH.local);
  T.foreign = !T.isLocal && !/(^|\.)songless\.ru$/.test(location.hostname);

  // ---------- связь с оболочкой ----------
  // Сообщение уходит в C# через window.tvshell.postMessage, а копия ложится в очередь, которую оболочка
  // забирает сама (на случай, если мост на этой странице не подключился). Дубли оболочка отбрасывает по id.
  var seq = 0, nonce = Math.random().toString(36).slice(2, 8);
  window.__tvq = window.__tvq || [];
  window.__tvDrain = function () { var q = window.__tvq; if (!q.length) return '1'; window.__tvq = []; return JSON.stringify(q); };
  function toShell(m) {
    m.id = nonce + ':' + (++seq);
    var s = JSON.stringify(m);
    window.__tvq.push(m); if (window.__tvq.length > 50) window.__tvq.shift();
    try { if (window.tvshell && typeof window.tvshell.postMessage === 'function') window.tvshell.postMessage(s); } catch (x) {}
    return true;
  }
  function hasParent() { if (SH) return true; try { return !!(window.__tvWritten || (window.opener && window.opener !== window)); } catch (x) { return false; } }
  function post(m) { if (SH) return toShell(m); try { (window.opener || window.parent).postMessage(m, '*'); return true; } catch (x) { return false; } }
  T.hasParent = hasParent;
  T.post = post;
  // Журнал: уходит в оболочку, она пишет его в файл (виден по адресу http://<телевизор>:<порт>/log).
  T.log = function (m) { if (SH && !SH.debug) return; post({ action: 'log', msg: String(m) }); };
  T.warn = function (m) { post({ action: 'log', msg: String(m) }); };
  T.nav = function (url) { if (url.charAt(0) === '/') url = T.site.base() + url; if (hasParent()) post({ action: 'nav', url: url }); else location.href = url; };
  T.back = function () { T.log('back at ' + location.href); if (hasParent()) post({ action: 'back' }); else if (location.pathname === '/' || history.length <= 1) T.exit(); else history.back(); };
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

  // Сайт делает жёсткие переходы — перехватываем и отдаём оболочке: так она ведёт свой список «Назад»
  // и открывает меню из приложения, а не с сайта.
  if (hasParent() && window.navigation) {
    try {
      navigation.addEventListener('navigate', function (e) {
        try {
          T.log('navigate ' + e.destination.url + ' same=' + e.destination.sameDocument + ' type=' + e.navigationType);
          // отправку формы (POST, вход) не трогаем: оболочка умеет открывать только адрес
          if (window.__tvPass || e.hashChange || e.downloadRequest || e.formData || e.destination.sameDocument || !e.cancelable) return;
          e.preventDefault(); post({ action: 'nav', url: e.destination.url });
        } catch (x) {}
      });
    } catch (x) {}
  }

  // Кнопки, которые оболочка увидела сама, приходят сюда по имени. Повторяем их на странице,
  // только если страница не получила их напрямую (так делает и оболочка игр).
  var CODES = { Left: 37, Up: 38, Right: 39, Down: 40, Return: 13, KP_Enter: 13, Select: 13, XF86Back: 10009, Escape: 10009, XF86Exit: 10182,
    XF86AudioPlay: 415, XF86AudioPause: 19, XF86PlayBack: 10252, XF86AudioPlayPause: 10252 };
  for (var d = 0; d <= 9; d++) CODES[String(d)] = 48 + d;
  var seen = [];
  function same(code, k) { return k === code || (code === 10009 && (k === 27 || k === 461)); }
  // слушаем раньше всех (window, перехват), иначе кнопки, которые гасят наши экраны, сюда не дойдут
  window.addEventListener('keydown', function (e) { if (e.__shell) return; seen.push({ k: e.keyCode || e.which || 0, t: Date.now() }); if (seen.length > 20) seen.shift(); }, true);
  function got(code, since) { for (var i = seen.length - 1; i >= 0; i--) { if (seen[i].t >= since && same(code, seen[i].k)) return true; } return false; }
  function fireKey(type, code) {
    var ev;
    try { ev = new KeyboardEvent(type, { bubbles: true, cancelable: true }); } catch (x) { ev = document.createEvent('Event'); ev.initEvent(type, true, true); }
    try { Object.defineProperty(ev, 'keyCode', { get: function () { return code; } }); Object.defineProperty(ev, 'which', { get: function () { return code; } }); } catch (x) {}
    ev.__shell = true;
    (document.activeElement || document.body || document).dispatchEvent(ev);
  }
  // Пока открыта клавиатура телевизора (поле ввода доступно для записи), кнопки принадлежат ей.
  function typing() { var a = document.activeElement; return !!(a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') && !a.readOnly); }
  window.__shellKey = function (name) {
    var code = CODES[name]; if (!code || typing()) return;
    var at = Date.now() - 400;
    setTimeout(function () { if (got(code, at)) return; fireKey('keydown', code); fireKey('keyup', code); }, 120);
  };
  // Оболочка свернулась (кнопка Home) — останавливаем звук сайта.
  window.__shellVisible = function (on) {
    if (on) return;
    try { [].forEach.call(document.querySelectorAll('audio,video'), function (m) { try { m.pause(); } catch (x) {} }); } catch (x) {}
  };
  if (SH) window.addEventListener('error', function (e) { T.warn('JS error: ' + (e && e.message) + ' @ ' + (e && e.filename) + ':' + (e && e.lineno)); });

  // ---------- экраны ----------
  // Экран: { name, every, owns(path), tick(), key(ev) } + состояние act / ime.
  // owns — страницы, которые экран закрывает целиком (нужно заставке); tick сам решает, активен ли экран.
  T.screen = function (s) { s.act = false; s.ime = false; s.last = 0; T.screens.push(s); return s; };
  T.active = function () { for (var i = 0; i < T.screens.length; i++) { if (T.screens[i].act) return T.screens[i]; } return null; };
  function owned(p) { for (var i = 0; i < T.screens.length; i++) { var s = T.screens[i]; if (s.owns && s.owns(p)) return true; } return false; }

  // ---------- заставка ----------
  var splash = null;
  function showSplash() { splash = U.el('div', 'tv-splash', T.t('brand')); document.documentElement.appendChild(splash); }
  // Оболочка держит свою заставку поверх страницы, пока не получит «ready».
  function hideSplash() { if (splash && splash.parentNode) splash.parentNode.removeChild(splash); if (splash) post({ action: 'ready', url: location.href }); splash = null; }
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

  // Наши экраны свёрстаны под 1920×1080. Если окно браузера другой ширины (4K-окно), масштабируем целиком.
  function viewZoom() { var w = window.innerWidth || 1920; var v = w / 1920; return Math.abs(v - 1) < 0.04 || !(v > 0) ? 1 : v; }
  function applyZoom() {
    var v = viewZoom(), z = (T.active() || T.isLocal ? 1 : T.zoom) * v;
    try { document.documentElement.style.zoom = z; if (splash) splash.style.zoom = v / z; } catch (x) {}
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
    for (var i = 0; i < T.screens.length && !T.foreign; i++) {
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
    T.log('start ' + location.href + ' local=' + T.isLocal + ' foreign=' + T.foreign);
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

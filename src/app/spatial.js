// Запасной режим для страниц без своего экрана: сайт показывается как есть (с увеличением),
// а по нему стрелками ходит рамка фокуса.
(function () {
  var T = window.__tv, U = T.u, K = T.K;
  var SP = (T.spatial = { cur: null, last: null, ime: false, scale: 1 });
  var SEL = 'a[href],button,input,textarea,select,[role=button],[role=option],[role=tab],[role=menuitem],[role=link],[tabindex]';
  var ring = null;

  function isText(e) {
    if (!e) return false; if (e.tagName === 'TEXTAREA') return true; if (e.tagName !== 'INPUT') return false;
    return ['text', 'search', 'email', 'password', 'tel', 'url', 'number'].indexOf((e.type || 'text').toLowerCase()) >= 0;
  }
  function rectOf(e) {
    var r = e.getBoundingClientRect(); if (r.width < 6 || r.height < 6 || e.disabled) return null;
    var cs = getComputedStyle(e);
    if (cs.visibility === 'hidden' || cs.display === 'none' || cs.pointerEvents === 'none' || parseFloat(cs.opacity) < 0.05) return null;
    return r;
  }
  // Если открыт диалог сайта, ходим только внутри него.
  function scope() { var d = document.querySelectorAll('[role=dialog],[aria-modal=true]'); for (var i = d.length - 1; i >= 0; i--) { if (rectOf(d[i])) return d[i]; } return document; }
  function candidates() {
    var els = scope().querySelectorAll(SEL), out = [];
    for (var i = 0; i < els.length; i++) {
      var e = els[i];
      if (U.ours(e) || (e.tagName === 'INPUT' && !isText(e))) continue;
      if (e.getAttribute('tabindex') === '-1' && ['A', 'BUTTON', 'INPUT', 'TEXTAREA', 'SELECT'].indexOf(e.tagName) < 0 && !e.getAttribute('role')) continue;
      var r = rectOf(e); if (r) out.push({ e: e, r: r });
    }
    return out;
  }
  function setCur(e) { SP.cur = e; try { e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (x) {} }
  // Выбрать элемент, ближайший к прошлому положению рамки (или верхний левый на новой странице).
  function repick() {
    var c = candidates(), p = SP.last, best = null, bs = 1e12;
    c.forEach(function (x) {
      var r = x.r, s;
      if (p) s = Math.abs(r.left + r.width / 2 - p.x) + Math.abs(r.top + r.height / 2 - p.y);
      else { if (r.top < 0 || r.top > innerHeight) return; s = r.top * 4 + r.left + (r.top < 95 ? 5000 : 0); }
      if (s < bs) { bs = s; best = x.e; }
    });
    if (best) setCur(best);
  }
  // Ближайший элемент в направлении d: сначала расстояние по оси движения, потом смещение поперёк.
  function move(d) {
    if (!SP.cur) { repick(); return; }
    var c = candidates(), a = SP.cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2, best = null, bs = 1e12;
    c.forEach(function (x) {
      if (x.e === SP.cur) return;
      var r = x.r, cx = r.left + r.width / 2, cy = r.top + r.height / 2, pri, gap, cd;
      if (d === 'L' || d === 'R') {
        if (d === 'R' ? cx - ax <= 2 : ax - cx <= 2) return;
        pri = d === 'R' ? Math.max(0, r.left - a.right) : Math.max(0, a.left - r.right);
        gap = Math.max(0, Math.max(r.top - a.bottom, a.top - r.bottom)); cd = Math.abs(cy - ay);
        if (gap > Math.max(160, Math.abs(cx - ax) * 1.2)) return;
      } else {
        if (d === 'D' ? cy - ay <= 2 : ay - cy <= 2) return;
        pri = d === 'D' ? Math.max(0, r.top - a.bottom) : Math.max(0, a.top - r.bottom);
        gap = Math.max(0, Math.max(r.left - a.right, a.left - r.right)); cd = Math.abs(cx - ax);
        if (gap > Math.max(400, Math.abs(cy - ay) * 3)) return;
      }
      var s = pri + gap * 2.5 + cd * 0.25;
      if (s < bs) { bs = s; best = x.e; }
    });
    if (best) setCur(best);
    else if (d === 'D') window.scrollBy(0, 260);
    else if (d === 'U') window.scrollBy(0, -260);
  }
  function press() {
    var e = SP.cur; if (!e) return;
    if (!isText(e)) { T.fire(e); return; }
    // Текстовое поле: фокус открывает клавиатуру телевизора.
    var go = function () { if (e.tagName === 'INPUT') T.site.focusInput(e, false); else e.focus(); };
    if (document.activeElement === e) { e.blur(); setTimeout(go, 60); } else go();
    SP.ime = true;
  }
  function back() {
    var ae = document.activeElement;
    if (isText(ae)) { ae.blur(); SP.ime = false; return; }
    var d = scope();
    if (d !== document) { var x = d.querySelector('[aria-label*=акрыть],[aria-label*=lose]'); if (x) { x.click(); return; } }
    T.back();
  }

  SP.key = function (ev) {
    var k = ev.keyCode;
    if (K.isImeEnd(k)) { SP.ime = false; return; }
    if (SP.ime && isText(document.activeElement)) { if (K.isBack(k)) { document.activeElement.blur(); SP.ime = false; T.stop(ev); } return; }
    var d = k === K.LEFT ? 'L' : k === K.UP ? 'U' : k === K.RIGHT ? 'R' : k === K.DOWN ? 'D' : null;
    if (d) { T.stop(ev); move(d); }
    else if (k === K.OK) { T.stop(ev); press(); }
    else if (K.isBack(k)) { T.stop(ev); back(); }
    else if (k === K.EXIT) { T.stop(ev); T.exit(); }
  };
  SP.eat = function (ev) { if (SP.ime && isText(document.activeElement)) return; if (K.isNav(ev.keyCode)) T.stop(ev); };

  function draw() {
    requestAnimationFrame(draw);
    if (!ring) { ring = U.el('div', 'tv-ring'); document.documentElement.appendChild(ring); }
    if (T.active() || T.splashOn()) { ring.style.display = 'none'; return; }
    var e = SP.cur;
    if (e && !document.documentElement.contains(e)) SP.cur = e = null;
    if (!e) { repick(); e = SP.cur; }
    if (!e) { ring.style.display = 'none'; return; }
    var r = e.getBoundingClientRect();
    if (r.width < 2) { SP.cur = null; return; }
    SP.last = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    // Рамка лежит внутри увеличенного документа, поэтому координаты делим на масштаб.
    var z = SP.scale || 1;
    ring.style.display = 'block';
    ring.style.left = (r.left - 6) / z + 'px'; ring.style.top = (r.top - 6) / z + 'px';
    ring.style.width = (r.width + 4) / z + 'px'; ring.style.height = (r.height + 4) / z + 'px';
  }
  // Фактический масштаб страницы: измеряем пробником, потому что zoom в разных движках считается по-разному.
  function measure() {
    try {
      var p = document.createElement('div'); p.style.cssText = 'position:fixed;left:0;top:0;width:100px;height:1px;visibility:hidden';
      document.documentElement.appendChild(p); var w = p.getBoundingClientRect().width; p.parentNode.removeChild(p);
      if (w > 0) SP.scale = w / 100;
    } catch (x) {}
  }
  function hint() {
    if (T.active()) return;
    var h = U.el('div', 'tv-hint', 'Стрелки — выбор · OK — нажать · Назад — назад');
    document.documentElement.appendChild(h);
    setTimeout(function () { if (h.parentNode) h.parentNode.removeChild(h); }, 8000);
  }

  SP.start = function () {
    var path = location.pathname + location.search;
    setInterval(function () {
      var p = location.pathname + location.search;
      if (p !== path) { path = p; SP.cur = null; SP.last = null; window.scrollTo(0, 0); }
      measure();
    }, 400);
    document.addEventListener('focusout', function (ev) { if (isText(ev.target)) SP.ime = false; }, true);
    setTimeout(T.site.dismissCookies, 1500); setTimeout(T.site.dismissCookies, 4000);
    setTimeout(hint, 3000);
    requestAnimationFrame(draw);
  };
})();

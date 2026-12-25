// Общие детали наших экранов: корневой слой, шапка, обложки, сетка, окно выбора.
(function () {
  var T = window.__tv, U = T.u, K = T.K, el = U.el;
  var UI = (T.ui = {});
  var VIEW_H = 984; // высота области под шапкой

  // Корневой слой экрана. Класс tvx — метка «это наше, не сайт».
  UI.root = function (id, cls) { var r = el('div', 'tvx ' + cls); r.id = id; document.body.appendChild(r); return r; };

  // Каркас экрана-каталога: шапка и прокручиваемая область.
  UI.browse = function (id, title, hint) {
    var r = UI.root(id, 'tvb');
    var hd = el('div', 'hd'); hd.appendChild(el('div', 'lg', title)); hd.appendChild(el('div', 'hh', hint)); r.appendChild(hd);
    var vp = el('div', 'vp'), sc = el('div', 'sc'); vp.appendChild(sc); r.appendChild(vp);
    var md = el('div', 'md'); r.appendChild(md);
    return { root: r, sc: sc, modal: UI.modal(md) };
  };

  UI.chip = function (text) { return el('div', 'ch', text); };
  UI.search = function (placeholder) { var i = el('input', 'ch'); i.type = 'text'; i.placeholder = placeholder; i.readOnly = true; return i; };
  UI.note = function (box, text) { box.appendChild(el('div', 'em', text)); };

  // Обложка: коллаж 2×2 из четырёх картинок, одна картинка или буква-заглушка.
  UI.cover = function (urls, name, round) {
    var c = el('div', 'cv' + (round ? ' r' : ''));
    urls = (urls || []).filter(Boolean);
    function img(u, n) { var im = el('img'); im.loading = 'lazy'; T.site.img(im, T.site.sized(u, n)); c.appendChild(im); }
    if (urls.length >= 4) { c.className += ' q'; for (var i = 0; i < 4; i++) img(urls[i], 200); }
    else if (urls.length) img(urls[0], 400);
    else c.textContent = String(name || '?').trim().charAt(0).toUpperCase();
    return c;
  };
  UI.card = function (cover, title, meta) { var d = el('div', 'cd'); d.appendChild(cover); d.appendChild(el('div', 'cn', title)); d.appendChild(el('div', 'cm', meta)); return d; };

  // Снять старый фокус внутри экрана и поставить новый.
  UI.focus = function (root, e) { var o = root.querySelectorAll('.f'); for (var i = 0; i < o.length; i++) o[i].classList.remove('f'); if (e) e.classList.add('f'); };
  UI.mark = function (e, cls, on) { if (on) e.classList.add(cls); else e.classList.remove(cls); };
  // Прокрутить область так, чтобы элемент оказался на высоте off от верха (или в самый верх, если e нет).
  UI.scrollTo = function (sc, e, off) {
    var y = e ? e.offsetTop - off : 0, max = Math.max(0, sc.offsetHeight - VIEW_H);
    sc.style.transform = 'translateY(-' + Math.max(0, Math.min(y, max)) + 'px)';
  };

  // Шаг по сетке из n элементов в cols колонок. Возвращает новый индекс или 'up', если нужно выйти из сетки вверх.
  UI.gridStep = function (k, i, n, cols) {
    if (k === K.LEFT) return i % cols > 0 ? i - 1 : i;
    if (k === K.RIGHT) return i % cols < cols - 1 && i < n - 1 ? i + 1 : i;
    if (k === K.UP) return i < cols ? 'up' : i - cols;
    if (k === K.DOWN) { if (i + cols < n) return i + cols; return Math.floor(i / cols) < Math.floor((n - 1) / cols) ? n - 1 : i; }
    return i;
  };
  // Шаг по ряду; wrap — ходить по кругу.
  UI.rowStep = function (k, i, n, wrap) {
    if (n < 1 || (k !== K.LEFT && k !== K.RIGHT)) return i;
    var j = i + (k === K.LEFT ? -1 : 1);
    return wrap ? (j + n) % n : Math.max(0, Math.min(n - 1, j));
  };

  // Окно со списком действий. open({ cover, title, sub, options: [{ title, sub, run }] }).
  UI.modal = function (box) {
    var M = { open: false, i: 0, rows: [], opts: [] };
    M.show = function (o) {
      M.open = true; M.i = 0; M.opts = o.options; M.rows = [];
      box.textContent = '';
      var b = el('div', 'mb'); b.appendChild(o.cover);
      var r = el('div', 'mr'); r.appendChild(el('div', 'mn', o.title)); r.appendChild(el('div', 'ma', o.sub));
      o.options.forEach(function (x) { var w = el('div', 'ob'); w.appendChild(el('b', null, x.title)); w.appendChild(el('i', null, x.sub)); r.appendChild(w); M.rows.push(w); });
      b.appendChild(r); box.appendChild(b); box.style.display = 'flex'; M.paint();
    };
    M.hide = function () { M.open = false; box.style.display = 'none'; };
    M.paint = function () { M.rows.forEach(function (w, i) { UI.mark(w, 'f', i === M.i); }); };
    // Возвращает true, если окно закрылось по «Назад».
    M.key = function (k) {
      if (k === K.UP) M.i = Math.max(0, M.i - 1);
      else if (k === K.DOWN) M.i = Math.min(M.rows.length - 1, M.i + 1);
      else if (k === K.OK) { M.opts[M.i].run(); return false; }
      else if (K.isBack(k)) { M.hide(); return true; }
      M.paint(); return false;
    };
    return M;
  };

  // Ввод через системную клавиатуру телевизора: поле открыто для записи только на время набора.
  UI.ime = function (screen, input, done) {
    var I = {};
    I.begin = function () { screen.ime = true; input.readOnly = false; input.focus(); try { input.select(); } catch (e) {} };
    I.end = function () { if (!screen.ime) return; screen.ime = false; input.readOnly = true; try { input.blur(); } catch (e) {} done(input.value.trim()); };
    // true — кнопка обработана (ввод закончен) или должна уйти клавиатуре как есть.
    I.key = function (ev) {
      if (!screen.ime) return false;
      var k = ev.keyCode;
      if (K.isImeEnd(k) || K.isBack(k) || k === K.OK) { T.stop(ev); I.end(); }
      return true;
    };
    input.addEventListener('blur', function () { I.end(); });
    return I;
  };
})();

"""Fake songless.ru pages for the browser tests: just enough markup for the app's readers in site.js
(game screens) and for the fallback mode. The real site is React; these are plain HTML + a little JS."""

HEAD = """<!DOCTYPE html><html><head><meta charset="utf-8"><title>fake songless</title>
<style>body{margin:0;font-family:sans-serif;background:#222;color:#eee} button{font-size:18px}
.tabs button{width:60px;height:40px;margin:4px} .row{display:flex;align-items:center;gap:12px}
.wrap{position:relative} .wrap input{width:600px;height:48px;font-size:20px}
.sug{position:absolute;top:52px;left:0} .sug button{display:block;width:600px;height:36px}</style></head><body>"""

CLASSIC = HEAD + """
<header><div><h1>Songless</h1><p>Ежедневный</p></div><div><p>ОЧКИ</p>120/600</div></header>
<div><span>Трек</span> 1 / 5</div>
<div class="tabs"><button>1</button><button>2</button><button>3</button><button>4</button><button>5</button></div>
<div id="att"></div>
<div><span>0.5с</span> <span>0:00 / 0:01</span></div>
<button id="play" style="width:64px;height:64px"></button>
<div class="row" style="margin-top:20px"><div class="wrap"><input type="text" id="answer"><div class="sug" id="sug"></div></div><button id="skip">Пропустить</button></div>
<script>
window.playClicks = 0; window.skipClicks = 0; window.focusCalls = 0;
var inp = document.getElementById('answer'), sug = document.getElementById('sug');
document.getElementById('play').addEventListener('click', function () { window.playClicks++; inp.focus(); window.focusCalls++; });
document.getElementById('skip').addEventListener('click', function () { window.skipClicks++; addRow('Пропуск', 'rgb(150,150,150)'); });
function addRow(t, c) { var d = document.createElement('div'); d.textContent = t; d.style.color = c; document.getElementById('att').appendChild(d); }
inp.addEventListener('input', function () {
  sug.textContent = '';
  if (inp.value.length < 2) return;
  ['Artist - Song ' + inp.value.toUpperCase(), 'Другой - Трек два'].forEach(function (s) {
    var b = document.createElement('button'); b.type = 'button'; b.textContent = s;
    b.addEventListener('click', function () { addRow(s, 'rgb(239,68,68)'); inp.value = ''; sug.textContent = ''; });
    sug.appendChild(b);
  });
});
</script></body></html>"""

LIGHT = HEAD + """
<header><div><h1>Songless</h1><p>Плейлист</p></div><div><p>ОЧКИ</p>300</div></header>
<div><span>Трек</span> 2 / 10</div>
<div><span>15</span> <span>сек</span></div><span id="pts">+100 очков</span>
<div id="rows"></div>
<div id="bottom"></div>
<script>
window.picked = -1; window.nextClicks = 0;
function build() {
  var rows = document.getElementById('rows'); rows.textContent = '';
  for (var i = 0; i < 4; i++) {
    var r = document.createElement('div'); r.setAttribute('aria-disabled', 'true'); r.className = 'row'; r.style.height = '70px';
    var b = document.createElement('button'); b.setAttribute('aria-label', 'cover'); b.style.cssText = 'width:60px;height:60px;border:4px solid rgb(90,90,90)';
    var t = document.createElement('div'); t.innerHTML = '<div>Песня ' + (i + 1) + '</div><div>Исполнитель ' + (i + 1) + '</div>';
    r.appendChild(b); r.appendChild(t); rows.appendChild(r);
    (function (i, r, b) { r.addEventListener('click', function () {
      if (r.getAttribute('aria-disabled') !== 'false') return;
      window.picked = i;
      document.querySelectorAll('#rows button')[0].style.borderColor = 'rgb(34,197,94)';
      if (i !== 0) b.style.borderColor = 'rgb(239,68,68)';
      document.querySelectorAll('#rows [aria-disabled]').forEach(function (x) { x.setAttribute('aria-disabled', 'true'); });
      var bottom = document.getElementById('bottom'); bottom.textContent = '';
      var n = document.createElement('button'); n.textContent = 'Следующий трек'; n.style.cssText = 'width:400px;height:60px';
      n.addEventListener('click', function () { window.nextClicks++; build(); });
      bottom.appendChild(n);
    }); })(i, r, b);
  }
  var bottom = document.getElementById('bottom'); bottom.textContent = '';
  var p = document.createElement('button'); p.style.cssText = 'width:64px;height:64px'; p.id = 'play';
  p.addEventListener('click', function () { document.querySelectorAll('#rows [aria-disabled]').forEach(function (x) { x.setAttribute('aria-disabled', 'false'); }); });
  bottom.appendChild(p);
}
build();
</script></body></html>"""

BATTLE = HEAD + """
<nav style="padding:20px"><a href="/">Главная</a> <a href="/profile" id="prof">Профиль</a></nav>
<main style="padding:40px"><h2>Онлайн-битва</h2>
<button id="b1" style="width:200px;height:60px">Найти соперника</button>
<button id="b2" style="width:200px;height:60px">Создать комнату</button>
<div style="height:200px"></div>
<button id="b3" style="width:200px;height:60px">Правила</button>
<input type="text" id="code" placeholder="Код комнаты" style="width:300px;height:40px">
</main>
<script>window.clicks = []; ['b1','b2','b3'].forEach(function (id) { document.getElementById(id).addEventListener('click', function () { window.clicks.push(id); }); });
window.goAway = function () { location.href = '/play?mode=daily'; };</script>
</body></html>"""

FOREIGN = HEAD + """<h1>Вход через Яндекс</h1><button style="width:200px;height:60px">Войти</button></body></html>"""

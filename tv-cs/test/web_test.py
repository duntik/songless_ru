#!/usr/bin/env python3
"""Browser tests of the TV interface (headless Chromium, 1920×1080) with the C# bridge stubbed.

    python3 tv-cs/build.py --web-only && (cd tv-cs/test && dotnet build -c Release) && python3 tv-cs/test/web_test.py

Starts mock_site.py (instead of songless.ru) and the shell's own menu server (ShellTest serve), then:
  * the local menu pages (home, artists, champions) served by the C# server, data through its cache;
  * fake songless.ru pages (fake_pages.py, routed by Playwright) with the app code injected the way the
    shell does it: the game screens (Classic, Lite), the fallback mode, navigation interception.
window.tvshell.postMessage is replaced by a recorder; what the page sends there is what C# would get.
Screenshots go to /tmp/songless-shots/.
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
WEB = HERE.parent / "build" / "res" / "web"
DLL = HERE / "bin" / "Release" / "net8.0" / "ShellTest.dll"
SHOTS = Path("/tmp/songless-shots")
MOCK_PORT, PORT, PORT_DEAD = 9102, 8840, 8841
LOCAL = "http://127.0.0.1:%d" % PORT
sys.path.insert(0, str(HERE))
import fake_pages  # noqa: E402

fails = []


def check(ok, what):
    print(("ok   " if ok else "FAIL ") + what)
    if not ok:
        fails.append(what)


def wait_http(url, t=20):
    import urllib.request
    end = time.time() + t
    while time.time() < end:
        try:
            urllib.request.urlopen(url, timeout=1).read()
            return True
        except Exception:
            time.sleep(0.2)
    return False


RECORDER = """
window.__sent = [];
window.tvshell = { postMessage: function (s) { try { window.__sent.push(JSON.parse(s)); } catch (e) { window.__sent.push(s); } } };
"""


def sent(page, action=None):
    a = page.evaluate("window.__sent || []")
    return [m for m in a if action is None or (isinstance(m, dict) and m.get("action") == action)]


def back(page):
    """Back the way the shell sends it: by name, replayed into the page."""
    page.evaluate("window.__shellKey('XF86Back')")
    page.wait_for_timeout(250)


def focused_text(page, root):
    return page.evaluate("(function(){var e=document.querySelector('%s .f');return e?e.innerText.replace(/\\s+/g,' ').trim():null})()" % root)


def shot(page, name):
    SHOTS.mkdir(exist_ok=True)
    page.screenshot(path=str(SHOTS / (name + ".png")))


def main():
    tmp = Path(tempfile.mkdtemp(prefix="songless-web-"))
    lang_file = tmp / "lang.txt"
    lang_file.write_text("ru")
    procs = []
    try:
        procs.append(subprocess.Popen([sys.executable, str(HERE / "mock_site.py"), str(MOCK_PORT)]))
        procs.append(subprocess.Popen(["dotnet", str(DLL), "serve", str(PORT), str(WEB), "http://127.0.0.1:%d" % MOCK_PORT, str(tmp / "cache"), str(lang_file)],
                                      stdout=subprocess.DEVNULL, stderr=open(tmp / "server.log", "w")))
        procs.append(subprocess.Popen(["dotnet", str(DLL), "serve", str(PORT_DEAD), str(WEB), "http://127.0.0.1:9199", str(tmp / "cache-dead"), str(lang_file)],
                                      stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL))
        assert wait_http("http://127.0.0.1:%d/_stats" % MOCK_PORT), "mock site did not start"
        assert wait_http(LOCAL + "/health"), "menu server did not start"
        assert wait_http("http://127.0.0.1:%d/health" % PORT_DEAD), "second menu server did not start"
        bundle = (WEB / "tv.js").read_text(encoding="utf-8")
        with sync_playwright() as p:
            exe = next(iter(sorted(Path("/opt/pw-browsers").glob("chromium-*/chrome-linux64/chrome"))), None)
            browser = p.chromium.launch(executable_path=str(exe) if exe else None)
            ctx = browser.new_context(viewport={"width": 1920, "height": 1080})
            ctx.add_init_script(RECORDER)
            errors = []

            def page_new():
                pg = ctx.new_page()
                pg.on("pageerror", lambda e: errors.append(str(e)))
                return pg

            test_home(page_new(), lang_file)
            test_artists(page_new())
            test_leaders(page_new())
            test_dead_proxy(page_new())
            test_offline(page_new())
            test_site_pages(ctx, page_new, bundle)
            # a 4K browser window: the 1920×1080 screens are scaled up as a whole
            ctx4 = browser.new_context(viewport={"width": 3840, "height": 2160})
            ctx4.add_init_script(RECORDER)
            p4 = ctx4.new_page()
            p4.goto(LOCAL + "/")
            p4.wait_for_function("document.querySelectorAll('#tv-home .gr .cd').length >= 30", timeout=10000)
            p4.wait_for_timeout(200)
            w = p4.evaluate("document.querySelectorAll('#tv-home .mt')[1].getBoundingClientRect().width")
            check(p4.evaluate("document.documentElement.style.zoom") == "2" and abs(w - 680) < 4, "4K window: menu scaled ×2 (tile %d px)" % w)
            shot(p4, "home-4k")
            ctx4.close()
            check(not errors, "no JS errors on the pages" + ("" if not errors else ": " + "; ".join(errors[:3])))
            browser.close()
    finally:
        for pr in procs:
            pr.terminate()
        log = (tmp / "server.log").read_text(errors="replace") if (tmp / "server.log").exists() else ""
        (SHOTS / "server.log").parent.mkdir(exist_ok=True)
        (SHOTS / "server.log").write_text(log)
        shutil.rmtree(tmp, ignore_errors=True)
    print("ALL OK" if not fails else "%d FAILED" % len(fails))
    return 0 if not fails else 1


# ------------------------------------------------------------------ local menu
def test_home(page, lang_file):
    t0 = time.time()
    page.goto(LOCAL + "/")
    page.wait_for_function("document.querySelectorAll('#tv-home .gr .cd').length >= 30", timeout=10000)
    check(True, "home: 30 playlists in %.2f s (first start, empty cache)" % (time.time() - t0))
    page.wait_for_timeout(300)
    check(any(m.get("action") == "ready" for m in sent(page)), "home: 'ready' sent to the shell (native splash off)")
    check(page.locator("#tv-home .mt").count() == 5, "home: 5 mode tiles")
    check(page.locator("#tv-home .hd .lang").inner_text().strip().lower() == "язык: русский", "home: language chip (Russian by default)")
    src = page.evaluate("document.querySelector('#tv-home .gr .cd img').getAttribute('src')")
    check(src.startswith("/img?u="), "home: covers through the shell's image cache")
    page.wait_for_function("Array.from(document.querySelectorAll('#tv-home .gr .cd img')).slice(0,8).every(function(i){return i.complete && i.naturalWidth>0})", timeout=8000)
    check(True, "home: covers loaded")
    check(focused_text(page, "#tv-home").startswith("ЕЖЕДНЕВНЫЙ") or focused_text(page, "#tv-home").lower().startswith("ежедневный"), "home: focus starts on «Ежедневный»")
    shot(page, "home-ru")

    page.keyboard.press("ArrowDown")
    check(focused_text(page, "#tv-home").lower() == "топ за сутки", "home: ▼ -> sort chips")
    page.keyboard.press("ArrowDown")
    page.keyboard.press("ArrowRight")
    check("2" in (focused_text(page, "#tv-home") or ""), "home: ▼ ▶ -> second playlist")
    page.keyboard.press("Enter")
    check(page.locator("#tv-home .md").is_visible(), "home: OK opens the mode window")
    check(page.locator("#tv-home .md .ob").count() == 3, "home: three modes in the window")
    shot(page, "home-modal")
    page.keyboard.press("Escape")
    check(not page.locator("#tv-home .md").is_visible(), "home: Back closes the window")
    page.keyboard.press("Enter")
    page.keyboard.press("ArrowDown")
    page.keyboard.press("Enter")
    navs = sent(page, "nav")
    check(navs and navs[-1]["url"] == LOCAL + "/play?mode=playlist&id=pl2&light=1", "home: Lite on playlist 2 -> nav " + (navs[-1]["url"] if navs else "none"))

    # paging: walk down the grid until more playlists arrive
    page.keyboard.press("Escape")
    for _ in range(6):
        page.keyboard.press("ArrowDown")
    page.wait_for_function("document.querySelectorAll('#tv-home .gr .cd').length >= 60", timeout=8000)
    check(True, "home: more playlists load while scrolling")

    # Back from the grid -> tiles, Back from tiles -> shell 'back' (= exit)
    n0 = len(sent(page, "back"))
    back(page)
    check(focused_text(page, "#tv-home").lower().startswith("ежедневный"), "home: Back from the grid -> tiles")
    back(page)
    check(len(sent(page, "back")) == n0 + 1, "home: Back on the tiles -> shell back (exit)")
    # the page got Escape itself: the shell's copy of the same key must not run twice
    n1 = len(sent(page, "back"))
    page.keyboard.press("Escape")
    page.evaluate("window.__shellKey('XF86Back')")
    page.wait_for_timeout(300)
    check(len(sent(page, "back")) == n1 + 1, "home: a key the page already got is not replayed")

    # sort chip
    page.keyboard.press("ArrowDown")
    page.keyboard.press("ArrowRight")
    page.keyboard.press("Enter")
    page.wait_for_function("(document.querySelector('#tv-home .gr .cd .cn')||{}).innerText && document.querySelector('#tv-home .gr .cd .cn').innerText.indexOf('top') > 0", timeout=8000)
    check(True, "home: «Популярные» reloads the list")

    # language
    page.keyboard.press("ArrowUp")
    page.keyboard.press("ArrowUp")
    check(focused_text(page, "#tv-home").lower().startswith("язык"), "home: ▲ from the tiles -> language chip")
    page.keyboard.press("Enter")
    langs = sent(page, "lang")
    check(langs and langs[-1]["lang"] == "en", "home: OK on the chip -> shell 'lang en'")
    lang_file.write_text("en")
    page.reload()
    page.wait_for_function("document.querySelectorAll('#tv-home .gr .cd').length >= 30", timeout=10000)
    txt = page.locator("#tv-home").inner_text()
    check("DAILY" in txt.upper() and "Language: English".upper() in txt.upper() and "players" in txt, "home: English after the switch")
    check(page.evaluate("sessionStorage.getItem('tv-home')") is not None, "home: menu state kept for the reload")
    shot(page, "home-en")
    lang_file.write_text("ru")
    page.close()


def test_artists(page):
    page.goto(LOCAL + "/artists")
    page.wait_for_function("document.querySelectorAll('#tv-artists .gr .cd').length >= 48", timeout=10000)
    check(True, "artists: grid of 48 shown first")
    check("Выберите одного" in page.locator("#tv-artists .sl").inner_text(), "artists: hint line")
    page.keyboard.press("Enter")
    check(page.locator("#tv-artists .md .ob").count() == 4, "artists: window = 3 modes + «Добавить в подборку»")
    for _ in range(3):
        page.keyboard.press("ArrowDown")
    page.keyboard.press("Enter")
    check("Подборка (1/10)" in page.locator("#tv-artists .sl").inner_text(), "artists: added to the selection")
    page.keyboard.press("ArrowRight")
    page.keyboard.press("Enter")
    page.keyboard.press("Enter")  # Классика
    navs = sent(page, "nav")
    check(navs and "/play?mode=infinite&artists=1000%2C1001&lang=en" in navs[-1]["url"], "artists: marathon of two -> " + (navs[-1]["url"] if navs else "none"))
    # search with the TV keyboard (here: the browser's); the shell would have left the page by now
    page.keyboard.press("Escape")
    page.keyboard.press("ArrowUp")
    page.keyboard.press("ArrowRight")
    page.keyboard.press("ArrowRight")
    page.keyboard.press("Enter")
    page.keyboard.type("артист 29")
    page.keyboard.press("Enter")
    page.wait_for_timeout(300)
    names = page.evaluate("Array.from(document.querySelectorAll('#tv-artists .gr .cn')).map(function(e){return e.innerText})")
    check(names and all("29" in n for n in names) and len(names) < 20, "artists: search -> %d found" % len(names))
    shot(page, "artists")
    back(page)
    check(sent(page, "back"), "artists: Back -> shell back")
    page.close()


def test_leaders(page):
    page.goto(LOCAL + "/leaderboard")
    page.wait_for_function("document.querySelectorAll('#tv-leaders .lr').length >= 25", timeout=10000)
    check(True, "champions: 25 rows")
    src = page.evaluate("(document.querySelector('#tv-leaders .lr img')||{}).src || ''")
    check("/img?u=" in src and "avatar" in src, "champions: relative avatar -> site address through the image cache")
    for _ in range(3):
        page.keyboard.press("ArrowRight")
    check("Пока пусто" in page.locator("#tv-leaders .lb").inner_text(), "champions: empty table says so")
    shot(page, "champions")
    page.close()


def test_dead_proxy(page):
    page.goto("http://127.0.0.1:%d/" % PORT_DEAD)
    page.wait_for_function("(window.__sent||[]).some(function(m){return m.action==='proxyFail'})", timeout=30000)
    check(True, "no site and no cache -> page asks the shell for the site menu (proxyFail)")
    page.close()


def test_offline(page):
    import urllib.request
    t0 = time.time()
    page.goto(LOCAL + "/", wait_until="commit")
    page.wait_for_function("document.querySelectorAll('#tv-home .gr .cd').length >= 30", timeout=10000)
    check(True, "warm cache: menu with 30 playlists %.0f ms after the page request" % ((time.time() - t0) * 1000))
    urllib.request.urlopen("http://127.0.0.1:%d/_down?on=1" % MOCK_PORT).read()
    try:
        t0 = time.time()
        page.goto(LOCAL + "/")
        page.wait_for_function("document.querySelectorAll('#tv-home .gr .cd').length >= 30", timeout=10000)
        check(True, "site down -> menu from the cache in %.2f s" % (time.time() - t0))
        check(not sent(page, "proxyFail"), "site down with cache -> no fallback needed")
    finally:
        urllib.request.urlopen("http://127.0.0.1:%d/_down?on=0" % MOCK_PORT).read()
    page.close()


# ------------------------------------------------------------------ songless.ru pages
def test_site_pages(ctx, page_new, bundle):
    pages = {"/play?mode=daily": fake_pages.CLASSIC, "/play?mode=playlist&id=pl1&light=1": fake_pages.LIGHT, "/battle": fake_pages.BATTLE}

    def route(r):
        u = r.request.url
        path = u[len("https://songless.ru"):] if u.startswith("https://songless.ru") else "/"
        r.fulfill(status=200, content_type="text/html; charset=utf-8", body=pages.get(path, fake_pages.BATTLE))
    ctx.route("https://songless.ru/**", route)
    ctx.route("https://oauth.yandex.ru/**", lambda r: r.fulfill(status=200, content_type="text/html; charset=utf-8", body=fake_pages.FOREIGN))

    def inject(pg, lang="ru"):
        info = {"local": LOCAL, "site": "https://songless.ru", "lang": lang, "version": "test", "debug": False}
        pg.evaluate("(function(){" + "window.__tvShell=" + json.dumps(info) + ";\n" + bundle + "})()")

    # ---- Classic (daily)
    pg = page_new()
    pg.goto("https://songless.ru/play?mode=daily")
    inject(pg)
    pg.wait_for_selector("#tv-game", state="visible", timeout=5000)
    check(True, "classic: game screen over the site page")
    bar = pg.evaluate("Array.from(document.querySelectorAll('#tv-game .bar .btn')).map(function(e){return e.textContent})")
    check(bar == ["▶ Слушать", "⌨ Ответить", "Пропустить"], "classic: buttons %s" % bar)
    check(pg.locator("#tv-game .tb .chip").count() == 5, "classic: daily track tabs")
    pg.keyboard.press("Enter")
    pg.wait_for_timeout(200)
    check(pg.evaluate("window.playClicks") == 1, "classic: «Слушать» presses the site's play button")
    check(pg.evaluate("window.focusCalls") == 1 and pg.evaluate("document.activeElement.id") != "answer", "classic: the site's focus() on the answer field is blocked (no TV keyboard)")
    pg.keyboard.press("ArrowRight")
    pg.keyboard.press("Enter")
    pg.wait_for_selector("#tv-game .pn", timeout=3000)
    check(pg.evaluate("document.getElementById('answer').readOnly"), "classic: answer panel open, site field read-only")
    pg.keyboard.press("Enter")        # on-screen key «й»
    pg.keyboard.press("a")            # a key of a real keyboard
    pg.wait_for_timeout(400)
    check(pg.evaluate("document.getElementById('answer').value") == "йa", "classic: typing goes into the site field")
    pg.wait_for_function("document.querySelectorAll('#tv-game .sg').length >= 2", timeout=3000)
    check(True, "classic: the site's suggestions in the panel")
    shot(pg, "classic-panel")
    for _ in range(12):
        pg.keyboard.press("ArrowRight")
    pg.keyboard.press("Enter")
    pg.wait_for_timeout(700)
    rows = pg.evaluate("Array.from(document.querySelectorAll('#tv-game .row.x')).map(function(e){return e.innerText})")
    check(any("Artist - Song ЙA" in r for r in rows), "classic: picked suggestion becomes an attempt %s" % rows)
    check(pg.locator("#tv-game .pn").count() == 0, "classic: panel closes after the answer")
    pg.keyboard.press("ArrowRight")
    pg.keyboard.press("ArrowRight")
    pg.keyboard.press("Enter")
    pg.wait_for_timeout(400)
    check(pg.evaluate("window.skipClicks") == 1, "classic: «Пропустить»")
    pg.keyboard.press("ArrowUp")
    check(pg.locator("#tv-game .tb .chip.f").count() == 1, "classic: ▲ -> track tabs")
    back(pg)
    check(sent(pg, "back"), "classic: Back -> shell back (to the menu)")
    pg.close()

    pg = page_new()
    pg.goto("https://songless.ru/play?mode=daily")
    inject(pg, "en")
    pg.wait_for_selector("#tv-game", state="visible", timeout=5000)
    bar = pg.evaluate("Array.from(document.querySelectorAll('#tv-game .bar .btn')).map(function(e){return e.textContent})")
    check(bar[:2] == ["▶ Listen", "⌨ Answer"] and "Back exit" in pg.locator("#tv-game .ft").inner_text(), "classic: English labels %s" % bar)
    shot(pg, "classic-en")
    pg.close()

    # ---- Lite
    pg = page_new()
    pg.goto("https://songless.ru/play?mode=playlist&id=pl1&light=1")
    inject(pg)
    pg.wait_for_selector("#tv-light", state="visible", timeout=5000)
    check(pg.locator("#tv-light .rw").count() == 4, "lite: four answers")
    check("15" in pg.locator("#tv-light .tm").inner_text(), "lite: timer from the site")
    pg.keyboard.press("Enter")       # Слушать
    pg.wait_for_timeout(300)
    pg.keyboard.press("2")           # quick answer 2
    pg.wait_for_selector("#tv-light .rw.no", timeout=3000)
    check(pg.evaluate("window.picked") == 1, "lite: digit 2 picks the second answer")
    check("Мимо" in pg.locator("#tv-light .pn").inner_text() and pg.locator("#tv-light .rw.ok").count() == 1, "lite: result shows wrong + right answers")
    check("Следующий трек" in pg.locator("#tv-light .br").text_content(), "lite: the site's «next» label")
    shot(pg, "lite-result")
    pg.keyboard.press("Enter")
    pg.wait_for_timeout(400)
    check(pg.evaluate("window.nextClicks") == 1 and pg.locator("#tv-light .rw.no").count() == 0, "lite: OK -> next track")
    back(pg)
    check(sent(pg, "back"), "lite: Back -> shell back")
    pg.close()

    # ---- fallback mode (no screen of ours): frame, zoom, links through the shell
    pg = page_new()
    pg.goto("https://songless.ru/battle")
    inject(pg)
    pg.wait_for_timeout(600)
    check(pg.evaluate("document.documentElement.style.zoom") == "1.5", "fallback: page zoomed ×1.5")
    pg.wait_for_function("(function(){var r=document.querySelector('.tv-ring');return r&&r.style.display==='block'})()", timeout=3000)
    check(True, "fallback: focus frame shown")
    pg.keyboard.press("ArrowUp")
    if pg.evaluate("(window.__tv.spatial.cur||{}).id") != "prof":
        pg.keyboard.press("ArrowRight")
    check(pg.evaluate("(window.__tv.spatial.cur||{}).id") == "prof", "fallback: arrows move the frame to the «Профиль» link")
    pg.keyboard.press("Enter")
    navs = sent(pg, "nav")
    check(navs and navs[-1]["url"] == "https://songless.ru/profile", "fallback: a site link goes through the shell: %s" % (navs[-1]["url"] if navs else "none"))
    pg.evaluate("window.goAway()")
    pg.wait_for_timeout(300)
    navs = sent(pg, "nav")
    check(navs and navs[-1]["url"] == "https://songless.ru/play?mode=daily" and pg.url.endswith("/battle"),
          "fallback: the site's own hard navigation is handed to the shell")
    shot(pg, "fallback")
    pg.close()

    # ---- a page of another site (sign-in): no app screens, only the frame
    pg = page_new()
    pg.goto("https://oauth.yandex.ru/")
    inject(pg)
    pg.wait_for_timeout(600)
    check(pg.locator("#tv-home").count() == 0, "foreign site: the app menu is not drawn over it")
    pg.close()

    # ---- queue for the shell when the bridge object is missing
    pg = page_new()
    pg.goto("https://songless.ru/battle")
    pg.evaluate("delete window.tvshell")
    inject(pg)
    pg.wait_for_timeout(300)
    back(pg)
    q = pg.evaluate("window.__tvDrain()")
    check(q.startswith("[") and '"action":"back"' in q and pg.evaluate("window.__tvDrain()") == "1", "bridge missing -> messages wait in the queue for the shell")
    pg.close()


if __name__ == "__main__":
    sys.exit(main())

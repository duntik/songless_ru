#!/usr/bin/env python3
"""Собирает dist/Songless.wgt из каталога src/.

Склеивает скрипты из src/, вставляет их в загрузчик index.html
и упаковывает всё вместе с config.xml и иконкой в .wgt (обычный zip).
"""
import json
import os
import sys
import zipfile

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, "src")
DIST = os.path.join(ROOT, "dist")
# Порядок важен: ядро, затем то, что от него зависит, экраны, и в конце запуск.
SCRIPTS = [
    "app/core.js",
    "app/site.js",
    "app/ui.js",
    "app/spatial.js",
    "app/screens/game.js",
    "app/screens/light.js",
    "app/screens/home.js",
    "app/screens/artists.js",
    "app/screens/leaders.js",
    "app/main.js",
]
STYLES = ["styles/base.css", "styles/browse.css", "styles/game.css", "styles/light.css"]
MARK = "/*__TVJS__*/"


def read(name):
    with open(os.path.join(SRC, name), encoding="utf-8") as f:
        return f.read()


def icon():
    with open(os.path.join(SRC, "icon.png"), "rb") as f:
        return f.read()


def bundle():
    """Один скрипт: стили строкой + все модули. Повторный запуск на той же странице ничего не делает."""
    css = "\n".join(read(s) for s in STYLES)
    parts = ["(function(){", "if(window.__tv)return;"]
    parts += [read(s) for s in SCRIPTS[:1]]
    parts.append("window.__tv.cssText=" + json.dumps(css, ensure_ascii=False) + ";")
    parts += [read(s) for s in SCRIPTS[1:]]
    parts.append("})();")
    return "\n".join(parts)


def main():
    code = bundle()
    if "</script" in code.lower():
        sys.exit("В скриптах не должно быть строки </script — она сломает загрузчик.")
    html = read("loader.html")
    if html.count(MARK) != 1:
        sys.exit("В src/loader.html должна быть ровно одна метка " + MARK)
    html = html.replace(MARK, code)
    # --debug http://адрес:порт — куда слать журнал; без флага отладка выключена.
    debug = sys.argv[sys.argv.index("--debug") + 1] if "--debug" in sys.argv else ""
    html = html.replace("/*__DBG__*/", debug)

    os.makedirs(DIST, exist_ok=True)
    with open(os.path.join(DIST, "bundle.js"), "w", encoding="utf-8") as f:
        f.write(code)
    out = os.path.join(DIST, "Songless.wgt")
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("config.xml", read("config.xml"))
        z.writestr("icon.png", icon())
        z.writestr("index.html", html)
    print("Готово: %s (%d байт)" % (out, os.path.getsize(out)))


if __name__ == "__main__":
    main()

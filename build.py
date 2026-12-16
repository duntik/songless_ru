#!/usr/bin/env python3
"""Собирает dist/Songless.wgt из каталога src/.

Склеивает скрипты из src/, вставляет их в загрузчик index.html
и упаковывает всё вместе с config.xml и иконкой в .wgt (обычный zip).
"""
import os
import sys
import zipfile

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, "src")
DIST = os.path.join(ROOT, "dist")
PARTS = ["tv.js", "game.js", "light.js", "menu.js", "pages.js"]
MARK = "/*__TVJS__*/"


def read(name):
    with open(os.path.join(SRC, name), encoding="utf-8") as f:
        return f.read()


def icon():
    with open(os.path.join(SRC, "icon.png"), "rb") as f:
        return f.read()


def main():
    code = "\n".join(read(p) for p in PARTS)
    if "</script" in code.lower():
        sys.exit("В скриптах не должно быть строки </script — она сломает загрузчик.")
    html = read("index.html")
    if html.count(MARK) != 1:
        sys.exit("В src/index.html должна быть ровно одна метка " + MARK)
    html = html.replace(MARK, code)

    os.makedirs(DIST, exist_ok=True)
    out = os.path.join(DIST, "Songless.wgt")
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("config.xml", read("config.xml"))
        z.writestr("icon.png", icon())
        z.writestr("index.html", html)
    print("Готово: %s (%d байт)" % (out, os.path.getsize(out)))


if __name__ == "__main__":
    main()

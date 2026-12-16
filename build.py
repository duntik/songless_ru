#!/usr/bin/env python3
"""Собирает dist/Songless.wgt из каталога src/.

Склеивает tv.js + game.js + menu.js, вставляет их в загрузчик index.html
и упаковывает всё вместе с config.xml и иконкой в .wgt (обычный zip).
Иконка в репозитории не хранится: при сборке она скачивается с songless.ru
(или берётся готовая src/icon.png, если она уже лежит рядом).
"""
import os
import sys
import urllib.request
import zipfile

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, "src")
DIST = os.path.join(ROOT, "dist")
ICON_URL = "https://songless.ru/icon-512.png"
PARTS = ["tv.js", "game.js", "menu.js"]
MARK = "/*__TVJS__*/"


def read(name):
    with open(os.path.join(SRC, name), encoding="utf-8") as f:
        return f.read()


def icon():
    path = os.path.join(SRC, "icon.png")
    if os.path.exists(path):
        with open(path, "rb") as f:
            return f.read()
    print("Скачиваю иконку:", ICON_URL)
    req = urllib.request.Request(ICON_URL, headers={"User-Agent": "Mozilla/5.0"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.read()
    except Exception as e:  # noqa: BLE001
        sys.exit(
            "Не удалось скачать иконку (%s). Положите свою картинку 512x512 "
            "в src/icon.png и запустите сборку ещё раз." % e
        )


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

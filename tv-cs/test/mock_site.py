#!/usr/bin/env python3
"""A stand-in for songless.ru for the tests: the three API calls the menu uses, cover images, and counters.

    python3 mock_site.py <port>

GET /api/playlists/catalog?sort=..&kind=..&q=..&cursor=..   30 playlists per page, 3 pages
GET /api/artists                                            300 artists
GET /api/leaderboard                                        four tables
GET /cover/<n>.png                                          a small PNG
GET /_stats  -> {"path": hits}       GET /_down?on=1|0  -> answer 503 to everything (site down)
"""
import json
import struct
import sys
import zlib
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 9101
BASE = "http://127.0.0.1:%d" % PORT
STATS = {}
DOWN = {"on": False}


def png(n):
    w = h = 8
    r, g, b = (n * 47) % 256, (n * 91) % 256, (n * 23) % 256
    raw = b"".join(b"\x00" + bytes([r, g, b]) * w for _ in range(h))
    def chunk(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")


def catalog(q):
    sort = q.get("sort", ["trending"])[0]
    kind = q.get("kind", [None])[0]
    text = q.get("q", [""])[0].lower()
    page = int(q.get("cursor", ["0"])[0] or 0)
    items = []
    for i in range(90):
        name = "Плейлист %s %d" % (sort, i + 1)
        if kind:
            name += " " + kind
        if text and text not in name.lower():
            continue
        items.append({
            "id": "pl%d" % (i + 1), "name": name, "author": "автор%d" % (i % 7),
            "trackCount": 10 + i, "uniquePlayers": 1000 * i + 7,
            "covers": [BASE + "/cover/%d.png" % (i * 4 + k) for k in range(4 if i % 2 == 0 else 1)],
        })
    chunk = items[page * 30:(page + 1) * 30]
    nxt = str(page + 1) if (page + 1) * 30 < len(items) else None
    return {"playlists": chunk, "nextCursor": nxt, "total": len(items)}


def artists():
    a = []
    for i in range(300):
        nm = ("Артист %d" % (i + 1)) if i % 3 else ("Artist %d" % (i + 1))
        a.append({"yandexId": str(1000 + i), "name": nm, "avatarUrl": BASE + "/cover/%d.png" % (500 + i),
                  "trackCount": i + 1, "language": "en" if i % 3 == 0 else "ru", "searchString": nm.lower()})
    return {"artists": a}


def leaderboard():
    def t(k):
        return [{"username": "%s_игрок%d" % (k, i + 1), "photoUrl": "/avatar/%d.png" % i if i % 2 else None, "score": 100000 - i * 997} for i in range(25)]
    return {"duels": t("d"), "levels": t("l"), "streaks": t("s"), "predictors": []}


class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def send(self, code, body, ctype="application/json; charset=utf-8"):
        if isinstance(body, (dict, list)):
            body = json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        u = urlparse(self.path)
        q = parse_qs(u.query)
        if u.path == "/_stats":
            return self.send(200, STATS)
        if u.path == "/_down":
            DOWN["on"] = q.get("on", ["1"])[0] == "1"
            return self.send(200, {"down": DOWN["on"]})
        key = u.path + ("?" + u.query if u.query else "")
        STATS[key] = STATS.get(key, 0) + 1
        STATS["ua"] = self.headers.get("User-Agent", "")
        if DOWN["on"]:
            return self.send(503, b"down", "text/plain")
        if u.path == "/api/playlists/catalog":
            return self.send(200, catalog(q))
        if u.path == "/api/artists":
            return self.send(200, artists())
        if u.path == "/api/leaderboard":
            return self.send(200, leaderboard())
        if u.path.startswith("/cover/") or u.path.startswith("/avatar/"):
            n = int(u.path.rsplit("/", 1)[1].split(".")[0])
            return self.send(200, png(n), "image/png")
        return self.send(404, {"error": "not_found"})


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()

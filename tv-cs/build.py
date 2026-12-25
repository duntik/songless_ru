#!/usr/bin/env python3
"""Make the C# (.NET) project of Songless for Samsung TVs in tv-cs/build/.

    python3 tv-cs/build.py            -> tv-cs/build/  (then: dotnet build tv-cs/build/Songless.csproj -c Release)
    python3 tv-cs/build.py --web-only -> only tv-cs/build/res/web (tv.js + menu.html), for the tests

The project = src/*.cs (the shell) + res/web/menu.html + res/web/tv.js (all of web/app and web/styles in one
script, the same code the shell puts into songless.ru pages) + the icon. Building the .tpk needs .NET 8 and
Tizen.NET.Sdk from nuget.org; the GitHub workflow .github/workflows/tv-cs-build.yml does it.
"""
import json
import shutil
import sys
from pathlib import Path
from xml.sax.saxutils import escape

HERE = Path(__file__).resolve().parent
WEB = HERE / "web"
OUT = HERE / "build"

APP_ID = "org.duntik.songless"
VERSION = "3.0.0"
NAME_EN = "Songless"
NAME_RU = "Сонглесс"

# Order matters: the core first, then what depends on it, the screens, and the start last.
SCRIPTS = [
    "app/core.js",
    "app/i18n.js",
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

CSPROJ = """<Project Sdk="Tizen.NET.Sdk/1.2.1">
  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>tizen10.0</TargetFramework>
    <AssemblyName>Songless</AssemblyName>
    <RootNamespace>Songless</RootNamespace>
    <TizenNetPackageVersion>10.0.0.17508</TizenNetPackageVersion>
    <LangVersion>latest</LangVersion>
    <Version>{version}</Version>
  </PropertyGroup>
  <ItemGroup>
    <!-- the Tizen 10 reference set has an old System.Text.Json; TVs run .NET 8 -->
    <PackageReference Include="System.Text.Json" Version="8.0.5" />
  </ItemGroup>
</Project>
"""

MANIFEST = """<?xml version="1.0" encoding="utf-8"?>
<manifest package="{pkg}" version="{version}" api-version="7.0" xmlns="http://tizen.org/ns/packages">
  <profile name="tv" />
  <ui-application appid="{pkg}" exec="Songless.dll" type="dotnet" multiple="false" nodisplay="false" taskmanage="true" launch_mode="single">
    <label>{name}</label>
    <label xml:lang="ru-ru">{name_ru}</label>
    <icon>songless.png</icon>
  </ui-application>
  <privileges>
    <privilege>http://tizen.org/privilege/internet</privilege>
    <privilege>http://tizen.org/privilege/network.get</privilege>
    <privilege>http://tizen.org/privilege/tv.inputdevice</privilege>
  </privileges>
</manifest>
"""


def read(rel):
    return (WEB / rel).read_text(encoding="utf-8")


def bundle():
    """One script: the styles as a string + all modules. Running it twice on one page does nothing."""
    css = "\n".join(read(s) for s in STYLES)
    parts = ["(function(){", "if(window.__tv)return;"]
    parts += [read(s) for s in SCRIPTS[:1]]
    parts.append("window.__tv.cssText=" + json.dumps(css, ensure_ascii=False) + ";")
    parts += [read(s) for s in SCRIPTS[1:]]
    parts.append("})();")
    code = "\n".join(parts)
    if "</script" in code.lower():
        sys.exit("The scripts must not contain </script")
    return code


def web(out):
    d = out / "res" / "web"
    d.mkdir(parents=True, exist_ok=True)
    (d / "tv.js").write_text(bundle(), encoding="utf-8")
    html = (WEB / "menu.html").read_text(encoding="utf-8")
    if html.count("/*__TVJS__*/") != 1:
        sys.exit("web/menu.html needs exactly one /*__TVJS__*/")
    (d / "menu.html").write_text(html, encoding="utf-8")
    return d


def main(argv):
    app = (HERE / "src" / "App.cs").read_text(encoding="utf-8")
    if 'Version = "%s"' % VERSION not in app or 'AppId = "%s"' % APP_ID not in app:
        sys.exit("VERSION / APP_ID in build.py and src/App.cs differ")
    if OUT.exists():
        shutil.rmtree(OUT)
    d = web(OUT)
    if "--web-only" in argv:
        print("OK  %s" % d)
        return 0
    for f in sorted((HERE / "src").glob("*.cs")):
        shutil.copy(f, OUT / f.name)
    (OUT / "shared" / "res").mkdir(parents=True)
    shutil.copy(HERE.parent / "src" / "icon.png", OUT / "shared" / "res" / "songless.png")
    (OUT / "Songless.csproj").write_text(CSPROJ.format(version=VERSION), encoding="utf-8")
    (OUT / "tizen-manifest.xml").write_text(MANIFEST.format(
        pkg=APP_ID, version=VERSION, name=escape(NAME_EN), name_ru=escape(NAME_RU)), encoding="utf-8")
    print("OK  %s  (%s «%s» %s, tv.js %d KB)" % (OUT, APP_ID, NAME_RU, VERSION, (d / "tv.js").stat().st_size // 1024))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

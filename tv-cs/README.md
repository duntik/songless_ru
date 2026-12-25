# Songless for Samsung TV — C# version (3.0.0)

An unofficial Samsung TV (Tizen) app for the music-guessing game [songless.ru](https://songless.ru/), rebuilt as a native .NET app. It has the same TV screens as the `.wgt` version 2.1.2, but a different way of running them, so it starts and moves around faster.

Package `org.duntik.songless`, label "Songless" (Russian TV menu: «Сонглесс»). It installs next to the old `.wgt` (`SonglessTV`), so you can compare the two.

## How it works

The app is one full-screen WebView plus a small C# shell around it:

- **The menu, Artists and Champions** come from the app itself, from a little web server inside it (`127.0.0.1:8830`). The shell fetches the playlists, artists and leaderboard from songless.ru itself and keeps them on disk. The menu opens from that cache straight away and the fresh data arrives in the background. With no network you still see the last known menu. Covers are cached on disk too (up to 200 MB).
- **The game (`/play`), online battles and the profile** open straight from songless.ru. The shell puts the app's code (`res/web/tv.js`, the same TV interface as 2.1.2) into each page. Then the game screens drive the site's own player and buttons, as before.
- **A native splash screen** (yellow СОНГЛЕСС) shows on the first frame and on every page change, until the page says it is ready. You never see the plain site flash by.
- **Back** is handled by the shell. It keeps its own list of pages, so Back always goes to the previous screen, and Back from the menu always exits. If a page is still loading or broken, the shell handles Back itself.
- **Page ↔ C#**: the page sends JSON to `window.tvshell.postMessage`. As a backup the messages also wait in a queue (`window.__tvq`) that the shell polls. C# talks to the page with `EvaluateJavaScript`.

If the shell cannot reach the songless.ru API itself (for example the site starts blocking it), the page reports this and the menu opens on songless.ru instead, the same way 2.1.2 does. Nothing else changes.

### Why this design

The old version is a local page that downloads each site page with XHR, writes it into a child window and then fakes the address. That takes a lot of code and is slow: the full site loads and runs under the menu, and the game page needs a real navigation plus polling, with 2.5–3 s fallbacks when something goes wrong. A C# WebView can open songless.ru directly and run our code in it, so all of that goes away.

Rewriting the game itself natively would mean copying the site's private game API and player. That breaks every time the site changes, and it gains little, because the audio is still streamed from the site. So the game stays the site's own page with our screens on top, and only the parts that do not depend on the site's markup moved into the app.

### What got faster

- **Start**: the splash is native and shows at once. The menu is a local page, so songless.ru is not loaded at all, and the menu's data comes from the disk cache (warmed up in the background on every start).
- **The menu itself**: the site's React app no longer runs underneath it.
- **Back to the menu from a game**: a local page with cached data instead of reloading the whole site.
- **Artists and Champions**: fetched in the background at start, so they open with data already there.
- **Covers**: from the disk cache on the next starts.
- **Opening a game**: one ordinary page load. The old version wrote pages into a child window and switched windows, with timeouts of up to 3 s.

The game itself plays exactly as fast as the site does, because it is the site's page.

### Languages

The app's own texts (menu, hints, buttons, on-screen keyboard) are in Russian and English. **Russian is the default**, because songless.ru and its songs are Russian-only. An English interface on top of Russian song titles, site buttons and site pages would look half-translated. Switch with **▲ on the menu tiles → "Язык: Русский" → OK**. The shell remembers the choice. Text read from the site (result buttons, mode name, "Пропустить") stays as the site shows it.

## Controls

| Button | Action |
| --- | --- |
| Arrows | Move |
| OK | Select |
| Back | One step back; on the menu, exit |
| ▲ on the menu tiles | Language |
| Play/Pause | Listen to the clip (if the TV passes the key to the app) |
| Digits 1–4 | Quick answer in Lite |
| Digits, a keyboard | Type the answer in Classic |

## Install

Get `tv-cs/dist/songless.tpk` (the GitHub workflow builds and commits it). Install it with Apps2Samsung, using the desktop app or `apps2samsung-cli install songless.tpk --tv <TV IP>`. The TV must be in Developer Mode. Tested on a Samsung QE65S99HATXXU (Tizen 10, .NET 8). See `TEST_PLAN.md`.

The shell's log is at `http://<TV IP>:8830/log`: open it from a computer on the same network while the app is running. Nothing else on that server can be reached from other devices.

## Build

The workflow `.github/workflows/tv-cs-build.yml` runs on every push to `dev`/`main` that touches `tv-cs/`. It runs the tests, builds the `.tpk` and commits `tv-cs/dist/songless.tpk` and `tv-cs/dist/build.log`. To build by hand (needs .NET 8 and nuget.org):

```sh
python3 tv-cs/build.py
dotnet build tv-cs/build/Songless.csproj -c Release
```

## Files

```
tv-cs/
  build.py            makes the project in tv-cs/build/ (csproj, tizen-manifest.xml, res/web/tv.js, icon)
  src/App.cs          the shell: window, splash, WebView, injection, messages, keys, language
  src/Nav.cs          which address opens where, the Back list
  src/Site.cs         songless.ru API and covers through C#, cache on disk
  src/Http.cs         the local server: menu page, /api, /img, /log
  src/Log.cs          the log
  web/menu.html       the local page for the menu screens
  web/app/            the TV interface (from src/app of 2.1.2): core.js (bridge to C#), i18n.js (texts), site.js,
                      ui.js, spatial.js, screens/*.js
  web/styles/         styles
  test/               tests without a TV (see below)
  dist/               songless.tpk + build.log (from the workflow)
```

`web/` started as a copy of `../src/` (2.1.2) and has these changes: the bridge to the C# shell instead of the loader, texts in two languages, the language chip, covers through the cache, scaling for a window that is not 1920 wide, and a box-sizing fix in Lite. The `.wgt` build in `../src` is unchanged.

## Tests without a TV

```sh
python3 tv-cs/build.py
cd tv-cs/test && dotnet build -c Release && cd stub && dotnet build -c Release && cd ../../..
python3 tv-cs/test/mock_site.py 9101 &          # stand-in for songless.ru
dotnet tv-cs/test/bin/Release/net8.0/ShellTest.dll unit http://127.0.0.1:9101
dotnet tv-cs/test/stub/bin/Release/net8.0/StubCheck.dll tv-cs/build/res
python3 tv-cs/test/web_test.py                  # Playwright, headless Chromium
```

- `ShellTest unit`: the Back list and address rules, and the API cache (fresh, stale with a background refresh, from disk after a restart, site down, one request for many callers, image cache).
- `StubCheck`: the whole shell, `App.cs` included, compiled and run against stand-in Tizen types. It covers injection, the message queue, Back, language, the site falling back to the app menu, and the error screen. It cannot prove the real Tizen API; the GitHub build does that.
- `web_test.py`: the menu, Artists and Champions served by the C# server; Classic and Lite on fake songless.ru pages; the fallback mode, links and the site's own navigation going through the shell, a 4K window, English.

---

# Сонглесс для Samsung TV — версия на C# (3.0.0)

Неофициальное приложение для игры [songless.ru](https://songless.ru/) на телевизорах Samsung (Tizen), теперь как приложение .NET. Экраны для пульта те же, что в `.wgt` 2.1.2, но работают они по-другому, поэтому приложение быстрее запускается и быстрее переходит между экранами.

Пакет `org.duntik.songless`, название «Сонглесс» (в английском меню телевизора — Songless). Ставится рядом со старым `.wgt` (`SonglessTV`), их можно сравнить.

## Как устроено

Один WebView во весь экран и небольшая оболочка на C# вокруг него:

- **Меню, «Артисты» и «Чемпионы»** открываются из самого приложения, с маленького сервера внутри него (`127.0.0.1:8830`). Плейлисты, артистов и рейтинг оболочка сама берёт с songless.ru и хранит на диске. Меню открывается из этого кэша сразу, а свежие данные подтягиваются в фоне. Без сети видно последнее известное меню. Обложки тоже хранятся на диске (до 200 МБ).
- **Игра (`/play`), онлайн-битвы и профиль** открываются прямо с songless.ru. Оболочка вставляет в каждую страницу код приложения (`res/web/tv.js` — тот же интерфейс для пульта, что в 2.1.2), и игровые экраны, как и раньше, управляют плеером и кнопками сайта.
- **Своя заставка** (жёлтое СОНГЛЕСС) видна с первого кадра и при каждом переходе, пока страница не сообщит, что готова. Обычный вид сайта не мелькает.
- **«Назад»** ведёт оболочка. У неё свой список страниц: «Назад» всегда возвращает на предыдущий экран, а из меню всегда выходит из приложения. Если страница ещё грузится или не открылась, «Назад» обрабатывает сама оболочка.
- **Страница ↔ C#**: страница шлёт JSON в `window.tvshell.postMessage`. На всякий случай сообщения ещё и ждут в очереди `window.__tvq`, которую оболочка забирает сама. Из C# в страницу — через `EvaluateJavaScript`.

Если оболочка не может сама достучаться до API songless.ru (например, сайт начнёт её блокировать), страница сообщает об этом, и меню открывается прямо на сайте, как в 2.1.2. Больше ничего не меняется.

### Почему так

Старая версия — локальная страница, которая скачивает каждую страницу сайта через XHR, записывает её в дочернее окно и подменяет адрес. Кода много, и это медленно: под меню грузится и работает весь сайт, а страница игры требует настоящего перехода и опроса, с запасными путями по 2,5–3 с, если что-то пошло не так. WebView в C# может открыть songless.ru напрямую и выполнить в нём наш код, так что всё это больше не нужно.

Переписать саму игру нативно значило бы повторить закрытый API игры и плеер сайта. Такое ломается при каждом изменении сайта и даёт мало: звук всё равно идёт с сайта. Поэтому игра осталась страницей сайта с нашими экранами поверх, а в приложение переехало то, что от вёрстки сайта не зависит.

### Что стало быстрее

- **Запуск**: заставка нативная и видна сразу. Меню — локальная страница, songless.ru при этом не грузится вовсе, а данные меню берутся из кэша на диске (он обновляется в фоне при каждом запуске).
- **Само меню**: под ним больше не работает React-приложение сайта.
- **Возврат в меню из игры**: локальная страница с данными из кэша, а не перезагрузка всего сайта.
- **«Артисты» и «Чемпионы»**: данные скачиваются в фоне при запуске, экраны открываются уже с ними.
- **Обложки**: при следующих запусках берутся с диска.
- **Вход в игру**: одна обычная загрузка страницы. Старая версия записывала страницы в дочернее окно и переключала окна, с ожиданиями до 3 с.

Сама игра идёт ровно с той скоростью, что и на сайте: это его страница.

### Языки

Свои тексты приложения (меню, подсказки, кнопки, экранная клавиатура) есть на русском и английском. **По умолчанию русский**: сайт songless.ru и песни в нём только русские. Английский интерфейс поверх русских названий песен, кнопок и страниц сайта выглядел бы наполовину переведённым. Переключить: **▲ на плитках меню → «Язык: Русский» → OK**. Оболочка запоминает выбор. Надписи, которые приходят с сайта (кнопки результата, название режима, «Пропустить»), остаются такими, как на сайте.

## Управление

| Кнопка | Действие |
| --- | --- |
| Стрелки | Перемещение |
| OK | Выбрать |
| Назад | На шаг назад; из меню — выход |
| ▲ на плитках меню | Язык |
| Play/Pause | Слушать отрывок (если телевизор передаёт кнопку приложению) |
| Цифры 1–4 | Быстрый ответ в «Лайте» |
| Цифры, клавиатура | Ввод ответа в Классике |

## Установка

Файл `tv-cs/dist/songless.tpk` собирает и кладёт в репозиторий сценарий GitHub. Установите его через Apps2Samsung: в программе для компьютера или командой `apps2samsung-cli install songless.tpk --tv <IP телевизора>`. Телевизор должен быть в режиме разработчика. Проверялось на Samsung QE65S99HATXXU (Tizen 10, .NET 8). Что проверить на телевизоре — в `TEST_PLAN.md`.

Журнал оболочки — `http://<IP телевизора>:8830/log`: откройте его с компьютера в той же сети, пока приложение запущено. Больше с других устройств к этому серверу не обратиться.

## Сборка

Сценарий `.github/workflows/tv-cs-build.yml` запускается при каждом пуше в `dev`/`main`, который затрагивает `tv-cs/`. Он прогоняет тесты, собирает `.tpk` и кладёт в репозиторий `tv-cs/dist/songless.tpk` и `tv-cs/dist/build.log`. Собрать вручную (нужны .NET 8 и доступ к nuget.org):

```sh
python3 tv-cs/build.py
dotnet build tv-cs/build/Songless.csproj -c Release
```

## Файлы

```
tv-cs/
  build.py            собирает проект в tv-cs/build/ (csproj, tizen-manifest.xml, res/web/tv.js, иконка)
  src/App.cs          оболочка: окно, заставка, WebView, вставка кода, сообщения, кнопки, язык
  src/Nav.cs          какой адрес где открывать, список «Назад»
  src/Site.cs         API songless.ru и обложки через C#, кэш на диске
  src/Http.cs         локальный сервер: страница меню, /api, /img, /log
  src/Log.cs          журнал
  web/menu.html       локальная страница для экранов меню
  web/app/            интерфейс для пульта (из src/app версии 2.1.2): core.js (связь с C#), i18n.js (тексты),
                      site.js, ui.js, spatial.js, screens/*.js
  web/styles/         стили
  test/               тесты без телевизора (см. ниже)
  dist/               songless.tpk + build.log (из сценария сборки)
```

`web/` — копия `../src/` версии 2.1.2 с такими изменениями: связь с оболочкой на C# вместо загрузчика, тексты на двух языках, переключатель языка, обложки через кэш, масштаб для окна шириной не 1920 и исправленный box-sizing в «Лайте». Сборка `.wgt` из `../src` не менялась.

## Тесты без телевизора

Команды — в английской части выше.

- `ShellTest unit`: список «Назад», правила адресов и кэш API (свежий ответ, устаревший с обновлением в фоне, с диска после перезапуска, сайт недоступен, один запрос на много одновременных, кэш обложек).
- `StubCheck`: вся оболочка вместе с `App.cs`, собранная и запущенная на заменителях типов Tizen. Проверяет вставку кода, очередь сообщений, «Назад», язык, переход сайта на меню приложения и экран ошибки. Настоящий API Tizen так не проверить — это делает сборка на GitHub.
- `web_test.py`: меню, «Артисты» и «Чемпионы» с сервера на C#; Классика и «Лайт» на поддельных страницах songless.ru; запасной режим, ссылки и собственные переходы сайта через оболочку, окно 4K, английский язык.

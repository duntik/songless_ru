// Тексты приложения на русском и английском. Язык хранит оболочка (C#) и передаёт в __tvShell.lang;
// без оболочки (отладка в браузере) — localStorage. По умолчанию русский: сайт и сами песни русские.
// Надписи, которые мы читаем с сайта (кнопки результата, режим в шапке), остаются как на сайте.
(function () {
  var T = window.__tv;
  var DICT = {
    ru: {
      brand: 'СОНГЛЕСС',
      hintSpatial: 'Стрелки — выбор · OK — нажать · Назад — назад',
      langChip: 'Язык: Русский',
      // режимы
      mClassic: 'Классика', mClassicSub: 'Ручной ввод названия трека',
      mLight: 'Лайт', mLightSub: 'Выбор из вариантов ответа',
      mReverse: 'Реверс', mReverseSub: 'Трек играет задом наперёд',
      // меню
      homeHint: 'Стрелки — выбор  ·  OK — открыть  ·  ▲ — язык  ·  Назад — выход',
      tDaily: 'Ежедневный', tDailySub: 'Пять новых треков каждый день',
      tOnline: 'Онлайн', tOnlineSub: 'Битва с другими игроками',
      tArtists: 'Артисты', tArtistsSub: 'Марафон по любимому исполнителю',
      tLeaders: 'Чемпионы', tLeadersSub: 'Таблица лидеров',
      tProfile: 'Профиль', tProfileSub: 'Вход и статистика',
      sTrending: 'Топ за сутки', sTop: 'Популярные', sRating: 'По рейтингу', sNew: 'Новые',
      kAll: 'Все', kMusic: 'Музыка', kPicture: 'Картинки', kEmoji: 'Эмодзи',
      modes: 'Режимы', playlists: 'Плейлисты', searchPlaylist: 'Поиск плейлиста',
      loading: 'Загрузка…', loadFailPl: 'Не удалось загрузить плейлисты', nothing: 'Ничего не найдено',
      players: 'игроков', by: 'от ',
      // артисты
      artistsTitle: 'АРТИСТЫ', artistsHint: 'OK — исполнитель  ·  Play — играть подборку  ·  Назад — в меню',
      playSet: 'Играть подборку', clear: 'Очистить', searchArtist: 'Поиск исполнителя',
      loadingArtists: 'Загрузка исполнителей…', loadFailList: 'Не удалось загрузить список', nobody: 'Никого не найдено',
      pickUpTo: 'Выберите одного или до {0} исполнителей — в игре будут только их треки',
      setOf: 'Подборка ({0}/{1}): ', set: 'Подборка', inGame: 'В игре: ', marathon: 'Марафон по трекам исполнителя',
      remove: 'Убрать из подборки', removeSub: 'Исполнитель больше не будет в игре',
      add: 'Добавить в подборку', addSub: 'Чтобы выбрать ещё исполнителей',
      // чемпионы
      leadersTitle: 'ЧЕМПИОНЫ', leadersHint: 'Стрелки — листать  ·  Назад — в меню',
      lbDuels: 'Рейтинг', lbLevels: 'Уровни', lbStreaks: 'Серии', lbPredictors: 'Прогнозы',
      loadFailLb: 'Не удалось загрузить рейтинг', empty: 'Пока пусто',
      // игра
      points: 'ОЧКИ', listen: '▶ Слушать', listen2: '▶  Слушать', answer: '⌨ Ответить', clipLen: 'длина отрывка',
      gameFoot: '◀ ▶ выбор · OK нажать', gameFootTabs: ' · ▲ треки', gameFootEnd: ' · Play слушать · Назад выход',
      kbLangRu: 'РУС', kbLangEn: 'ENG', kbAbc: 'АБВ', kbNum: '123', kbSpace: 'ПРОБЕЛ', kbBs: '⌫ СТЕРЕТЬ', kbClr: 'ОЧИСТИТЬ',
      panelTitle: 'Название трека или исполнитель', pickTrack: 'Выберите трек ▶',
      typeHint: 'Наберите 2–3 буквы — здесь появятся подсказки. Выберите трек стрелкой вправо и нажмите OK.', searching: 'Ищу…',
      // лайт
      seconds: 'секунд', pickHint: 'Выберите ответ стрелками или цифрами 1–4', listenFirst: 'Нажмите «Слушать», потом выберите ответ',
      miss: 'Мимо', right: 'Верно!', timeUp: 'Время вышло', next: 'Дальше',
      lightFoot: 'Стрелки — выбор  ·  OK — нажать  ·  1–4 — быстрый ответ  ·  Назад — выход'
    },
    en: {
      brand: 'SONGLESS',
      hintSpatial: 'Arrows — move · OK — press · Back — back',
      langChip: 'Language: English',
      mClassic: 'Classic', mClassicSub: 'Type the name of the track',
      mLight: 'Lite', mLightSub: 'Pick one of the answers',
      mReverse: 'Reverse', mReverseSub: 'The track plays backwards',
      homeHint: 'Arrows — move  ·  OK — open  ·  ▲ — language  ·  Back — exit',
      tDaily: 'Daily', tDailySub: 'Five new tracks every day',
      tOnline: 'Online', tOnlineSub: 'Battle other players',
      tArtists: 'Artists', tArtistsSub: 'A marathon of your favourite artist',
      tLeaders: 'Champions', tLeadersSub: 'Leaderboard',
      tProfile: 'Profile', tProfileSub: 'Sign in and stats',
      sTrending: 'Top today', sTop: 'Popular', sRating: 'Top rated', sNew: 'New',
      kAll: 'All', kMusic: 'Music', kPicture: 'Pictures', kEmoji: 'Emoji',
      modes: 'Modes', playlists: 'Playlists', searchPlaylist: 'Search playlists',
      loading: 'Loading…', loadFailPl: 'Could not load the playlists', nothing: 'Nothing found',
      players: 'players', by: 'by ',
      artistsTitle: 'ARTISTS', artistsHint: 'OK — artist  ·  Play — play the selection  ·  Back — menu',
      playSet: 'Play selection', clear: 'Clear', searchArtist: 'Search artists',
      loadingArtists: 'Loading artists…', loadFailList: 'Could not load the list', nobody: 'Nobody found',
      pickUpTo: 'Pick one artist or up to {0} — the game will only use their tracks',
      setOf: 'Selection ({0}/{1}): ', set: 'Selection', inGame: 'In the game: ', marathon: 'A marathon of this artist’s tracks',
      remove: 'Remove from selection', removeSub: 'The artist will not be in the game',
      add: 'Add to selection', addSub: 'To pick more artists',
      leadersTitle: 'CHAMPIONS', leadersHint: 'Arrows — scroll  ·  Back — menu',
      lbDuels: 'Rating', lbLevels: 'Levels', lbStreaks: 'Streaks', lbPredictors: 'Predictions',
      loadFailLb: 'Could not load the leaderboard', empty: 'Nothing here yet',
      points: 'POINTS', listen: '▶ Listen', listen2: '▶  Listen', answer: '⌨ Answer', clipLen: 'clip length',
      gameFoot: '◀ ▶ move · OK press', gameFootTabs: ' · ▲ tracks', gameFootEnd: ' · Play listen · Back exit',
      kbLangRu: 'РУС', kbLangEn: 'ENG', kbAbc: 'АБВ', kbNum: '123', kbSpace: 'SPACE', kbBs: '⌫ DELETE', kbClr: 'CLEAR',
      panelTitle: 'Track name or artist', pickTrack: 'Pick a track ▶',
      typeHint: 'Type 2–3 letters and suggestions appear here. Move right to a track and press OK.', searching: 'Searching…',
      seconds: 'seconds', pickHint: 'Pick an answer with the arrows or 1–4', listenFirst: 'Press “Listen”, then pick an answer',
      miss: 'Wrong', right: 'Correct!', timeUp: 'Time is up', next: 'Next',
      lightFoot: 'Arrows — move  ·  OK — press  ·  1–4 — quick answer  ·  Back — exit'
    }
  };
  T.LANGS = ['ru', 'en'];
  function stored() { try { return localStorage.getItem('tv-lang'); } catch (e) { return null; } }
  var l = (T.shell && T.shell.lang) || stored() || 'ru';
  T.lang = DICT[l] ? l : 'ru';
  T.t = function (k) {
    var s = DICT[T.lang][k]; if (s === undefined) s = DICT.ru[k]; if (s === undefined) return k;
    for (var i = 1; i < arguments.length; i++) s = s.split('{' + (i - 1) + '}').join(String(arguments[i]));
    return s;
  };
  // Сменить язык: оболочка запоминает выбор и перезагружает страницу.
  T.setLang = function (l) {
    if (!DICT[l] || l === T.lang) return;
    try { localStorage.setItem('tv-lang', l); } catch (e) {}
    if (T.shell) T.post({ action: 'lang', lang: l }); else location.reload();
  };
  T.u.tracks = function (n) {
    if (T.lang === 'en') return n + (n === 1 ? ' track' : ' tracks');
    var a = n % 10, b = n % 100;
    return n + ' ' + (a === 1 && b !== 11 ? 'трек' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'трека' : 'треков');
  };
})();

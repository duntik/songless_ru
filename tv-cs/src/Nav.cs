// Куда открывать адрес и что делает «Назад». Без зависимостей от Tizen, чтобы проверять на компьютере.
//
// Адреса в списке «Назад» хранятся в виде сайта (https://songless.ru/...). Страницы, которые приложение
// рисует само целиком (меню, артисты, чемпионы), открываются с локального сервера оболочки, остальное
// (игра, онлайн, профиль) — прямо с сайта. Логика списка та же, что у загрузчика .wgt 2.x.
using System;
using System.Collections.Generic;

namespace Songless
{
    public class Nav
    {
        public const string Site = "https://songless.ru";
        static readonly string[] Own = { "/", "/single", "/playlists", "/artists", "/leaderboard" };

        public string LocalBase;          // http://127.0.0.1:<порт>
        public bool MenuOnSite;           // меню с сайта, если оболочка не может сама получить данные
        readonly List<string> stack = new List<string>();
        string lastUrl; DateTime lastAt = DateTime.MinValue;

        public Nav(string localBase) { LocalBase = localBase.TrimEnd('/'); }

        public int Depth => stack.Count;
        public string Current => stack.Count > 0 ? stack[stack.Count - 1] : Site + "/";
        public IReadOnlyList<string> Stack => stack;

        // Любой адрес (локальный, относительный, сайта) -> адрес сайта; чужие адреса как есть.
        public string Canonical(string url)
        {
            if (string.IsNullOrEmpty(url)) return Site + "/";
            if (url.StartsWith(LocalBase, StringComparison.OrdinalIgnoreCase))
            {
                var rest = url.Substring(LocalBase.Length);
                if (rest.Length > 0 && rest[0] != '/' && rest[0] != '?') return url;   // 127.0.0.1:88300 — не наш
                return Site + (rest.StartsWith("/") ? rest : "/" + rest);
            }
            if (url.StartsWith("/")) return Site + url;
            if (url.StartsWith("http://songless.ru", StringComparison.OrdinalIgnoreCase)) return "https://" + url.Substring(7);
            if (url.StartsWith("https://www.songless.ru", StringComparison.OrdinalIgnoreCase)) return Site + url.Substring(23);
            if (url.Equals(Site, StringComparison.OrdinalIgnoreCase)) return Site + "/";
            return url;
        }

        public static string PathOf(string url)
        {
            try { return new Uri(url).AbsolutePath; } catch { return ""; }
        }

        public static bool IsSite(string url) =>
            url != null && url.StartsWith(Site, StringComparison.OrdinalIgnoreCase) &&
            (url.Length == Site.Length || url[Site.Length] == '/' || url[Site.Length] == '?');

        // Страница, которую приложение рисует целиком само.
        public bool IsOwn(string url)
        {
            var c = Canonical(url);
            if (!IsSite(c)) return false;
            var p = PathOf(c).TrimEnd('/');
            if (p == "") p = "/";
            return Array.IndexOf(Own, p) >= 0;
        }

        // Что реально загрузить в браузер.
        public string Target(string url)
        {
            var c = Canonical(url);
            if (MenuOnSite || !IsOwn(c)) return c;
            return LocalBase + c.Substring(Site.Length);
        }

        public bool IsLocal(string url) => url != null && url.StartsWith(LocalBase + "/", StringComparison.OrdinalIgnoreCase);

        // Начать с меню.
        public string Start()
        {
            stack.Clear();
            stack.Add(Site + "/");
            return Target(Site + "/");
        }

        // Переход по просьбе страницы. null — ничего не делать (повтор того же адреса в течение 2 секунд).
        public string Go(string url, DateTime now)
        {
            var c = Canonical(url);
            if (c == lastUrl && (now - lastAt).TotalMilliseconds < 2000) return null;
            lastUrl = c; lastAt = now;
            // в меню — значит и список «Назад» начинается заново: из меню «Назад» всегда выход
            if (IsOwn(c) && PathOf(c).TrimEnd('/') == "") { stack.Clear(); stack.Add(c); return Target(c); }
            if (stack.Count == 0 || stack[stack.Count - 1] != c) stack.Add(c);
            if (stack.Count > 50) stack.RemoveAt(0);
            return Target(c);
        }

        // Страница сама сменила адрес (без нас): заменить верх списка, не добавляя шаг.
        public void Replace(string url)
        {
            var c = Canonical(url);
            if (stack.Count == 0) stack.Add(c); else stack[stack.Count - 1] = c;
        }

        // «Назад»: адрес для загрузки или null — выйти из приложения.
        public string Back()
        {
            if (stack.Count <= 1) return null;
            stack.RemoveAt(stack.Count - 1);
            lastUrl = null;
            return Target(stack[stack.Count - 1]);
        }
    }
}

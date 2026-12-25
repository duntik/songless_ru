// Tests for the parts of the shell that do not need Tizen.
//   dotnet run -c Release -- unit <upstream>                         Nav + Site cache against mock_site.py
//   dotnet run -c Release -- serve <port> <web dir> <upstream> <cache dir> <lang file>   the menu server for Playwright
using System;
using System.IO;
using System.Linq;
using System.Net.Http;
using System.Threading;
using System.Threading.Tasks;

namespace Songless
{
    public static class Program
    {
        static int fails;
        static void Check(bool ok, string what) { Console.WriteLine((ok ? "ok   " : "FAIL ") + what); if (!ok) fails++; }

        public static int Main(string[] a)
        {
            if (a.Length > 0 && a[0] == "serve") return Serve(a);
            if (a.Length > 0 && a[0] == "unit") return Unit(a.Length > 1 ? a[1] : "http://127.0.0.1:9101");
            Console.Error.WriteLine("usage: unit <upstream> | serve <port> <web dir> <upstream> <cache dir> <lang file>");
            return 2;
        }

        static int Serve(string[] a)
        {
            Log.Echo = true;
            int port = int.Parse(a[1]);
            Http.WebDir = a[2];
            Site.Base = a[3].TrimEnd('/');
            Site.CacheDir = a[4];
            var langFile = a[5];
            Http.Version = "test";
            Http.ShellInfo = () =>
            {
                var lang = File.Exists(langFile) ? File.ReadAllText(langFile).Trim() : "ru";
                return "{\"local\":\"" + Http.LocalBase + "\",\"site\":\"" + Site.Base + "\",\"lang\":\"" + lang + "\",\"version\":\"test\",\"debug\":false}";
            };
            if (!Http.Start(port, 1)) { Console.Error.WriteLine("cannot listen: " + Http.Error); return 1; }
            Task.Run(() => Site.Prefetch());
            Console.WriteLine("serving on " + Http.Port);
            Thread.Sleep(Timeout.Infinite);
            return 0;
        }

        static string Get(HttpClient c, string url, out string xcache, out int status)
        {
            var r = c.GetAsync(url).Result;
            status = (int)r.StatusCode;
            xcache = r.Headers.TryGetValues("X-Cache", out var v) ? v.First() : "";
            return r.Content.ReadAsStringAsync().Result;
        }

        static int Unit(string upstream)
        {
            // ---------------- Nav
            var n = new Nav("http://127.0.0.1:8830");
            var t0 = new DateTime(2026, 1, 1);
            Check(n.Start() == "http://127.0.0.1:8830/", "start = local menu");
            Check(n.Canonical("http://127.0.0.1:8830/artists") == "https://songless.ru/artists", "local -> site url");
            Check(n.Canonical("/play?mode=daily") == "https://songless.ru/play?mode=daily", "relative -> site url");
            Check(n.Canonical("https://www.songless.ru/battle") == "https://songless.ru/battle", "www -> site url");
            Check(n.Canonical("http://songless.ru/") == "https://songless.ru/", "http -> https");
            Check(n.Canonical("http://127.0.0.1:88300/x") == "http://127.0.0.1:88300/x", "other port is not ours");
            Check(n.Canonical("https://oauth.yandex.ru/x") == "https://oauth.yandex.ru/x", "foreign url as is");
            Check(n.IsOwn("https://songless.ru/") && n.IsOwn("https://songless.ru/artists/") && n.IsOwn("https://songless.ru/leaderboard?x=1"), "own pages");
            Check(!n.IsOwn("https://songless.ru/play?mode=daily") && !n.IsOwn("https://songless.ru/battle") && !n.IsOwn("https://songless.ru.evil.com/"), "not own pages");
            Check(n.Target("https://songless.ru/artists") == "http://127.0.0.1:8830/artists", "own page -> local");
            Check(n.Target("http://127.0.0.1:8830/play?mode=daily&light=1") == "https://songless.ru/play?mode=daily&light=1", "game -> site");
            Check(n.Go("http://127.0.0.1:8830/artists", t0) == "http://127.0.0.1:8830/artists", "go artists");
            Check(n.Go("http://127.0.0.1:8830/artists", t0.AddMilliseconds(500)) == null, "same url within 2 s ignored");
            Check(n.Go("/play?mode=infinite&artists=1", t0.AddSeconds(3)) == "https://songless.ru/play?mode=infinite&artists=1", "go game");
            Check(n.Depth == 3, "list: menu > artists > game");
            Check(n.Back() == "http://127.0.0.1:8830/artists", "back -> artists");
            Check(n.Go("/play?mode=infinite&artists=1", t0.AddSeconds(3.5)) != null, "same url again right after Back is allowed");
            n.Replace("https://songless.ru/play?mode=infinite&artists=1&r=2");
            Check(n.Current.EndsWith("&r=2") && n.Depth == 3, "replace keeps depth");
            Check(n.Go("https://songless.ru/", t0.AddSeconds(9)) == "http://127.0.0.1:8830/" && n.Depth == 1, "going to the menu resets the list");
            Check(n.Back() == null, "back from the menu = exit");
            n.MenuOnSite = true;
            Check(n.Target("https://songless.ru/artists") == "https://songless.ru/artists", "menu on site when the shell cannot get data");

            // ---------------- Site cache
            var dir = Path.Combine(Path.GetTempPath(), "songless-unit-" + Guid.NewGuid().ToString("N").Substring(0, 6));
            Site.Base = upstream.TrimEnd('/');
            Site.CacheDir = dir;
            var now = DateTime.UtcNow;
            Site.Now = () => now;
            var hc = new HttpClient();
            hc.GetAsync(upstream + "/_down?on=0").Wait();
            int Hits(string key) { var s = hc.GetStringAsync(upstream + "/_stats").Result; var i = s.IndexOf("\"" + key + "\": "); return i < 0 ? 0 : int.Parse(new string(s.Substring(i + key.Length + 4).TakeWhile(char.IsDigit).ToArray())); }

            const string cat = "/api/playlists/catalog?sort=top";
            int h0 = Hits(cat);
            var r1 = Site.Api(cat);
            Check(r1.Status == 200 && r1.Source == "miss" && r1.Body.Length > 100, "first catalog request goes to the site");
            var r2 = Site.Api(cat);
            Check(r2.Source == "hit" && Hits(cat) == h0 + 1, "second one comes from memory");
            Check(File.Exists(Path.Combine(dir, "api", Directory.GetFiles(Path.Combine(dir, "api")).Select(Path.GetFileName).First())), "stored on disk");

            now = now.AddMinutes(10);   // older than fresh (5 min), still usable (7 days)
            var r3 = Site.Api(cat);
            Check(r3.Source == "stale", "stale answer returned at once");
            Thread.Sleep(800);
            Check(Hits(cat) == h0 + 2, "…and refreshed in the background");
            Check(Site.Api(cat).Source == "hit", "after the refresh it is fresh again");

            // a new start: memory is empty, disk is not
            typeof(Site).GetField("Mem", System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Static).GetValue(null)
                .GetType().GetMethod("Clear").Invoke(typeof(Site).GetField("Mem", System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Static).GetValue(null), null);
            Check(Site.Api(cat).Source == "hit", "after a restart the answer comes from disk");

            // site down
            hc.GetAsync(upstream + "/_down?on=1").Wait();
            now = now.AddDays(30);
            var r4 = Site.Api(cat);
            Check(r4.Status == 200 && r4.Source == "offline", "site down, old answer -> shown anyway");
            var r5 = Site.Api("/api/playlists/catalog?sort=new");
            Check(r5.Status == 502, "site down, nothing cached -> 502 (the page then asks for the site menu)");
            var r6 = Site.Api("/api/playlists/catalog?sort=top&cursor=1");
            Check(r6.Status == 502, "pages after the first are not served stale");
            hc.GetAsync(upstream + "/_down?on=0").Wait();

            // one request for many callers
            const string art = "/api/artists";
            int a0 = Hits(art);
            var tasks = Enumerable.Range(0, 6).Select(_ => Task.Run(() => Site.Api(art))).ToArray();
            Task.WaitAll(tasks);
            Check(tasks.All(x => x.Result.Status == 200) && Hits(art) == a0 + 1, "6 parallel requests -> 1 to the site (" + (Hits(art) - a0) + ")");
            Check(Site.Policy("/api/other").fresh == TimeSpan.Zero, "unknown API is not cached");

            // images
            var img = upstream + "/cover/5.png";
            var i1 = Site.Image(img); var i2 = Site.Image(img);
            Check(i1.Status == 200 && i1.Type == "image/png" && i1.Source == "miss" && i2.Source == "hit", "cover cached on disk");
            Check(Site.Image("file:///etc/passwd").Status == 400, "only http(s) images");
            Site.ImageCacheMax = 1;   // byte: everything is over the limit
            Site.TrimImages();
            Check(!Directory.GetFiles(Path.Combine(dir, "img")).Any(f => !f.EndsWith(".t")), "image cache trimmed");

            Check(Http.QueryValue("u=https%3A%2F%2Fa.b%2Fc%3Fd%3D1&x=2", "u") == "https://a.b/c?d=1", "query parsing");

            try { Directory.Delete(dir, true); } catch { }
            Console.WriteLine(fails == 0 ? "ALL OK" : fails + " FAILED");
            return fails == 0 ? 0 : 1;
        }
    }
}

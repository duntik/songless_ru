// Запросы к songless.ru из C#: API для меню (плейлисты, артисты, рейтинг) и картинки обложек.
//
// Ответы API лежат в памяти и на диске. Свежий ответ отдаётся сразу; устаревший, но ещё годный — тоже
// сразу, а в фоне приходит новый (к следующему открытию). Без сети меню показывает последний известный
// ответ. Обложки хранятся на диске без срока, общий объём ограничен.
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Threading.Tasks;

namespace Songless
{
    public class Reply
    {
        public int Status = 200;
        public string Type = "application/json; charset=utf-8";
        public byte[] Body = new byte[0];
        public string Source = "";      // hit | stale | miss | offline | pass | error
        public static Reply Error(int status, string code) => new Reply
        {
            Status = status, Source = "error",
            Body = Encoding.UTF8.GetBytes("{\"ok\":false,\"error\":\"" + code + "\"}")
        };
    }

    public static class Site
    {
        public static string Base = Nav.Site;
        public static string CacheDir;                 // <data>/cache
        public static string UserAgent = "Mozilla/5.0 (SMART-TV; LINUX; Tizen 10.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 TV Safari/537.36";
        public static long ImageCacheMax = 200L << 20; // 200 МБ
        public static Func<DateTime> Now = () => DateTime.UtcNow;

        static HttpClient http;
        static readonly object Gate = new object();
        static readonly Dictionary<string, Entry> Mem = new Dictionary<string, Entry>();
        static readonly Dictionary<string, Task<Entry>> Inflight = new Dictionary<string, Task<Entry>>();

        class Entry { public byte[] Body; public DateTime At; public string Type; }

        // Сколько ответ считается свежим и сколько ещё годен, если сеть не ответила / пока идёт обновление.
        public static (TimeSpan fresh, TimeSpan usable) Policy(string pathAndQuery)
        {
            string path = pathAndQuery.Split('?')[0];
            bool paged = pathAndQuery.Contains("cursor=") || pathAndQuery.Contains("q=");
            switch (path)
            {
                case "/api/playlists/catalog":
                    return paged ? (TimeSpan.FromMinutes(5), TimeSpan.Zero) : (TimeSpan.FromMinutes(5), TimeSpan.FromDays(7));
                case "/api/artists": return (TimeSpan.FromHours(6), TimeSpan.FromDays(30));
                case "/api/leaderboard": return (TimeSpan.FromMinutes(2), TimeSpan.FromDays(1));
                default: return (TimeSpan.Zero, TimeSpan.Zero);
            }
        }

        static HttpClient Client()
        {
            if (http != null) return http;
            lock (Gate)
            {
                if (http == null)
                {
                    // HttpClientHandler, а не SocketsHttpHandler: справочный набор Tizen может быть старше .NET Core
                    var h = new HttpClientHandler { AutomaticDecompression = DecompressionMethods.GZip | DecompressionMethods.Deflate };
                    try { h.MaxConnectionsPerServer = 8; } catch { }
                    var c = new HttpClient(h) { Timeout = TimeSpan.FromSeconds(15) };
                    http = c;
                }
            }
            return http;
        }

        static HttpRequestMessage Request(string url, string accept)
        {
            var m = new HttpRequestMessage(HttpMethod.Get, url);
            m.Headers.TryAddWithoutValidation("User-Agent", UserAgent);
            m.Headers.TryAddWithoutValidation("Accept", accept);
            m.Headers.TryAddWithoutValidation("Accept-Language", "ru-RU,ru;q=0.9,en;q=0.8");
            m.Headers.TryAddWithoutValidation("Referer", Base + "/");
            return m;
        }

        static string Hash(string s)
        {
            using (var sha = SHA1.Create())
                return string.Concat(sha.ComputeHash(Encoding.UTF8.GetBytes(s)).Select(b => b.ToString("x2")));
        }

        static string ApiFile(string key) => CacheDir == null ? null : Path.Combine(CacheDir, "api", Hash(key) + ".json");

        static Entry Load(string key)
        {
            lock (Gate) { if (Mem.TryGetValue(key, out var e)) return e; }
            var f = ApiFile(key);
            try
            {
                if (f != null && File.Exists(f))
                {
                    var e = new Entry { Body = File.ReadAllBytes(f), At = File.GetLastWriteTimeUtc(f), Type = "application/json; charset=utf-8" };
                    lock (Gate) Mem[key] = e;
                    return e;
                }
            }
            catch (Exception ex) { Log.Write("cache read: " + ex.Message); }
            return null;
        }

        static void Store(string key, Entry e)
        {
            lock (Gate) Mem[key] = e;
            var f = ApiFile(key);
            if (f == null) return;
            try
            {
                Directory.CreateDirectory(Path.GetDirectoryName(f));
                var tmp = f + ".tmp";
                File.WriteAllBytes(tmp, e.Body);
                File.SetLastWriteTimeUtc(tmp, e.At);
                MoveOver(tmp, f);
            }
            catch (Exception ex) { Log.Write("cache write: " + ex.Message); }
        }

        static void MoveOver(string from, string to)
        {
            if (File.Exists(to)) File.Delete(to);
            File.Move(from, to);
        }

        static bool LooksJson(byte[] b)
        {
            foreach (var x in b) { if (x == ' ' || x == '\n' || x == '\r' || x == '\t' || x == 0xEF || x == 0xBB || x == 0xBF) continue; return x == '{' || x == '['; }
            return false;
        }

        // Один запрос на адрес, даже если его попросили несколько раз одновременно.
        static Task<Entry> Fetch(string key)
        {
            lock (Gate)
            {
                if (Inflight.TryGetValue(key, out var t)) return t;
                t = Task.Run(async () =>
                {
                    var sw = System.Diagnostics.Stopwatch.StartNew();
                    try
                    {
                        using (var resp = await Client().SendAsync(Request(Base + key, "application/json, text/plain, */*")).ConfigureAwait(false))
                        {
                            var body = await resp.Content.ReadAsByteArrayAsync().ConfigureAwait(false);
                            Log.Write("api " + key + " -> " + (int)resp.StatusCode + " " + body.Length + " B, " + sw.ElapsedMilliseconds + " ms");
                            if (!resp.IsSuccessStatusCode || !LooksJson(body)) return null;
                            var e = new Entry { Body = body, At = Now(), Type = "application/json; charset=utf-8" };
                            Store(key, e);
                            return e;
                        }
                    }
                    catch (Exception ex) { Log.Write("api " + key + ": " + ex.GetBaseException().Message + " (" + sw.ElapsedMilliseconds + " ms)"); return null; }
                    finally { lock (Gate) Inflight.Remove(key); }
                });
                Inflight[key] = t;
                return t;
            }
        }

        // GET /api/... от страницы меню.
        public static Reply Api(string pathAndQuery)
        {
            var (fresh, usable) = Policy(pathAndQuery);
            if (fresh == TimeSpan.Zero) return Pass(pathAndQuery);
            var old = Load(pathAndQuery);
            var age = old == null ? TimeSpan.MaxValue : Now() - old.At;
            if (old != null && age < fresh) return Make(old, "hit");
            if (old != null && age < usable) { _ = Fetch(pathAndQuery); return Make(old, "stale"); }
            Entry got = null;
            try { got = Fetch(pathAndQuery).GetAwaiter().GetResult(); } catch { }
            if (got != null) return Make(got, "miss");
            if (old != null) return Make(old, "offline");
            return Reply.Error(502, "upstream");
        }

        static Reply Make(Entry e, string src) => new Reply { Body = e.Body, Type = e.Type, Source = src };

        // Остальные GET /api/... — без кэша.
        static Reply Pass(string pathAndQuery)
        {
            try
            {
                using (var resp = Client().SendAsync(Request(Base + pathAndQuery, "application/json, */*")).GetAwaiter().GetResult())
                {
                    return new Reply
                    {
                        Status = (int)resp.StatusCode, Source = "pass",
                        Type = resp.Content.Headers.ContentType?.ToString() ?? "application/json; charset=utf-8",
                        Body = resp.Content.ReadAsByteArrayAsync().GetAwaiter().GetResult()
                    };
                }
            }
            catch (Exception ex) { Log.Write("api " + pathAndQuery + ": " + ex.GetBaseException().Message); return Reply.Error(502, "upstream"); }
        }

        // Подкачать в фоне то, что понадобится первым: каталог на главной, артистов, рейтинг.
        public static void Prefetch()
        {
            foreach (var k in new[] { "/api/playlists/catalog?sort=trending", "/api/artists", "/api/leaderboard" })
            {
                var (fresh, _) = Policy(k);
                var e = Load(k);
                if (e == null || Now() - e.At >= fresh) _ = Fetch(k);
            }
        }

        // ------------------------------------------------------------ картинки
        public static bool ImageAllowed(string url)
        {
            if (!Uri.TryCreate(url, UriKind.Absolute, out var u)) return false;
            return u.Scheme == "https" || u.Scheme == "http";
        }

        static string ImgFile(string url) => CacheDir == null ? null : Path.Combine(CacheDir, "img", Hash(url));

        public static Reply Image(string url)
        {
            if (!ImageAllowed(url)) return Reply.Error(400, "bad_url");
            var f = ImgFile(url);
            try
            {
                if (f != null && File.Exists(f) && File.Exists(f + ".t"))
                {
                    try { File.SetLastAccessTimeUtc(f, Now()); } catch { }
                    return new Reply { Body = File.ReadAllBytes(f), Type = File.ReadAllText(f + ".t"), Source = "hit" };
                }
            }
            catch (Exception ex) { Log.Write("img read: " + ex.Message); }
            try
            {
                using (var resp = Client().SendAsync(Request(url, "image/avif,image/webp,image/*,*/*;q=0.8")).GetAwaiter().GetResult())
                {
                    var type = resp.Content.Headers.ContentType?.ToString() ?? "image/jpeg";
                    var body = resp.Content.ReadAsByteArrayAsync().GetAwaiter().GetResult();
                    if (!resp.IsSuccessStatusCode || !type.StartsWith("image/") || body.Length > (8 << 20))
                        return new Reply { Status = resp.IsSuccessStatusCode ? 502 : (int)resp.StatusCode, Body = new byte[0], Type = "text/plain", Source = "error" };
                    if (f != null)
                    {
                        try
                        {
                            Directory.CreateDirectory(Path.GetDirectoryName(f));
                            File.WriteAllBytes(f + ".tmp", body); MoveOver(f + ".tmp", f);
                            File.WriteAllText(f + ".t", type);
                        }
                        catch (Exception ex) { Log.Write("img write: " + ex.Message); }
                    }
                    return new Reply { Body = body, Type = type, Source = "miss" };
                }
            }
            catch (Exception ex) { Log.Write("img " + url + ": " + ex.GetBaseException().Message); return new Reply { Status = 502, Body = new byte[0], Type = "text/plain", Source = "error" }; }
        }

        // При запуске: если обложек больше лимита, удалить самые давние до 3/4 лимита.
        public static void TrimImages()
        {
            try
            {
                if (CacheDir == null) return;
                var dir = new DirectoryInfo(Path.Combine(CacheDir, "img"));
                if (!dir.Exists) return;
                var files = dir.GetFiles().Where(x => !x.Name.EndsWith(".t") && !x.Name.EndsWith(".tmp")).ToList();
                long total = files.Sum(x => x.Length);
                if (total <= ImageCacheMax) return;
                foreach (var x in files.OrderBy(x => x.LastAccessTimeUtc > x.LastWriteTimeUtc ? x.LastAccessTimeUtc : x.LastWriteTimeUtc))
                {
                    if (total <= ImageCacheMax * 3 / 4) break;
                    total -= x.Length;
                    try { x.Delete(); File.Delete(x.FullName + ".t"); } catch { }
                }
                Log.Write("image cache trimmed to " + (total >> 20) + " MB");
            }
            catch (Exception ex) { Log.Write("trim: " + ex.Message); }
        }
    }
}

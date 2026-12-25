// Маленький HTTP-сервер оболочки (поток на соединение, Connection: close).
//   /  /single  /playlists  /artists  /leaderboard   страница меню (res/web/menu.html) с кодом приложения внутри
//   /tv.js                                            код приложения (то же, что оболочка вставляет на сайт)
//   /api/...                                          API songless.ru через Site (кэш на диске)
//   /img?u=<адрес>                                    обложка через кэш на диске
//   /log  /health                                     журнал и проверка; единственное, что доступно с других устройств
//   всё остальное                                     302 на тот же адрес songless.ru
using System;
using System.Collections.Generic;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Threading;

namespace Songless
{
    public static class Http
    {
        public static int Port;
        public static string WebDir, Error;
        public static Func<string> ShellInfo = () => "{}";   // JSON для window.__tvShell
        public static string Version = "";
        const string Mark = "/*__TVJS__*/";
        static string bundle, menu;

        public static string LocalBase => "http://127.0.0.1:" + Port;

        // Слушает 0.0.0.0:<первый свободный порт>. С других устройств отвечает только /log и /health.
        public static bool Start(int firstPort, int tries)
        {
            for (int i = 0; i < tries; i++)
            {
                try
                {
                    var l = new TcpListener(IPAddress.Any, firstPort + i);
                    l.Start(64);
                    Port = firstPort + i;
                    new Thread(() => AcceptLoop(l)) { IsBackground = true, Name = "http-accept" }.Start();
                    return true;
                }
                catch (Exception e) { Error = e.Message; }
            }
            return false;
        }

        public static string Bundle()
        {
            if (bundle == null) bundle = File.ReadAllText(Path.Combine(WebDir, "tv.js"));
            return bundle;
        }

        // Код для страницы: сведения об оболочке + приложение. На сайт оболочка вставляет то же самое.
        public static string Inject() => "window.__tvShell=" + ShellInfo() + ";\n" + Bundle();

        static string Menu()
        {
            if (menu == null) menu = File.ReadAllText(Path.Combine(WebDir, "menu.html"));
            int i = menu.IndexOf(Mark, StringComparison.Ordinal);
            var code = Inject().Replace("</script", "<\\/script");
            return i < 0 ? menu : menu.Substring(0, i) + code + menu.Substring(i + Mark.Length);
        }

        static void AcceptLoop(TcpListener l)
        {
            while (true)
            {
                try
                {
                    var c = l.AcceptTcpClient();
                    c.NoDelay = true;
                    new Thread(() => Serve(c)) { IsBackground = true }.Start();
                }
                catch (Exception e) { Log.Write("accept: " + e.Message); Thread.Sleep(200); }
            }
        }

        // Первая строка и заголовки; тело у нас не бывает (только GET).
        static string[] ReadHead(NetworkStream s)
        {
            var buf = new byte[16384];
            int n = 0;
            while (n < buf.Length)
            {
                int r = s.Read(buf, n, buf.Length - n);
                if (r <= 0) return null;
                n += r;
                for (int i = Math.Max(0, n - r - 3); i + 3 < n; i++)
                    if (buf[i] == 13 && buf[i + 1] == 10 && buf[i + 2] == 13 && buf[i + 3] == 10)
                        return Encoding.UTF8.GetString(buf, 0, i).Split(new[] { "\r\n" }, StringSplitOptions.None);
            }
            return null;
        }

        static void Serve(TcpClient c)
        {
            try
            {
                var ep = (IPEndPoint)c.Client.RemoteEndPoint;
                bool local = IPAddress.IsLoopback(ep.Address);
                var s = c.GetStream();
                s.ReadTimeout = 15000;
                var head = ReadHead(s);
                if (head == null || head.Length == 0) return;
                var first = head[0].Split(' ');
                if (first.Length < 2) return;
                var method = first[0].ToUpperInvariant();
                var target = first[1];
                int qi = target.IndexOf('?');
                var path = qi >= 0 ? target.Substring(0, qi) : target;
                var query = qi >= 0 ? target.Substring(qi + 1) : "";
                Route(s, method, path, query, target, local);
            }
            catch (IOException) { }
            catch (SocketException) { }
            catch (ObjectDisposedException) { }
            catch (Exception e) { Log.Write("http: " + e.GetType().Name + " " + e.Message); }
            finally { try { c.Close(); } catch { } }
        }

        public static string QueryValue(string query, string key)
        {
            foreach (var part in query.Split('&'))
            {
                int e = part.IndexOf('=');
                var k = e >= 0 ? part.Substring(0, e) : part;
                if (k == key) return Uri.UnescapeDataString((e >= 0 ? part.Substring(e + 1) : "").Replace('+', ' '));
            }
            return null;
        }

        static readonly HashSet<string> MenuPaths = new HashSet<string> { "/", "/index.html", "/single", "/playlists", "/artists", "/leaderboard" };

        static void Route(NetworkStream s, string method, string path, string query, string target, bool local)
        {
            if (method != "GET" && method != "HEAD") { Text(s, 405, "method not allowed"); return; }
            var p = path.Length > 1 ? path.TrimEnd('/') : path;
            if (p == "/health") { Write(s, 200, "application/json; charset=utf-8", Encoding.UTF8.GetBytes("{\"ok\":true,\"app\":\"songless\",\"version\":\"" + Version + "\"}"), null); return; }
            if (p == "/log") { Text(s, 200, Log.Text()); return; }
            if (!local) { Text(s, 403, "forbidden"); return; }
            if (MenuPaths.Contains(p)) { Write(s, 200, "text/html; charset=utf-8", Encoding.UTF8.GetBytes(Menu()), NoStore); return; }
            if (p == "/tv.js") { Write(s, 200, "application/javascript; charset=utf-8", Encoding.UTF8.GetBytes(Inject()), NoStore); return; }
            if (p.StartsWith("/api/"))
            {
                var r = Site.Api(target);
                Write(s, r.Status, r.Type, r.Body, new Dictionary<string, string> { ["Cache-Control"] = "no-store", ["X-Cache"] = r.Source });
                return;
            }
            if (p == "/img")
            {
                var u = QueryValue(query, "u");
                var r = u == null ? Reply.Error(400, "no_url") : Site.Image(u);
                Write(s, r.Status, r.Type, r.Body, new Dictionary<string, string> { ["Cache-Control"] = "max-age=86400", ["X-Cache"] = r.Source });
                return;
            }
            if (p == "/favicon.ico") { Write(s, 204, null, new byte[0], null); return; }
            // картинки и прочее с относительными адресами сайта
            Write(s, 302, null, new byte[0], new Dictionary<string, string> { ["Location"] = Nav.Site + target });
        }

        static readonly Dictionary<string, string> NoStore = new Dictionary<string, string> { ["Cache-Control"] = "no-store" };

        static void Text(NetworkStream s, int status, string text) =>
            Write(s, status, "text/plain; charset=utf-8", Encoding.UTF8.GetBytes(text), NoStore);

        static string Reason(int st)
        {
            switch (st)
            {
                case 200: return "OK"; case 204: return "No Content"; case 302: return "Found"; case 400: return "Bad Request";
                case 403: return "Forbidden"; case 404: return "Not Found"; case 405: return "Method Not Allowed";
                case 502: return "Bad Gateway"; default: return "Status";
            }
        }

        static void Write(NetworkStream s, int status, string type, byte[] body, Dictionary<string, string> extra)
        {
            var h = new StringBuilder();
            h.Append("HTTP/1.1 ").Append(status).Append(' ').Append(Reason(status)).Append("\r\n");
            if (type != null) h.Append("Content-Type: ").Append(type).Append("\r\n");
            h.Append("Content-Length: ").Append(body.Length).Append("\r\n");
            h.Append("Access-Control-Allow-Origin: *\r\nConnection: close\r\n");
            if (extra != null) foreach (var kv in extra) h.Append(kv.Key).Append(": ").Append(kv.Value).Append("\r\n");
            h.Append("\r\n");
            var hb = Encoding.ASCII.GetBytes(h.ToString());
            s.Write(hb, 0, hb.Length);
            if (body.Length > 0) s.Write(body, 0, body.Length);
            s.Flush();
        }
    }
}
